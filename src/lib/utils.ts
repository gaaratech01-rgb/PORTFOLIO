import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Locale } from "@/i18n/routing";
import type { Localized } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Résout un champ traduisible avec repli sur le français puis sur la première valeur. */
export function tr(value: Localized | null | undefined, locale: Locale): string {
  if (!value) return "";
  return value[locale]?.trim() || value.fr?.trim() || Object.values(value).find((v) => v?.trim()) || "";
}

type Dict = Record<string, unknown>;
const isObj = (v: unknown): v is Dict => typeof v === "object" && v !== null && !Array.isArray(v);

export function deepMerge<T extends Dict>(base: T, override: Dict): T {
  const out: Dict = { ...base };
  for (const [k, v] of Object.entries(override)) {
    out[k] = isObj(v) && isObj(out[k]) ? deepMerge(out[k] as Dict, v) : v;
  }
  return out as T;
}

export function unflatten(flat: Record<string, string>): Dict {
  const out: Dict = {};
  for (const [path, value] of Object.entries(flat)) {
    const keys = path.split(".");
    let node = out;
    keys.forEach((key, i) => {
      if (i === keys.length - 1) node[key] = value;
      else node = (node[key] = isObj(node[key]) ? node[key] : {}) as Dict;
    });
  }
  return out;
}

export function flatten(obj: Dict, prefix = ""): Record<string, string> {
  return Object.entries(obj).reduce<Record<string, string>>((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (isObj(v)) Object.assign(acc, flatten(v, key));
    else acc[key] = String(v);
    return acc;
  }, {});
}

export const DEFAULT_WHATSAPP = "50948143753";
export const DEFAULT_EMAIL = "gaaratech01@gmail.com";

export function whatsappLink(number: string | null | undefined, text?: string) {
  const digits = (number || DEFAULT_WHATSAPP).replace(/\D/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function formatWhatsapp(number: string) {
  const d = number.replace(/\D/g, "");
  if (d.startsWith("509") && d.length === 11) return `+509 ${d.slice(3, 7)}-${d.slice(7)}`;
  return `+${d}`;
}

const intlLocale: Record<Locale, string> = { fr: "fr-FR", en: "en-US", ht: "fr-HT" };

export function formatPrice(value: number, currency: string, locale: Locale) {
  try {
    return new Intl.NumberFormat(intlLocale[locale], {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${value} ${currency}`;
  }
}

/** Découpe « Je crée des sites qui font *vendre.* » en segments, les *…* étant mis en valeur. */
export function parseEmphasis(text: string): { text: string; em: boolean }[] {
  return text
    .split(/(\*[^*]+\*)/g)
    .filter(Boolean)
    .map((part) => (part.startsWith("*") && part.endsWith("*") ? { text: part.slice(1, -1), em: true } : { text: part, em: false }));
}

export const stripEmphasis = (text: string) => text.replace(/\*/g, "");

export function slugify(input: string) {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
