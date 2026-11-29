import type { Locale } from "@/i18n/routing";

/**
 * Langue par défaut d'un visiteur qui n'a encore rien choisi :
 *   1. téléphone réglé en créole → Kreyòl
 *   2. pays (géolocalisation IP) : Haïti et pays francophones → français,
 *      États-Unis et pays anglophones → anglais
 *   3. sinon, langue préférée du navigateur parmi fr / en / ht
 *   4. sinon, français
 * Le choix manuel (cookie NEXT_LOCALE) reste toujours prioritaire (géré par next-intl).
 */

const FRENCH_COUNTRIES = new Set([
  "HT",
  "FR",
  "BE",
  "CH",
  "LU",
  "MC",
  "SN",
  "CI",
  "CM",
  "CD",
  "CG",
  "GA",
  "ML",
  "BF",
  "NE",
  "TG",
  "BJ",
  "GN",
  "MG",
  "RW",
  "BI",
  "DJ",
  "KM",
  "TD",
  "CF",
  "GQ",
  "SC",
  "VU",
  "GP",
  "MQ",
  "GF",
  "RE",
  "YT",
  "PF",
  "NC",
  "PM",
  "BL",
  "MF",
  "WF",
  "MA",
  "DZ",
  "TN",
]);

const ENGLISH_COUNTRIES = new Set([
  "US",
  "GB",
  "IE",
  "AU",
  "NZ",
  "JM",
  "BS",
  "BB",
  "TT",
  "BZ",
  "GY",
  "AG",
  "DM",
  "GD",
  "KN",
  "LC",
  "VC",
  "BM",
  "KY",
  "TC",
  "VG",
  "VI",
  "AI",
  "MS",
  "PR",
  "GU",
  "AS",
  "MP",
  "UM",
  "ZA",
  "NG",
  "GH",
  "KE",
  "UG",
  "TZ",
  "ZM",
  "ZW",
  "BW",
  "NA",
  "SL",
  "LR",
  "GM",
  "MW",
  "SS",
  "PH",
  "SG",
  "MY",
  "IN",
  "PK",
  "MT",
  "FJ",
  "PG",
  "SB",
]);

/** Langues du navigateur par ordre de préférence (sous-étiquette primaire, ex. "fr-HT" → "fr"). */
export function parseAcceptLanguage(header: string | null | undefined): string[] {
  if (!header) return [];
  return header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { lang: tag.trim().toLowerCase().split("-")[0], q: q ? Number(q.trim().slice(2)) || 0 : 1 };
    })
    .filter((x) => x.lang && x.lang !== "*" && x.q > 0)
    .sort((a, b) => b.q - a.q)
    .map((x) => x.lang);
}

export function detectLocale({ country, acceptLanguage }: { country?: string | null; acceptLanguage?: string | null }): Locale {
  const langs = parseAcceptLanguage(acceptLanguage);
  // "ht" = créole haïtien ; "cpf" = créoles à base française
  if (langs[0] === "ht" || langs[0] === "cpf") return "ht";

  const cc = country?.toUpperCase();
  if (cc && FRENCH_COUNTRIES.has(cc)) return "fr";
  if (cc && ENGLISH_COUNTRIES.has(cc)) return "en";

  for (const lang of langs) {
    if (lang === "fr") return "fr";
    if (lang === "en") return "en";
    if (lang === "ht" || lang === "cpf") return "ht";
  }
  return "fr";
}

/** Robots d'indexation : jamais redirigés (la version française reste à la racine pour le SEO). */
export const isBot = (ua: string | null | undefined) =>
  !!ua && /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|discord|preview|lighthouse|headless/i.test(ua);
