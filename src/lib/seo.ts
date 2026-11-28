import type { Metadata } from "next";
import { locales, defaultLocale, type Locale } from "@/i18n/routing";
import { siteUrl } from "./utils";

const ogLocale: Record<Locale, string> = { fr: "fr_FR", en: "en_US", ht: "ht_HT" };

/** URL absolue d'un chemin dans une langue (préfixe omis pour le français). */
export function localizedUrl(locale: Locale, path = "/") {
  const clean = path === "/" ? "" : path;
  return `${siteUrl}${locale === defaultLocale ? "" : `/${locale}`}${clean}` || siteUrl;
}

export function alternates(locale: Locale, path = "/"): Metadata["alternates"] {
  return {
    canonical: localizedUrl(locale, path),
    languages: {
      ...Object.fromEntries(locales.map((l) => [l === "ht" ? "ht-HT" : l, localizedUrl(l, path)])),
      "x-default": localizedUrl(defaultLocale, path),
    },
  };
}

export function openGraph(
  locale: Locale,
  data: { title: string; description: string; image?: string | null; path?: string; type?: "website" | "article" },
): Metadata["openGraph"] {
  return {
    type: data.type ?? "website",
    siteName: "GaaraTech",
    title: data.title,
    description: data.description,
    url: localizedUrl(locale, data.path),
    locale: ogLocale[locale],
    ...(data.image ? { images: [{ url: data.image, width: 1200, height: 630, alt: data.title }] } : {}),
  };
}
