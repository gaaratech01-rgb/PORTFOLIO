"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useLenis } from "@/components/providers/SmoothScroll";
import { cn } from "@/lib/utils";

function Row({ items, reverse, outlined, className }: { items: string[]; reverse?: boolean; outlined?: boolean; className?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const lenis = useLenis();

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let x = 0;
    let direction = reverse ? 1 : -1;
    let lastY = window.scrollY;
    let skew = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    const tick = (_t: number, deltaMs: number) => {
      if (!visible) return;
      const dt = Math.min(deltaMs, 50) / 16.67;
      // Vitesse du scroll : Lenis si actif, sinon différence de position native
      const y = window.scrollY;
      const v = lenis ? lenis.velocity : y - lastY;
      lastY = y;
      if (Math.abs(v) > 0.1) direction = (v > 0 ? -1 : 1) * (reverse ? -1 : 1);
      const speed = 0.9 + Math.min(Math.abs(v), 80) * 0.35;
      x += direction * speed * dt;
      const half = el.scrollWidth / 2;
      if (half > 0) {
        if (x <= -half) x += half;
        if (x > 0) x -= half;
      }
      skew += (gsap.utils.clamp(-8, 8, -v * 0.25) - skew) * 0.1;
      el.style.transform = `translate3d(${x}px,0,0) skewX(${skew}deg)`;
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
    };
  }, [lenis, reverse]);

  const content = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((item, i) => (
        <span key={`${item}-${i}`} className="flex items-center">
          <span
            className={cn(
              "whitespace-nowrap px-6 font-display text-[clamp(2.75rem,8vw,7.5rem)] font-bold leading-none tracking-[-0.04em] md:px-10",
              outlined ? "text-stroke" : "text-theme-fg",
            )}
          >
            {item}
          </span>
          <svg viewBox="0 0 24 24" className="h-8 w-8 shrink-0 text-brand md:h-14 md:w-14" aria-hidden>
            <path fill="currentColor" d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z" />
          </svg>
        </span>
      ))}
    </div>
  );

  return (
    <div className={cn("flex overflow-hidden", className)}>
      <div ref={track} className="flex will-change-transform">
        {content(false)}
        {content(true)}
      </div>
    </div>
  );
}

/** Bandeau défilant infini des services ; sa vitesse et sa direction suivent le scroll. */
export function Marquee({ items, label }: { items: string[]; label: string }) {
  if (!items.length) return null;
  const doubled = items.length < 4 ? [...items, ...items] : items;
  return (
    <section data-theme="dark" aria-label={label} className="relative overflow-hidden py-10 md:py-16">
      <ul className="sr-only">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
      <div aria-hidden className="-rotate-2 space-y-2 md:space-y-4">
        <Row items={doubled} />
        <Row items={[...doubled].reverse()} reverse outlined />
      </div>
    </section>
  );
}
