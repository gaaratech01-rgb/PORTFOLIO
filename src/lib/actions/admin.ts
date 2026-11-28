"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { execute, normalize, normalizeAll, query, toDb, transaction } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { SESSION_COOKIE, SESSION_TTL, signSession } from "@/lib/session";
import { deleteUpload, saveUpload } from "@/lib/uploads";
import {
  projectSchema,
  serviceSchema,
  settingsSchema,
  technologySchema,
  testimonialSchema,
  type ProjectFormValues,
} from "@/lib/admin-schemas";
import type { MessageRow, ProjectRow, ServiceRow, SiteSettingsRow, TechnologyRow, TestimonialRow, TranslationRow } from "@/lib/types";

export type Result<T = null> = { ok: true; data: T } | { ok: false; error: string };

function errorText(e: unknown): string {
  if (e instanceof z.ZodError) return e.issues[0]?.message ?? "Données invalides";
  const err = e as { code?: string; message?: string; sqlMessage?: string };
  if (err?.code === "ER_DUP_ENTRY") return "Ce slug est déjà utilisé par un autre projet.";
  if (err?.code === "ECONNREFUSED") return "Base de données injoignable.";
  if (err?.sqlMessage) {
    console.error("[admin:sql]", err);
    return "Erreur de base de données.";
  }
  return err?.message || "Une erreur est survenue";
}

/** Enveloppe chaque action : session admin obligatoire, erreurs renvoyées proprement. */
async function guarded<T>(fn: () => Promise<T>, { publish = false } = {}): Promise<Result<T>> {
  try {
    await requireAdmin();
    const data = await fn();
    if (publish) revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}

/* ════════════════ Authentification ════════════════ */

// Hash factice (mot de passe aléatoire inconnu) pour un temps de réponse constant
const DUMMY_HASH = "$2b$12$vol1inEud3BRwpYdsokCgOl5pfMz4w9ozNQeJVRs6g84HbvLS3Dq2";

const loginSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) });

export async function login(input: { email: string; password: string }): Promise<Result> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Email ou mot de passe incorrect." };
  try {
    const [user] = await query<{ id: string; email: string; password_hash: string }>(
      "SELECT id, email, password_hash FROM admin_users WHERE email = ? LIMIT 1",
      [parsed.data.email],
    );
    // Comparaison effectuée même sans compte, pour ne pas révéler les emails existants
    const ok = await bcrypt.compare(parsed.data.password, user?.password_hash ?? DUMMY_HASH);
    if (!user || !ok) {
      await new Promise((r) => setTimeout(r, 400));
      return { ok: false, error: "Email ou mot de passe incorrect." };
    }
    const token = await signSession({ sub: user.id, email: user.email });
    (await cookies()).set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_TTL,
    });
    await execute("UPDATE admin_users SET last_login_at = NOW() WHERE id = ?", [user.id]);
    return { ok: true, data: null };
  } catch (e) {
    return { ok: false, error: errorText(e) };
  }
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
}

/* ════════════════ Tables simples (liste, création, édition, suppression, ordre) ════════════════ */

type Table = "technologies" | "services" | "testimonials" | "messages" | "projects";

const TABLES: Record<Table, { order: string; writable: string[]; files?: string[] }> = {
  technologies: { order: "sort_order ASC", writable: ["name", "category", "icon", "icon_url", "level"], files: ["icon_url"] },
  services: { order: "sort_order ASC", writable: ["title", "description", "price_from", "currency", "icon", "published"] },
  testimonials: {
    order: "sort_order ASC, created_at DESC",
    writable: ["client_name", "company", "photo_url", "content", "rating", "published"],
    files: ["photo_url"],
  },
  messages: { order: "created_at DESC", writable: [] },
  projects: { order: "sort_order ASC, created_at DESC", writable: [], files: ["cover_url"] },
};

const schemas = {
  technologies: technologySchema,
  services: serviceSchema,
  testimonials: testimonialSchema,
} as const;

type RowOf<T extends Table> = T extends "technologies"
  ? TechnologyRow
  : T extends "services"
    ? ServiceRow
    : T extends "testimonials"
      ? TestimonialRow
      : T extends "messages"
        ? MessageRow
        : ProjectRow;

function pick(table: Table, data: Record<string, unknown>) {
  const cols = TABLES[table].writable.filter((c) => c in data);
  return {
    cols,
    values: cols.map((c) => {
      const v = data[c];
      if (typeof v === "boolean") return v ? 1 : 0;
      if (v === "" || v === undefined) return null;
      return toDb(v);
    }),
  };
}

export async function listRows<T extends Table>(table: T): Promise<Result<RowOf<T>[]>> {
  return guarded(async () => {
    if (!(table in TABLES)) throw new Error("Table inconnue");
    const rows = await query(`SELECT * FROM \`${table}\` ORDER BY ${TABLES[table].order}`);
    return normalizeAll<RowOf<T>>(rows);
  });
}

export async function createRow(table: "technologies" | "services" | "testimonials", input: unknown): Promise<Result<string>> {
  return guarded(
    async () => {
      const data = schemas[table].parse(input) as Record<string, unknown>;
      const { cols, values } = pick(table, data);
      const id = randomUUID();
      const [{ next }] = await query<{ next: number }>(`SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM \`${table}\``);
      await execute(
        `INSERT INTO \`${table}\` (id, sort_order, ${cols.map((c) => `\`${c}\``).join(", ")}) VALUES (?, ?, ${cols.map(() => "?").join(", ")})`,
        [id, next, ...values],
      );
      return id;
    },
    { publish: true },
  );
}

/** Édition complète d'une ligne, validée par le schéma Zod de la table. */
export async function updateRow(table: "technologies" | "services" | "testimonials", id: string, input: unknown): Promise<Result> {
  return guarded(
    async () => {
      const data = schemas[table].parse(input) as Record<string, unknown>;
      const { cols, values } = pick(table, data);
      await execute(`UPDATE \`${table}\` SET ${cols.map((c) => `\`${c}\` = ?`).join(", ")} WHERE id = ?`, [...values, id]);
      return null;
    },
    { publish: true },
  );
}

/** Bascules rapides depuis les listes (publié, mise en avant, statut). */
const patchSchemas = {
  projects: z.object({ featured: z.boolean(), status: z.enum(["draft", "published"]) }).partial(),
  services: z.object({ published: z.boolean() }),
  testimonials: z.object({ published: z.boolean() }),
  messages: z.object({ status: z.enum(["new", "in_progress", "done"]) }),
} as const;

export async function patchRow<T extends keyof typeof patchSchemas>(
  table: T,
  id: string,
  patch: z.input<(typeof patchSchemas)[T]>,
): Promise<Result> {
  return guarded(
    async () => {
      const data = patchSchemas[table].parse(patch) as Record<string, unknown>;
      const cols = Object.keys(data);
      if (!cols.length) throw new Error("Rien à modifier");
      const values = cols.map((c) => (typeof data[c] === "boolean" ? (data[c] ? 1 : 0) : data[c]));
      await execute(`UPDATE \`${table}\` SET ${cols.map((c) => `\`${c}\` = ?`).join(", ")} WHERE id = ?`, [...values, id]);
      return null;
    },
    { publish: table !== "messages" },
  );
}

export async function deleteRow(table: Table, id: string): Promise<Result> {
  return guarded(
    async () => {
      const files = TABLES[table].files ?? [];
      const urls: (string | null)[] = [];
      if (files.length) {
        const [row] = await query<Record<string, string | null>>(
          `SELECT ${files.map((f) => `\`${f}\``).join(", ")} FROM \`${table}\` WHERE id = ?`,
          [id],
        );
        if (row) urls.push(...files.map((f) => row[f]));
      }
      if (table === "projects") {
        const images = await query<{ url: string }>("SELECT url FROM project_images WHERE project_id = ?", [id]);
        urls.push(...images.map((i) => i.url));
      }
      await execute(`DELETE FROM \`${table}\` WHERE id = ?`, [id]);
      await Promise.all(urls.map(deleteUpload));
      return null;
    },
    { publish: table !== "messages" },
  );
}

export async function reorderRows(table: Exclude<Table, "messages">, ids: string[]): Promise<Result> {
  return guarded(
    async () => {
      const list = z.array(z.string().uuid()).max(500).parse(ids);
      await transaction(async (conn) => {
        for (const [i, id] of list.entries()) await conn.execute(`UPDATE \`${table}\` SET sort_order = ? WHERE id = ?`, [i + 1, id]);
      });
      return null;
    },
    { publish: true },
  );
}

/* ════════════════ Projets ════════════════ */

export async function getProjectForEdit(
  id: string,
): Promise<Result<(ProjectRow & { images: { url: string; alt: string | null }[]; technology_ids: string[] }) | null>> {
  return guarded(async () => {
    const [row] = await query("SELECT * FROM projects WHERE id = ?", [id]);
    if (!row) return null;
    const images = await query<{ url: string; alt: string | null }>(
      "SELECT url, alt FROM project_images WHERE project_id = ? ORDER BY sort_order",
      [id],
    );
    const techs = await query<{ technology_id: string }>("SELECT technology_id FROM project_technologies WHERE project_id = ?", [id]);
    return { ...normalize<ProjectRow>(row), images, technology_ids: techs.map((t) => t.technology_id) };
  });
}

export async function saveProject(id: string | null, input: ProjectFormValues): Promise<Result<string>> {
  return guarded(
    async () => {
      const v = projectSchema.parse(input);
      const fields = {
        title: JSON.stringify(v.title),
        slug: v.slug,
        client: v.client || null,
        year: v.year ?? null,
        category: JSON.stringify(v.category),
        excerpt: JSON.stringify(v.excerpt),
        description: JSON.stringify(v.description),
        cover_url: v.cover_url || null,
        site_url: v.site_url || null,
        featured: v.featured ? 1 : 0,
        status: v.status,
      };
      const cols = Object.keys(fields);
      const values = Object.values(fields);

      return transaction(async (conn) => {
        let projectId = id;
        if (projectId) {
          await conn.execute(`UPDATE projects SET ${cols.map((c) => `\`${c}\` = ?`).join(", ")} WHERE id = ?`, [...values, projectId]);
        } else {
          projectId = randomUUID();
          const [rows] = await conn.query("SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM projects");
          const next = (rows as { next: number }[])[0].next;
          await conn.execute(
            `INSERT INTO projects (id, sort_order, ${cols.map((c) => `\`${c}\``).join(", ")}) VALUES (?, ?, ${cols.map(() => "?").join(", ")})`,
            [projectId, next, ...values],
          );
        }
        await conn.execute("DELETE FROM project_technologies WHERE project_id = ?", [projectId]);
        for (const techId of v.technology_ids) {
          await conn.execute("INSERT IGNORE INTO project_technologies (project_id, technology_id) VALUES (?, ?)", [projectId, techId]);
        }
        await conn.execute("DELETE FROM project_images WHERE project_id = ?", [projectId]);
        for (const [i, img] of v.images.entries()) {
          await conn.execute("INSERT INTO project_images (id, project_id, url, alt, sort_order) VALUES (?, ?, ?, ?, ?)", [
            randomUUID(),
            projectId,
            img.url,
            img.alt || null,
            i,
          ]);
        }
        return projectId;
      });
    },
    { publish: true },
  );
}

/* ════════════════ Paramètres du site ════════════════ */

export async function getSiteSettings(): Promise<Result<SiteSettingsRow | null>> {
  return guarded(async () => {
    const [row] = await query("SELECT * FROM site_settings WHERE id = 1");
    return row ? normalize<SiteSettingsRow>(row) : null;
  });
}

export async function saveSiteSettings(input: unknown): Promise<Result> {
  return guarded(
    async () => {
      const v = settingsSchema.parse(input);
      const fields = {
        hero_title: JSON.stringify(v.hero_title),
        hero_subtitle: JSON.stringify(v.hero_subtitle),
        about_text: JSON.stringify(v.about_text),
        photo_url: v.photo_url || null,
        email: v.email,
        whatsapp: v.whatsapp.replace(/\D/g, ""),
        socials: JSON.stringify(v.socials),
        available: v.available ? 1 : 0,
        seo_title: JSON.stringify(v.seo_title),
        seo_description: JSON.stringify(v.seo_description),
        og_image_url: v.og_image_url || null,
      };
      const cols = Object.keys(fields);
      await execute(
        `INSERT INTO site_settings (id, ${cols.map((c) => `\`${c}\``).join(", ")}) VALUES (1, ${cols.map(() => "?").join(", ")})
         ON DUPLICATE KEY UPDATE ${cols.map((c) => `\`${c}\` = VALUES(\`${c}\`)`).join(", ")}`,
        Object.values(fields),
      );
      return null;
    },
    { publish: true },
  );
}

/* ════════════════ Traductions ════════════════ */

export async function listTranslations(): Promise<Result<TranslationRow[]>> {
  return guarded(() => query<TranslationRow>("SELECT `key`, fr, en, ht FROM translations"));
}

const translationRow = z.object({
  key: z.string().regex(/^[a-zA-Z0-9_.-]{1,190}$/),
  fr: z.string().max(5000).nullable(),
  en: z.string().max(5000).nullable(),
  ht: z.string().max(5000).nullable(),
});

export async function saveTranslations(upserts: TranslationRow[], deleteKeys: string[]): Promise<Result> {
  return guarded(
    async () => {
      const rows = z.array(translationRow).max(1000).parse(upserts);
      const keys = z.array(translationRow.shape.key).max(1000).parse(deleteKeys);
      await transaction(async (conn) => {
        for (const r of rows) {
          await conn.execute(
            "INSERT INTO translations (`key`, fr, en, ht) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE fr = VALUES(fr), en = VALUES(en), ht = VALUES(ht)",
            [r.key, r.fr, r.en, r.ht],
          );
        }
        if (keys.length) await conn.query("DELETE FROM translations WHERE `key` IN (?)", [keys]);
      });
      return null;
    },
    { publish: true },
  );
}

/* ════════════════ Messages & tableau de bord ════════════════ */

export async function getDashboard() {
  return guarded(async () => {
    const [counts] = await query<Record<string, number>>(
      `SELECT
        (SELECT COUNT(*) FROM projects) AS projects,
        (SELECT COUNT(*) FROM projects WHERE status = 'published') AS published,
        (SELECT COUNT(*) FROM messages WHERE status = 'new') AS unread,
        (SELECT COUNT(*) FROM page_views) AS visits,
        (SELECT COUNT(*) FROM page_views WHERE created_at >= NOW() - INTERVAL 7 DAY) AS visits7,
        (SELECT COUNT(*) FROM page_views WHERE created_at >= NOW() - INTERVAL 30 DAY) AS visits30,
        (SELECT COUNT(*) FROM testimonials WHERE published = 1) AS testimonials`,
    );
    const recent = normalizeAll<MessageRow>(await query("SELECT * FROM messages ORDER BY created_at DESC LIMIT 5"));
    return { counts: Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, Number(v)])), recent };
  });
}

export async function countUnread(): Promise<number> {
  await requireAdmin();
  const [row] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM messages WHERE status = 'new'");
  return Number(row?.n ?? 0);
}

/* ════════════════ Images ════════════════ */

export async function uploadImage(formData: FormData): Promise<Result<string>> {
  return guarded(async () => {
    const file = formData.get("file");
    const folder = String(formData.get("folder") ?? "misc");
    if (!(file instanceof File)) throw new Error("Aucun fichier reçu");
    return saveUpload(file, folder);
  });
}

/** Régénère le site public (ISR) — utilisé après des modifications groupées. */
export async function revalidateSite(): Promise<Result> {
  return guarded(async () => null, { publish: true });
}
