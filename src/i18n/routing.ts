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
  // Pas de redirection automatique selon le navigateur : le français est servi à la racine
  // (aucune latence de redirection depuis WhatsApp), le visiteur change de langue d'un clic.
  localeDetection: false,
});
