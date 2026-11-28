"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { gsap } from "@/lib/gsap";
import { useDeferredGSAP } from "@/hooks/useDeferredGSAP";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";

const STEPS = ["1", "2", "3", "4"] as const;

export function Process() {
  const t = useTranslations("process");
  const root = useRef<HTMLElement>(null);

  useDeferredGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const path = root.current?.querySelector<SVGPathElement>("[data-line]");
      if (reduced) {
        gsap.set(path ?? [], { strokeDashoffset: 0 });
        gsap.set("[data-step]", { "--active": 1 });
        return;
      }
      // La ligne se dessine au rythme du scroll
      if (!path) return;
      gsap.fromTo(
        path,
        { strokeDashoffset: 1 },
        {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: { trigger: "[data-steps]", start: "top 65%", end: "bottom 65%", scrub: 0.8 },
        },
      );
      gsap.utils.toArray<HTMLElement>("[data-step]").forEach((step) => {
        gsap
          .timeline({ scrollTrigger: { trigger: step, start: "top 65%", toggleActions: "play none none reverse" } })
          .to(step, { "--active": 1, duration: 0.6, ease: "power2.out" })
          .from(step.querySelectorAll("[data-step-anim]"), { y: 30, opacity: 0, duration: 1, stagger: 0.08 }, 0);
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="process" data-theme="blue" className="section-y relative overflow-hidden" aria-labelledby="process-title">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-[20vw] top-0 h-[60vw] w-[60vw] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.14),transparent_65%)]"
      />
      <div className="container-x grid gap-16 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <SectionLabel index="05" className="mb-6 [&_span:first-child]:text-white">
              {t("label")}
            </SectionLabel>
            <div id="process-title">
              <AnimatedHeading
                text={t("title")}
                className="max-w-[12ch] font-display text-big font-bold [&_.text-brand-light]:text-night"
              />
            </div>
          </div>
        </div>

        <ol data-steps className="relative lg:col-span-7">
          <svg
            aria-hidden
            className="absolute bottom-8 left-[27px] top-8 w-[2px] overflow-visible md:left-[35px]"
            preserveAspectRatio="none"
            viewBox="0 0 2 100"
          >
            <path d="M1 0 V100" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            <path
              data-line
              d="M1 0 V100"
              stroke="white"
              strokeWidth="2"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset="1"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {STEPS.map((step) => (
            <li
              key={step}
              data-step
              className="relative grid grid-cols-[56px_1fr] gap-6 pb-16 last:pb-0 md:grid-cols-[72px_1fr] md:gap-10 md:pb-24"
              style={{ ["--active" as string]: 0 }}
            >
              <span className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full bg-brand font-display text-lg font-bold ring-2 ring-white/30 md:h-[72px] md:w-[72px] md:text-xl">
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-white"
                  style={{ transform: "scale(var(--active))", opacity: "var(--active)" }}
                />
                <span className="relative" style={{ color: "color-mix(in srgb, #2563EB calc(var(--active) * 100%), #ffffff)" }}>
                  0{step}
                </span>
              </span>
              <div className="pt-2 md:pt-4">
                <h3 data-step-anim className="font-display text-3xl font-bold tracking-tight md:text-5xl">
                  {t(`steps.${step}.title`)}
                </h3>
                <p data-step-anim className="mt-4 max-w-lg text-lg text-white/80">
                  {t(`steps.${step}.text`)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
