"use client";

import { useRef } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { gsap } from "@/lib/gsap";
import { useDeferredGSAP } from "@/hooks/useDeferredGSAP";
import type { TechCategory, TechnologyView } from "@/lib/types";
import { techCategories } from "@/lib/types";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";

export type StackItem = TechnologyView & { svgPath: string | null };

export function Stack({ items }: { items: StackItem[] }) {
  const t = useTranslations("stack");
  const root = useRef<HTMLElement>(null);
  const groups = techCategories.map((cat) => ({ cat, items: items.filter((i) => i.category === cat) })).filter((g) => g.items.length);

  useDeferredGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.utils.toArray<HTMLElement>("[data-tech]").forEach((el) => {
        const bar = el.querySelector<HTMLElement>("[data-bar]");
        const num = el.querySelector<HTMLElement>("[data-num]");
        const level = Number(el.dataset.level);
        if (reduced) {
          gsap.set(bar, { scaleX: level / 100 });
          return;
        }
        const counter = { v: 0 };
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 90%", once: true } });
        tl.from(el, { y: 40, opacity: 0, duration: 1 })
          .fromTo(bar, { scaleX: 0 }, { scaleX: level / 100, duration: 1.6, ease: "expo.out" }, 0.2)
          .to(
            counter,
            {
              v: level,
              duration: 1.6,
              ease: "expo.out",
              onUpdate: () => num && (num.textContent = String(Math.round(counter.v))),
            },
            0.2,
          );
      });
    },
    { scope: root, dependencies: [items.length] },
  );

  if (!groups.length) return null;

  return (
    <section ref={root} id="stack" data-theme="light" className="section-y relative" aria-labelledby="stack-title">
      <div className="container-x">
        <SectionLabel index="03" className="mb-6">
          {t("label")}
        </SectionLabel>
        <div id="stack-title">
          <AnimatedHeading text={t("title")} className="max-w-[14ch] font-display text-big font-bold" />
        </div>

        <div className="mt-16 space-y-16 md:mt-24 md:space-y-20">
          {groups.map(({ cat, items }) => (
            <div key={cat} className="grid gap-8 border-t border-theme-fg/15 pt-8 lg:grid-cols-12">
              <div className="lg:col-span-3">
                <h3 className="font-display text-2xl font-bold tracking-tight md:text-3xl">{t(`categories.${cat as TechCategory}`)}</h3>
                <p className="mt-1 font-display text-sm text-theme-muted">{String(items.length).padStart(2, "0")}</p>
              </div>
              <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-9 xl:grid-cols-3">
                {items.map((tech) => (
                  <li key={tech.id} data-tech data-level={tech.level} className="group">
                    <div className="relative flex flex-col items-stretch gap-3 overflow-hidden rounded-2xl bg-white p-3.5 sm:flex-row sm:items-center sm:gap-4 sm:p-5 shadow-[0_1px_0_rgba(11,31,58,0.06),0_20px_40px_-30px_rgba(11,31,58,0.35)] ring-1 ring-night/5 transition-transform duration-500 ease-expo group-hover:-translate-y-1">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-paper sm:h-12 sm:w-12 ring-1 ring-night/5 transition-colors duration-500 group-hover:bg-night">
                        {tech.iconUrl ? (
                          <Image src={tech.iconUrl} alt="" width={26} height={26} className="h-6 w-6 object-contain" />
                        ) : tech.svgPath ? (
                          <svg
                            viewBox="0 0 24 24"
                            className="h-6 w-6 fill-night transition-colors duration-500 group-hover:fill-brand-light"
                            aria-hidden
                          >
                            <path d={tech.svgPath} />
                          </svg>
                        ) : (
                          <span className="font-display text-sm font-bold text-night group-hover:text-brand-light">
                            {tech.name.slice(0, 2)}
                          </span>
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate font-display text-[15px] font-semibold text-night sm:text-lg">{tech.name}</p>
                          <p className="font-display text-sm tabular-nums text-slate" aria-label={`${t("level")} ${tech.level}%`}>
                            <span data-num>{tech.level}</span>%
                          </p>
                        </div>
                        <div
                          className="mt-3 h-1.5 overflow-hidden rounded-full bg-night/[0.07]"
                          role="progressbar"
                          aria-valuenow={tech.level}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={tech.name}
                        >
                          <div
                            data-bar
                            className="h-full origin-left rounded-full bg-gradient-to-r from-brand to-brand-light"
                            style={{ transform: `scaleX(${tech.level / 100})` }}
                          />
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
