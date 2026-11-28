import "server-only";
import { cache } from "react";
import type { Locale } from "@/i18n/routing";
import { isDbConfigured, normalize, normalizeAll, query } from "./db";
import { fallbackProjects, fallbackServices, fallbackSettings, fallbackTechnologies } from "./fallback";
import type {
  ProjectRow,
  ProjectView,
  ServiceRow,
  ServiceView,
  SettingsView,
  SiteSettingsRow,
  TechnologyRow,
  TechnologyView,
  TestimonialRow,
  TestimonialView,
} from "./types";
import { tr } from "./utils";

const toTech = (t: TechnologyRow): TechnologyView => ({
  id: t.id,
  name: t.name,
  category: t.category,
  icon: t.icon,
  iconUrl: t.icon_url,
  level: t.level,
});

function logError(scope: string, error: unknown) {
  console.error(`[data:${scope}]`, error);
}

/* ── Paramètres ─────────────────────────────────────────────────── */
export const getSettingsRow = cache(async (): Promise<SiteSettingsRow> => {
  if (!isDbConfigured) return fallbackSettings;
  try {
    const [row] = await query("SELECT * FROM site_settings WHERE id = 1");
    return { ...fallbackSettings, ...(row ? normalize<SiteSettingsRow>(row) : {}) };
  } catch (e) {
    logError("settings", e);
    return fallbackSettings;
  }
});

export async function getSettings(locale: Locale): Promise<SettingsView> {
  const s = await getSettingsRow();
  return {
    heroTitle: tr(s.hero_title, locale) || null,
    heroSubtitle: tr(s.hero_subtitle, locale) || null,
    aboutText: tr(s.about_text, locale) || null,
    photo: s.photo_url,
    email: s.email || fallbackSettings.email,
    whatsapp: s.whatsapp || fallbackSettings.whatsapp,
    socials: Array.isArray(s.socials) ? s.socials.filter((x) => x?.url) : [],
    available: s.available,
    seoTitle: tr(s.seo_title, locale) || null,
    seoDescription: tr(s.seo_description, locale) || null,
    ogImage: s.og_image_url,
  };
}

/* ── Traductions surchargées depuis l'admin ─────────────────────── */
export const getTranslationOverrides = cache(async (locale: Locale): Promise<Record<string, string>> => {
  if (!isDbConfigured) return {};
  const out: Record<string, string> = {};
  try {
    const rows = await query<Record<string, string | null>>(`SELECT \`key\`, \`${locale}\` AS value FROM translations`);
    for (const row of rows) if (row.key && row.value?.trim()) out[row.key] = row.value;
  } catch (e) {
    logError("translations", e);
  }
  return out;
});

/* ── Technologies ───────────────────────────────────────────────── */
export const getTechnologies = cache(async (): Promise<TechnologyView[]> => {
  if (!isDbConfigured) return fallbackTechnologies.map(toTech);
  try {
    return normalizeAll<TechnologyRow>(await query("SELECT * FROM technologies ORDER BY sort_order")).map(toTech);
  } catch (e) {
    logError("technologies", e);
    return [];
  }
});

/* ── Services ───────────────────────────────────────────────────── */
export const getServices = cache(async (locale: Locale): Promise<ServiceView[]> => {
  let rows: ServiceRow[] = fallbackServices;
  if (isDbConfigured) {
    try {
      rows = normalizeAll<ServiceRow>(await query("SELECT * FROM services WHERE published = 1 ORDER BY sort_order"));
    } catch (e) {
      logError("services", e);
      rows = [];
    }
  }
  return rows.map((s) => ({
    id: s.id,
    title: tr(s.title, locale),
    description: tr(s.description, locale),
    priceFrom: s.price_from === null ? null : Number(s.price_from),
    currency: s.currency || "USD",
    icon: s.icon,
  }));
});

/* ── Témoignages (aucun repli : uniquement de vrais avis) ───────── */
export const getTestimonials = cache(async (locale: Locale): Promise<TestimonialView[]> => {
  if (!isDbConfigured) return [];
  let rows: TestimonialRow[] = [];
  try {
    rows = normalizeAll<TestimonialRow>(await query("SELECT * FROM testimonials WHERE published = 1 ORDER BY sort_order, created_at DESC"));
  } catch (e) {
    logError("testimonials", e);
  }
  return rows
    .map((t) => ({
      id: t.id,
      name: t.client_name,
      company: t.company,
      photo: t.photo_url,
      content: tr(t.content, locale),
      rating: t.rating,
    }))
    .filter((t) => t.content);
});

/* ── Projets ────────────────────────────────────────────────────── */
type ProjectQueryRow = ProjectRow & {
  project_images: { url: string; alt: string | null; sort_order: number }[] | null;
  project_technologies: { technologies: TechnologyRow | null }[] | null;
};

function projectToView(row: ProjectQueryRow, locale: Locale): ProjectView {
  const title = tr(row.title, locale);
  return {
    id: row.id,
    slug: row.slug,
    title,
    client: row.client,
    year: row.year,
    category: tr(row.category, locale),
    excerpt: tr(row.excerpt, locale),
    description: tr(row.description, locale),
    cover: row.cover_url,
    siteUrl: row.site_url,
    featured: row.featured,
    images: [...(row.project_images ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((img, i) => ({ url: img.url, alt: img.alt || `${title} — ${i + 1}` })),
    technologies: (row.project_technologies ?? [])
      .map((pt) => pt.technologies)
      .filter((t): t is TechnologyRow => Boolean(t))
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(toTech),
  };
}

function fallbackProjectViews(locale: Locale): ProjectView[] {
  return fallbackProjects.map((p) =>
    projectToView(
      {
        ...p,
        project_images: p.images.map((url, i) => ({ url, alt: null, sort_order: i })),
        project_technologies: p.techIcons.map((icon) => ({
          technologies: fallbackTechnologies.find((t) => t.icon === icon) ?? null,
        })),
      },
      locale,
    ),
  );
}

/** Lignes brutes des projets publiés (mises en cache par requête, communes aux langues). */
const getProjectRows = cache(async (): Promise<ProjectQueryRow[]> => {
  const projects = normalizeAll<ProjectRow>(
    await query("SELECT * FROM projects WHERE status = 'published' ORDER BY sort_order, created_at DESC"),
  );
  if (!projects.length) return [];
  const ids = projects.map((p) => p.id);
  const [images, techs] = await Promise.all([
    query<{ project_id: string; url: string; alt: string | null; sort_order: number }>(
      "SELECT project_id, url, alt, sort_order FROM project_images WHERE project_id IN (?)",
      [ids],
    ),
    query(
      "SELECT pt.project_id, t.* FROM project_technologies pt JOIN technologies t ON t.id = pt.technology_id WHERE pt.project_id IN (?)",
      [ids],
    ),
  ]);
  return projects.map((p) => ({
    ...p,
    project_images: images.filter((i) => i.project_id === p.id),
    project_technologies: normalizeAll<TechnologyRow & { project_id: string }>(techs)
      .filter((t) => t.project_id === p.id)
      .map((t) => ({ technologies: t })),
  }));
});

export const getProjects = cache(async (locale: Locale): Promise<ProjectView[]> => {
  if (!isDbConfigured) return fallbackProjectViews(locale);
  try {
    return (await getProjectRows()).map((row) => projectToView(row, locale));
  } catch (e) {
    logError("projects", e);
    return [];
  }
});

export async function getProjectBySlug(locale: Locale, slug: string) {
  const projects = await getProjects(locale);
  const index = projects.findIndex((p) => p.slug === slug);
  if (index === -1) return null;
  const next = projects.length > 1 ? projects[(index + 1) % projects.length] : null;
  return { project: projects[index], next, index, total: projects.length };
}

export const getProjectSlugs = cache(async (): Promise<{ slug: string; updatedAt: string }[]> => {
  if (!isDbConfigured) return fallbackProjects.map((p) => ({ slug: p.slug, updatedAt: p.updated_at }));
  try {
    const rows = normalizeAll<{ slug: string; updated_at: string }>(
      await query("SELECT slug, updated_at FROM projects WHERE status = 'published'"),
    );
    return rows.map((p) => ({ slug: p.slug, updatedAt: p.updated_at }));
  } catch (e) {
    logError("slugs", e);
    return [];
  }
});
