"use client";

import { useRef, type MouseEvent } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { gsap } from "@/lib/gsap";
import { useDeferredGSAP } from "@/hooks/useDeferredGSAP";
import { Link } from "@/i18n/navigation";
import type { ProjectView } from "@/lib/types";
import { SplitText } from "@/components/ui/SplitText";
import { usePageTransition } from "@/components/providers/TransitionProvider";
import { PLACEHOLDER } from "@/components/sections/Projects";

/** Bloc « Projet suivant » : l'image se dévoile au scroll, puis s'étend en plein écran au clic. */
export function NextProject({ project }: { project: ProjectView }) {
  const t = useTranslations("projects");
  const root = useRef<HTMLElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const { navigateWithImage } = usePageTransition();
  const href = `/projects/${project.slug}`;

  useDeferredGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(
        media.current,
        { clipPath: "inset(12% 10% 12% 10% round 32px)" },
        {
          clipPath: "inset(0% 0% 0% 0% round 0px)",
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom bottom", scrub: true },
        },
      );
    },
    { scope: root },
  );

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || !media.current) return;
    e.preventDefault();
    navigateWithImage(href, {
      src: media.current.querySelector("img")?.currentSrc || project.cover || PLACEHOLDER,
      rect: media.current.getBoundingClientRect(),
      alt: project.title,
    });
  };

  return (
    <section ref={root} data-theme="deep" className="relative">
      <Link href={href} onClick={onClick} data-cursor-text={t("view")} className="group relative block h-[100svh] min-h-[520px]">
        <div ref={media} className="absolute inset-0 overflow-hidden">
          <Image
            src={project.cover || PLACEHOLDER}
            alt={project.title}
            fill
            sizes="100vw"
            className="object-cover transition-transform duration-[1.6s] ease-expo group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-night-950/80 via-night-950/10 to-transparent" />
        </div>
        <div className="container-x relative flex h-full flex-col justify-end pb-10 text-paper md:pb-16">
          <p className="font-display text-sm uppercase tracking-[0.25em] text-paper/70">{t("next")} →</p>
          <SplitText as="p" text={project.title} split="chars" className="mt-4 font-display text-giant font-bold" />
        </div>
      </Link>
    </section>
  );
}
