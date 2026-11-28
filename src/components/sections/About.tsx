"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { gsap } from "@/lib/gsap";
import { useDeferredGSAP } from "@/hooks/useDeferredGSAP";
import { SplitText } from "@/components/ui/SplitText";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { RevealImage } from "@/components/ui/RevealImage";
import { Parallax } from "@/components/ui/Parallax";

export function About({ manifesto, photo }: { manifesto: string; photo: string | null }) {
  const t = useTranslations("about");
  const root = useRef<HTMLElement>(null);

  useDeferredGSAP(
    () => {
      const words = root.current?.querySelectorAll("[data-manifesto] [data-word]");
      if (!words?.length) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      // Les mots s'éclairent un à un au fil du scroll
      gsap.fromTo(
        words,
        { opacity: 0.14 },
        {
          opacity: 1,
          ease: "none",
          stagger: 0.1,
          scrollTrigger: { trigger: "[data-manifesto]", start: "top 80%", end: "bottom 45%", scrub: 0.6 },
        },
      );
      gsap.from("[data-pillar]", {
        y: 60,
        opacity: 0,
        duration: 1.2,
        stagger: 0.12,
        scrollTrigger: { trigger: "[data-pillars]", start: "top 85%", once: true },
      });
    },
    { scope: root },
  );

  const pillars = [
    { title: t("pillars.performance"), text: t("pillars.performanceText") },
    { title: t("pillars.design"), text: t("pillars.designText") },
    { title: t("pillars.conversion"), text: t("pillars.conversionText") },
  ];

  return (
    <section ref={root} id="about" data-theme="dark" className="section-y relative overflow-x-clip" aria-labelledby="about-label">
      <div className="container-x">
        <SectionLabel index="01" as="h2" id="about-label" className="mb-12 md:mb-20">
          {t("label")}
        </SectionLabel>

        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="relative lg:col-span-4">
            <div className="relative mx-auto max-w-sm lg:sticky lg:top-28">
              <RevealImage
                src={photo || "/images/about-fallback.webp"}
                alt={t("photoAlt")}
                sizes="(min-width: 1024px) 30vw, 80vw"
                className="aspect-[4/5] rounded-[28px] bg-night-800"
                from="bottom"
                parallax={8}
              />
              <Parallax speed={30} className="absolute -right-2 -top-6 md:-right-10">
                <span className="flex h-24 w-24 items-center justify-center rounded-full bg-brand font-display text-xs font-medium uppercase tracking-wider text-white shadow-[0_20px_60px_-15px_rgba(37,99,235,0.7)] md:h-28 md:w-28">
                  <svg viewBox="0 0 100 100" className="absolute h-full w-full motion-safe:animate-spin-slow" aria-hidden>
                    <defs>
                      <path id="circle" d="M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1-76 0" />
                    </defs>
                    <text className="fill-white text-[10.5px] uppercase tracking-[0.18em]">
                      <textPath href="#circle">GaaraTech · Haïti · Web · Design ·</textPath>
                    </text>
                  </svg>
                  <span className="text-2xl">🇭🇹</span>
                </span>
              </Parallax>
              <p className="mt-5 text-sm text-theme-muted">{t("based")}</p>
            </div>
          </div>

          <div className="lg:col-span-8">
            <div data-manifesto>
              <SplitText as="p" text={manifesto} split="words" mask={false} className="font-display text-manifesto font-medium" />
            </div>

            <ul data-pillars className="mt-20 grid gap-px overflow-hidden rounded-3xl bg-theme-fg/10 sm:grid-cols-3 md:mt-28">
              {pillars.map((p, i) => (
                <li key={p.title} data-pillar className="group relative bg-theme-bg p-7 transition-colors duration-500 md:p-8">
                  <span className="font-display text-sm text-brand-light">0{i + 1}</span>
                  <h3 className="mt-10 font-display text-2xl font-bold tracking-tight md:mt-16">{p.title}</h3>
                  <p className="mt-3 text-theme-fg/70">{p.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
