"use client";

import { useRef } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { gsap, useGSAP } from "@/lib/gsap";
import type { ProjectView } from "@/lib/types";
import { SplitText } from "@/components/ui/SplitText";
import { TransitionLink } from "@/components/ui/TransitionLink";
import { usePageTransition } from "@/components/providers/TransitionProvider";
import { useAppStore } from "@/lib/store";
import { PLACEHOLDER } from "@/components/sections/Projects";

/** Grande image plein écran : même cadrage que l'overlay de transition partagée. */
export function ProjectHero({ project, index, total }: { project: ProjectView; index: number; total: number }) {
  const t = useTranslations("projects");
  const root = useRef<HTMLElement>(null);
  const { sharedImageReady } = usePageTransition();
  const introDone = useAppStore((s) => s.introDone);

  useGSAP(
    () => {
      if (!introDone) return;
      const q = gsap.utils.selector(root);
      gsap.set(q("[data-hero-anim]"), { opacity: 1 });
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap
        .timeline({ delay: 0.35 })
        .from(q("[data-char]"), { yPercent: 120, rotate: 6, duration: 1.3, stagger: 0.025, ease: "expo.out" })
        .from(q("[data-hero-meta]"), { y: 20, opacity: 0, duration: 1, stagger: 0.08 }, 0.3);
      gsap.to(q("[data-hero-image]"), {
        yPercent: 18,
        scale: 1.08,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
      });
    },
    { scope: root, dependencies: [introDone] },
  );

  return (
    <section ref={root} data-theme="deep" className="relative h-[100svh] min-h-[560px] overflow-hidden">
      <div data-hero-image className="absolute inset-0 will-change-transform">
        <Image
          src={project.cover || PLACEHOLDER}
          alt={project.title}
          fill
          priority
          sizes="100vw"
          className="object-cover"
          onLoad={sharedImageReady}
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-night-950/80 via-night-950/10 to-transparent" />
      <div className="container-x relative flex h-full flex-col justify-end pb-10 text-paper md:pb-16">
        <div data-hero-meta className="mb-6 flex items-center gap-4">
          <TransitionLink
            href="/#projects"
            className="group inline-flex items-center gap-2 rounded-full bg-night-950/50 px-4 py-2 font-display text-sm backdrop-blur-md transition-colors hover:bg-brand"
          >
            <span className="transition-transform duration-500 ease-expo group-hover:-translate-x-1">←</span> {t("back")}
          </TransitionLink>
          <span className="font-display text-sm tabular-nums text-paper/70">
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
        </div>
        <h1 data-hero-anim className="font-display text-giant font-bold">
          <SplitText text={project.title} split="chars" />
        </h1>
        {project.excerpt && (
          <p data-hero-meta className="mt-6 max-w-xl text-lg text-paper/80 md:text-xl">
            {project.excerpt}
          </p>
        )}
      </div>
    </section>
  );
}
