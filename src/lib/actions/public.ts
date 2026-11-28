"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { contactSchema, type ContactInput } from "@/lib/validations";
import { execute, isDbConfigured } from "@/lib/db";
import { isMailConfigured, notifyNewMessage } from "@/lib/mailer";
import { locales, type Locale } from "@/i18n/routing";

export type ContactResult = { ok: true } | { ok: false; error: "validation" | "unavailable" | "server" };

/** Anti-abus simple : 5 messages max par IP et par heure (mémoire du processus). */
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

/** Formulaire de contact : validation Zod, enregistrement en base puis email de notification (SMTP Hostinger). */
export async function submitContact(input: ContactInput, locale: Locale): Promise<ContactResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "validation" };
  // Champ piège rempli = robot : on fait semblant que tout va bien
  if (parsed.data.website) return { ok: true };

  const h = await headers();
  const ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) return { ok: false, error: "server" };

  if (!isDbConfigured && !isMailConfigured) return { ok: false, error: "unavailable" };
  const safeLocale = locales.includes(locale) ? locale : "fr";
  const data = { ...parsed.data, locale: safeLocale };

  let saved = false;
  if (isDbConfigured) {
    try {
      await execute("INSERT INTO messages (id, name, phone, project_type, budget, message, locale) VALUES (?, ?, ?, ?, ?, ?, ?)", [
        randomUUID(),
        data.name,
        data.phone,
        data.projectType,
        data.budget,
        data.message,
        safeLocale,
      ]);
      saved = true;
    } catch (e) {
      console.error("[contact:db]", e);
    }
  }

  let mailed = false;
  try {
    mailed = await notifyNewMessage(data);
  } catch (e) {
    console.error("[contact:mail]", e);
  }

  return saved || mailed ? { ok: true } : { ok: false, error: "server" };
}

/** Compteur de visites anonyme (une fois par session de navigation, côté client). */
export async function trackVisit(path: string, locale: string) {
  if (!isDbConfigured) return;
  const ua = (await headers()).get("user-agent") ?? "";
  if (/bot|crawler|spider|lighthouse|headless/i.test(ua)) return;
  await execute("INSERT INTO page_views (path, locale) VALUES (?, ?)", [String(path).slice(0, 300), String(locale).slice(0, 5)]).catch(
    () => {},
  );
}
