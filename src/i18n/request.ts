import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";
import { getTranslationOverrides } from "@/lib/data";
import { deepMerge, unflatten } from "@/lib/utils";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  const base = (await import(`../messages/${locale}.json`)).default as Record<string, unknown>;
  // Textes modifiés depuis /admin → Traductions (table `translations`)
  const overrides = await getTranslationOverrides(locale);
  const messages = Object.keys(overrides).length ? deepMerge(base, unflatten(overrides)) : base;

  return { locale, messages, timeZone: "America/Port-au-Prince" };
});
