import { defineRouting } from "next-intl/routing";

export const locales = ["fr", "en", "ht"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fr";

export const localeLabels: Record<Locale, { short: string; long: string }> = {
  fr: { short: "FR", long: "Français" },
  en: { short: "EN", long: "English" },
  ht: { short: "HT", long: "Kreyòl" },
};

export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "as-needed",
  // Détection à la première visite (pays + navigateur, voir src/middleware.ts) ;
  // le choix manuel est ensuite mémorisé un an.
  localeDetection: true,
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
});
