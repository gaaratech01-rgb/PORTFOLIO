"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { animate, motion, MotionConfig, useMotionValue, type PanInfo } from "framer-motion";
import { useTranslations } from "next-intl";
import type { TestimonialView } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { ArrowRight } from "@/components/ui/Icons";

function Stars({ rating, label }: { rating: number; label: string }) {
  return (
    <div className="flex gap-1" role="img" aria-label={label}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" className={cn("h-4 w-4", i < rating ? "fill-brand-light" : "fill-theme-fg/15")} aria-hidden>
          <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.8l-5.2 2.8 1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
        </svg>
      ))}
    </div>
  );
}

/** Carrousel à glissement fluide (drag + inertie), uniquement avec de vrais avis publiés depuis l'admin. */
export function Testimonials({ items }: { items: TestimonialView[] }) {
  const t = useTranslations("testimonials");
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [index, setIndex] = useState(0);
  const [bounds, setBounds] = useState({ max: 0, stops: [0] });

  const measure = useCallback(() => {
    const v = viewport.current;
    const tr = track.current;
    if (!v || !tr) return;
    const slides = Array.from(tr.children) as HTMLElement[];
    const max = Math.max(0, tr.scrollWidth - v.clientWidth);
    const stops = slides.map((s) => Math.min(s.offsetLeft - slides[0].offsetLeft, max));
    const unique = stops.filter((s, i) => i === 0 || s > stops[i - 1] + 1);
    setBounds({ max, stops: unique.length ? unique : [0] });
  }, []);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (viewport.current) ro.observe(viewport.current);
    return () => ro.disconnect();
  }, [measure, items.length]);

  const goTo = useCallback(
    (i: number) => {
      const next = Math.max(0, Math.min(i, bounds.stops.length - 1));
      setIndex(next);
      animate(x, -bounds.stops[next], { type: "spring", stiffness: 220, damping: 32, mass: 0.9 });
    },
    [bounds.stops, x],
  );

  useEffect(() => {
    goTo(Math.min(index, bounds.stops.length - 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounds]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const projected = -x.get() - info.velocity.x * 0.25;
    let nearest = 0;
    bounds.stops.forEach((s, i) => {
      if (Math.abs(s - projected) < Math.abs(bounds.stops[nearest] - projected)) nearest = i;
    });
    goTo(nearest);
  };

  if (!items.length) return null;
  const count = bounds.stops.length;

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="testimonials"
        data-theme="dark"
        className="section-y relative overflow-hidden"
        aria-labelledby="testimonials-title"
        aria-roledescription="carousel"
      >
        <div className="container-x">
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div>
              <SectionLabel index="06" className="mb-6">
                {t("label")}
              </SectionLabel>
              <div id="testimonials-title">
                <AnimatedHeading text={t("title")} className="max-w-[14ch] font-display text-big font-bold" />
              </div>
            </div>
            {count > 1 && (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => goTo(index - 1)}
                  disabled={index === 0}
                  aria-label={t("prev")}
                  className="flex h-14 w-14 rotate-180 items-center justify-center rounded-full ring-1 ring-theme-fg/20 transition-colors hover:bg-brand hover:ring-brand disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <ArrowRight className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo(index + 1)}
                  disabled={index >= count - 1}
                  aria-label={t("next")}
                  className="flex h-14 w-14 items-center justify-center rounded-full ring-1 ring-theme-fg/20 transition-colors hover:bg-brand hover:ring-brand disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>

          <div
            ref={viewport}
            className="mt-14 overflow-visible md:mt-20"
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") goTo(index + 1);
              if (e.key === "ArrowLeft") goTo(index - 1);
            }}
          >
            <motion.div
              ref={track}
              className="flex cursor-grab gap-5 active:cursor-grabbing md:gap-8"
              style={{ x, touchAction: "pan-y" }}
              drag={bounds.max > 0 ? "x" : false}
              dragConstraints={{ left: -bounds.max, right: 0 }}
              dragElastic={0.12}
              dragMomentum={false}
              onDragEnd={onDragEnd}
              data-cursor-text={bounds.max > 0 ? t("drag") : undefined}
            >
              {items.map((item, i) => (
                <figure
                  key={item.id}
                  aria-roledescription="slide"
                  aria-label={`${i + 1} / ${items.length}`}
                  className="glass flex w-[85vw] shrink-0 select-none flex-col justify-between rounded-[28px] p-7 sm:w-[60vw] md:p-10 lg:w-[42vw] xl:w-[34vw]"
                >
                  <div>
                    <Stars rating={item.rating} label={t("rating", { rating: item.rating })} />
                    <blockquote className="mt-8 font-display text-xl font-medium leading-snug tracking-tight md:text-2xl">
                      <span className="font-serif text-4xl italic text-brand-light">“</span>
                      {item.content}
                    </blockquote>
                  </div>
                  <figcaption className="mt-10 flex items-center gap-4 border-t border-theme-fg/10 pt-6">
                    {item.photo ? (
                      <Image
                        src={item.photo}
                        alt=""
                        width={56}
                        height={56}
                        className="h-14 w-14 rounded-full object-cover"
                        draggable={false}
                      />
                    ) : (
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand font-display text-lg font-bold text-white">
                        {item.name.slice(0, 1)}
                      </span>
                    )}
                    <span>
                      <span className="block font-display text-lg font-semibold">{item.name}</span>
                      {item.company && <span className="block text-sm text-theme-muted">{item.company}</span>}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </motion.div>
          </div>

          {count > 1 && (
            <div className="mt-10 flex gap-2">
              {bounds.stops.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={t("goTo", { index: i + 1 })}
                  aria-current={i === index}
                  className="group flex h-6 items-center"
                >
                  <span
                    className={cn(
                      "block h-[3px] rounded-full transition-all duration-500 ease-expo",
                      i === index ? "w-12 bg-brand-light" : "w-6 bg-theme-fg/20 group-hover:bg-theme-fg/40",
                    )}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </MotionConfig>
  );
}
