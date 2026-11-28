"use server";

import { headers } from "next/headers";
import { contactSchema, type ContactInput } from "@/lib/validations";
import { getPublicClient } from "@/lib/supabase/public";
import { locales, type Locale } from "@/i18n/routing";

export type ContactResult = { ok: true } | { ok: false; error: "validation" | "unavailable" | "server" };

/** Formulaire de contact : validation Zod côté serveur puis insertion dans `messages`. */
export async function submitContact(input: ContactInput, locale: Locale): Promise<ContactResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "validation" };
  // Champ piège rempli = robot : on fait semblant que tout va bien
  if (parsed.data.website) return { ok: true };

  const supabase = getPublicClient();
  if (!supabase) return { ok: false, error: "unavailable" };

  const { error } = await supabase.from("messages").insert({
    name: parsed.data.name,
    phone: parsed.data.phone,
    project_type: parsed.data.projectType,
    budget: parsed.data.budget,
    message: parsed.data.message,
    locale: locales.includes(locale) ? locale : "fr",
    status: "new",
  });
  if (error) {
    console.error("[contact]", error);
    return { ok: false, error: "server" };
  }
  return { ok: true };
}

/** Compteur de visites anonyme (une fois par session de navigation, côté client). */
export async function trackVisit(path: string, locale: string) {
  const supabase = getPublicClient();
  if (!supabase) return;
  const ua = (await headers()).get("user-agent") ?? "";
  if (/bot|crawler|spider|lighthouse|headless/i.test(ua)) return;
  await supabase.from("page_views").insert({ path: path.slice(0, 300), locale: locale.slice(0, 5) });
}
