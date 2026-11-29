"use client";

import { useTransition } from "react";
import { useLocale } from "next-intl";
import { useParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { localeLabels, locales, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className, long = false }: { className?: string; long?: boolean }) {
  const current = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [pending, startTransition] = useTransition();

  const change = (locale: Locale) => {
    if (locale === current) return;
    // Mémorise le choix (prioritaire sur la détection automatique par pays / navigateur)
    document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    startTransition(() => {
      // @ts-expect-error -- les params dynamiques ([slug]) sont transmis tels quels
      router.replace({ pathname, params }, { locale, scroll: false });
    });
  };

  return (
    <div role="group" aria-label="Langue / Language / Lang" className={cn("flex items-center gap-1", pending && "opacity-60", className)}>
      {locales.map((locale) => (
        <button
          key={locale}
          type="button"
          onClick={() => change(locale)}
          aria-pressed={locale === current}
          lang={locale}
          className={cn(
            "rounded-full font-display text-xs font-medium uppercase tracking-wider transition-colors duration-300",
            long ? "min-h-11 px-4 py-2 md:min-h-0 md:px-3 md:py-1.5" : "px-3 py-1.5",
            locale === current ? "bg-brand text-white" : "text-theme-fg/60 hover:bg-theme-fg/10 hover:text-theme-fg",
          )}
        >
          {long ? localeLabels[locale].long : localeLabels[locale].short}
        </button>
      ))}
    </div>
  );
}
