"use client";

import { useRef, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { gsap } from "@/lib/gsap";
import { useDeferredGSAP } from "@/hooks/useDeferredGSAP";
import type { Locale } from "@/i18n/routing";
import type { ServiceView } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { appStore } from "@/lib/store";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { ArrowIcon } from "@/components/ui/Icons";
import { scrollToTarget, useLenis } from "@/components/providers/SmoothScroll";

export function Services({ items }: { items: (ServiceView & { iconNode: ReactNode })[] }) {
  const t = useTranslations("services");
  const locale = useLocale() as Locale;
  const root = useRef<HTMLElement>(null);
  const lenis = useLenis();

  useDeferredGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.utils.toArray<HTMLElement>("[data-service]").forEach((row) => {
        gsap.from(row.querySelectorAll("[data-service-anim]"), {
          yPercent: 100,
          opacity: 0,
          duration: 1.1,
          stagger: 0.06,
          scrollTrigger: { trigger: row, start: "top 90%", once: true },
        });
        gsap.from(row.querySelector("[data-service-line]"), {
          scaleX: 0,
          duration: 1.4,
          ease: "expo.inOut",
          scrollTrigger: { trigger: row, start: "top 92%", once: true },
        });
      });
    },
    { scope: root, dependencies: [items.length] },
  );

  if (!items.length) return null;

  const request = (title: string) => {
    appStore.set({ contactPrefill: title });
    scrollToTarget(lenis, "#contact");
  };

  return (
    <section ref={root} id="services" data-theme="light" className="section-y relative" aria-labelledby="services-title">
      <div className="container-x">
        <div className="mb-14 flex flex-col gap-6 md:mb-20 md:flex-row md:items-end md:justify-between">
          <div>
            <SectionLabel index="04" className="mb-6">
              {t("label")}
            </SectionLabel>
            <div id="services-title">
              <AnimatedHeading text={t("title")} className="max-w-[14ch] font-display text-big font-bold" />
            </div>
          </div>
        </div>

        <ul>
          {items.map((s, i) => (
            <li key={s.id} data-service className="relative">
              <span data-service-line className="absolute inset-x-0 top-0 h-px origin-left bg-theme-fg/15" aria-hidden />
              <button
                type="button"
                onClick={() => request(s.title)}
                className="group relative isolate grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-5 gap-y-3 overflow-hidden py-7 text-left md:grid-cols-12 md:gap-x-8 md:py-10"
                title={t("cta")}
              >
                {/* Balayage de couleur au survol */}
                <span
                  aria-hidden
                  className="absolute inset-0 -z-10 origin-bottom scale-y-0 bg-brand transition-transform duration-700 ease-expo group-hover:scale-y-100 group-focus-visible:scale-y-100"
                />
                <span className="overflow-hidden md:col-span-1 md:pl-4">
                  <span
                    data-service-anim
                    className="block font-display text-sm tabular-nums text-theme-muted transition-colors duration-500 group-hover:text-white/70"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </span>
                <span className="overflow-hidden md:col-span-5">
                  <span data-service-anim className="block">
                    <span className="flex items-center gap-4 font-display text-[clamp(1.6rem,4.2vw,3.75rem)] font-bold leading-[1.02] tracking-[-0.03em] transition-[color,transform] duration-700 ease-expo group-hover:translate-x-3 group-hover:text-white">
                      <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-theme-fg/5 text-brand transition-colors duration-500 group-hover:bg-white/15 group-hover:text-white md:flex [&_svg]:h-5 [&_svg]:w-5">
                        {s.iconNode}
                      </span>
                      {s.title}
                    </span>
                  </span>
                </span>
                <span className="col-span-3 col-start-1 overflow-hidden md:col-span-4 md:col-start-auto">
                  <span
                    data-service-anim
                    className="block max-w-md text-theme-fg/70 transition-colors duration-500 group-hover:text-white/85"
                  >
                    {s.description}
                  </span>
                </span>
                <span className="col-start-3 row-start-1 flex items-center justify-end gap-4 md:col-span-2 md:col-start-auto md:row-start-auto md:pr-4">
                  <span className="text-right">
                    <span className="block text-[11px] uppercase tracking-[0.2em] text-theme-muted transition-colors duration-500 group-hover:text-white/70">
                      {s.priceFrom !== null ? t("from") : ""}
                    </span>
                    <span className="block font-display text-lg font-semibold tabular-nums transition-colors duration-500 group-hover:text-white md:text-2xl">
                      {s.priceFrom !== null ? formatPrice(s.priceFrom, s.currency, locale) : t("onQuote")}
                    </span>
                  </span>
                  <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full ring-1 ring-theme-fg/20 transition-all duration-700 ease-expo group-hover:rotate-45 group-hover:bg-white group-hover:text-brand group-hover:ring-white md:flex">
                    <ArrowIcon className="h-5 w-5" />
                  </span>
                </span>
              </button>
            </li>
          ))}
          <li aria-hidden className="h-px bg-theme-fg/15" />
        </ul>
      </div>
    </section>
  );
}
