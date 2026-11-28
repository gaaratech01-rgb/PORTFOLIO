"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { gsap, useGSAP } from "@/lib/gsap";
import { useAppStore } from "@/lib/store";
import { whatsappLink } from "@/lib/utils";
import { SplitText } from "@/components/ui/SplitText";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { ArrowRight, WhatsAppIcon } from "@/components/ui/Icons";
import { scrollToTarget, useLenis } from "@/components/providers/SmoothScroll";

const HeroCanvas = dynamic(() => import("./HeroCanvas"), { ssr: false });

function LocalTime() {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "America/Port-au-Prince",
    });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, []);
  return <span className="tabular-nums">{time ?? "--:--"}</span>;
}

interface Props {
  title: string;
  subtitle: string;
  whatsapp: string;
  available: boolean;
}

export function Hero({ title, subtitle, whatsapp, available }: Props) {
  const t = useTranslations("hero");
  const tn = useTranslations("nav");
  const tw = useTranslations("whatsapp");
  const root = useRef<HTMLElement>(null);
  const introDone = useAppStore((s) => s.introDone);
  const lenis = useLenis();
  const [showCanvas, setShowCanvas] = useState(false);

  // Charge Three.js après l'intro, quand le navigateur est disponible
  useEffect(() => {
    if (!introDone) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(() => setShowCanvas(true), { timeout: 1200 });
    else window.setTimeout(() => setShowCanvas(true), 300);
  }, [introDone]);

  // Timeline d'entrée cinématique
  useGSAP(
    () => {
      if (!introDone) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const q = gsap.utils.selector(root);
      gsap.set(q("[data-hero-anim]"), { opacity: 1 });
      if (reduced) return;

      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.from(q("[data-hero-glow]"), { scale: 0.6, opacity: 0, duration: 2.4 }, 0)
        .from(
          q("[data-hero-title] [data-char]"),
          {
            yPercent: 120,
            rotate: 8,
            duration: 1.4,
            stagger: 0.028,
          },
          0.1,
        )
        .from(q("[data-hero-eyebrow] > *"), { yPercent: 100, opacity: 0, duration: 1, stagger: 0.08 }, 0.4)
        .from(q("[data-hero-sub] [data-word]"), { yPercent: 110, duration: 1, stagger: 0.015 }, 0.7)
        .from(q("[data-hero-cta] > *"), { y: 40, opacity: 0, duration: 1.1, stagger: 0.1 }, 0.85)
        .from(q("[data-hero-meta] > *"), { opacity: 0, y: 16, duration: 1, stagger: 0.08 }, 1.1)
        .from(q("[data-hero-line]"), { scaleX: 0, duration: 1.6, ease: "expo.inOut" }, 0.6);

      // Sortie au scroll : le titre s'élève et s'estompe, le fond 3D recule
      gsap.to(q("[data-hero-content]"), {
        yPercent: -18,
        opacity: 0.15,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
      gsap.to(q("[data-hero-bg]"), {
        yPercent: 25,
        scale: 1.1,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
    },
    { scope: root, dependencies: [introDone] },
  );

  return (
    <section
      ref={root}
      id="top"
      data-theme="dark"
      className="relative flex min-h-[100svh] flex-col overflow-hidden"
      aria-labelledby="hero-title"
    >
      {/* Fond : halo + particules 3D */}
      <div data-hero-bg className="pointer-events-none absolute inset-0" aria-hidden>
        <div
          data-hero-glow
          className="absolute left-1/2 top-[62%] h-[70vmax] w-[70vmax] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.35)_0%,rgba(37,99,235,0.08)_40%,transparent_70%)]"
        />
        <div className={`absolute inset-0 transition-opacity duration-[2000ms] ${showCanvas ? "opacity-100" : "opacity-0"}`}>
          {showCanvas && <HeroCanvas />}
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-theme-bg to-transparent" />
        <div className="grain absolute inset-0 overflow-hidden" />
      </div>

      <div data-hero-content className="container-x relative flex flex-1 flex-col justify-center pb-10 pt-32 md:pb-14 md:pt-40">
        <div data-hero-eyebrow data-hero-anim className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 overflow-hidden md:mb-12">
          <span className="h-px w-10 bg-brand-light" aria-hidden />
          <span className="font-display text-xs uppercase tracking-[0.25em] text-theme-fg/70">{t("eyebrow")}</span>
          <span className="inline-flex items-center gap-2 font-display text-xs uppercase tracking-[0.2em] text-theme-muted xl:hidden">
            <span className={`h-1.5 w-1.5 rounded-full ${available ? "bg-emerald-400" : "bg-amber-400"}`} />
            {available ? tn("available") : tn("unavailable")}
          </span>
        </div>

        <h1 id="hero-title" data-hero-title data-hero-anim className="max-w-[14ch] font-display text-giant font-bold">
          <SplitText text={title} split="chars" emClassName="font-serif italic font-normal tracking-[-0.02em] text-brand-light" />
        </h1>

        <div data-hero-line data-hero-anim className="mt-10 h-px w-full origin-left bg-theme-fg/15 md:mt-14" />

        <div className="mt-8 grid gap-8 md:mt-10 md:grid-cols-12 md:items-end">
          <div data-hero-sub data-hero-anim className="md:col-span-5">
            <SplitText as="p" text={subtitle} split="words" className="max-w-md text-lg leading-relaxed text-theme-fg/75 md:text-xl" />
          </div>
          <div data-hero-cta data-hero-anim className="flex flex-col gap-3 sm:flex-row md:col-span-7 md:justify-end">
            <MagneticButton
              href="#projects"
              onClick={(e) => {
                e.preventDefault();
                scrollToTarget(lenis, "#projects");
              }}
              icon={<ArrowRight className="h-5 w-5" />}
            >
              {t("ctaProjects")}
            </MagneticButton>
            <MagneticButton
              href={whatsappLink(whatsapp, tw("prefill"))}
              external
              variant="whatsapp"
              icon={<WhatsAppIcon className="h-5 w-5" />}
            >
              {t("ctaWhatsapp")}
            </MagneticButton>
          </div>
        </div>
      </div>

      <div data-hero-meta data-hero-anim className="container-x relative flex items-end justify-between pb-6 md:pb-8">
        <p className="hidden font-display text-xs uppercase tracking-[0.2em] text-theme-muted sm:block">
          {t("location")} · {t("localTime")} <LocalTime />
        </p>
        <button
          type="button"
          onClick={() => scrollToTarget(lenis, "#about")}
          className="group mx-auto flex flex-col items-center gap-3 font-display text-[11px] uppercase tracking-[0.3em] text-theme-fg/60 transition-colors hover:text-theme-fg sm:mx-0"
          aria-label={t("scroll")}
        >
          <span className="relative flex h-11 w-7 justify-center rounded-full ring-1 ring-current">
            <span className="mt-2 h-2 w-1 rounded-full bg-brand-light motion-safe:animate-scroll-dot" />
          </span>
          {t("scroll")}
        </button>
        <span className="hidden w-[180px] sm:block" aria-hidden />
      </div>
    </section>
  );
}
