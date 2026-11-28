"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { gsap } from "@/lib/gsap";
import { appStore } from "@/lib/store";

const SESSION_KEY = "gt-intro-seen";

/**
 * Préchargeur : compteur 0 → 100 % synchronisé avec le chargement réel
 * (polices + window.load), puis ouverture en rideau sur la page.
 * Joué une seule fois par session.
 */
export function Preloader() {
  const t = useTranslations("preloader");
  const root = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {}
    if (!el || seen || document.documentElement.dataset.intro === "seen") {
      if (el) el.style.display = "none";
      appStore.set({ introDone: true });
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.documentElement.style.overflow = "hidden";
    const progress = { value: 0 };
    const render = () => {
      const v = Math.round(progress.value);
      if (counter.current) counter.current.textContent = String(v).padStart(2, "0");
      if (bar.current) bar.current.style.transform = `scaleX(${progress.value / 100})`;
    };

    // Chargement réel (polices + ressources), plafonné à 5 s pour les réseaux lents
    const loaded = Promise.race([
      Promise.all([
        document.fonts?.ready ?? Promise.resolve(),
        document.readyState === "complete" ? Promise.resolve() : new Promise((r) => window.addEventListener("load", r, { once: true })),
      ]),
      new Promise((r) => window.setTimeout(r, 5000)),
    ]);

    const finish = () => {
      try {
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch {}
      document.documentElement.style.overflow = "";
      const tl = gsap.timeline({
        onComplete: () => {
          el.style.display = "none";
        },
      });
      if (reduced) {
        tl.to(el, { autoAlpha: 0, duration: 0.4 }).call(() => appStore.set({ introDone: true }), [], 0.1);
        return;
      }
      tl.to("[data-preloader-fade]", { yPercent: -120, opacity: 0, duration: 0.7, ease: "expo.in", stagger: 0.04 })
        .to("[data-preloader-panel]", { yPercent: -100, duration: 1.1, ease: "expo.inOut", stagger: 0.08 }, "-=0.2")
        .call(() => appStore.set({ introDone: true }), [], "-=0.75");
    };

    // Monte jusqu'à 85 % en douceur, puis termine dès que tout est chargé.
    const intro = gsap.to(progress, { value: 85, duration: reduced ? 0.4 : 1.1, ease: "power2.inOut", onUpdate: render });
    let cancelled = false;
    Promise.all([loaded, new Promise((r) => intro.eventCallback("onComplete", r))]).then(() => {
      if (cancelled) return;
      gsap.to(progress, { value: 100, duration: reduced ? 0.2 : 0.45, ease: "power3.out", onUpdate: render, onComplete: finish });
    });

    return () => {
      cancelled = true;
      intro.kill();
      document.documentElement.style.overflow = "";
    };
  }, []);

  return (
    <div ref={root} className="preloader fixed inset-0 z-[9500]" role="status" aria-live="polite" aria-label={t("label")}>
      <div data-preloader-panel className="absolute inset-0 bg-brand" />
      <div
        data-preloader-panel
        className="absolute inset-0 flex flex-col justify-between bg-night-950 px-5 py-6 text-paper md:px-10 md:py-10"
      >
        <div className="flex items-center justify-between overflow-hidden font-display text-sm uppercase tracking-[0.2em] text-paper/60">
          <span data-preloader-fade>GaaraTech</span>
          <span data-preloader-fade>{t("label")}</span>
        </div>
        <div className="flex items-end justify-between gap-6 overflow-hidden">
          <div data-preloader-fade className="flex items-start font-display font-bold leading-[0.8] tracking-[-0.06em]">
            <span ref={counter} className="text-[clamp(7rem,28vw,22rem)] tabular-nums">
              00
            </span>
            <span className="mt-[0.1em] text-[clamp(2rem,7vw,6rem)] text-brand-light">%</span>
          </div>
          <p data-preloader-fade className="hidden max-w-[14rem] pb-6 text-right font-serif text-2xl italic text-paper/70 md:block">
            {t("tagline")}
          </p>
        </div>
        <div className="h-px w-full overflow-hidden bg-paper/10">
          <div ref={bar} data-preloader-fade className="h-full w-full origin-left scale-x-0 bg-brand-light" />
        </div>
      </div>
    </div>
  );
}
