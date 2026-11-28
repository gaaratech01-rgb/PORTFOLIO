"use client";

import { useRef, type MouseEvent } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { useDeferredGSAP } from "@/hooks/useDeferredGSAP";
import { Link } from "@/i18n/navigation";
import { useTilt } from "@/hooks/useTilt";
import type { ProjectView } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { ArrowIcon } from "@/components/ui/Icons";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { TransitionLink } from "@/components/ui/TransitionLink";
import { usePageTransition } from "@/components/providers/TransitionProvider";
import { scrollToTarget, useLenis } from "@/components/providers/SmoothScroll";
import { SplitText } from "@/components/ui/SplitText";

export const PLACEHOLDER = "/images/project-placeholder.webp";

function ProjectCard({ project, index, total }: { project: ProjectView; index: number; total: number }) {
  const t = useTranslations("projects");
  const card = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const { navigateWithImage } = usePageTransition();
  useTilt(card, { max: 6 });

  const href = `/projects/${project.slug}`;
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
    <article data-project-card className="group/card relative w-full shrink-0 lg:w-[clamp(420px,40vw,680px)] lg:even:mt-[8vh]">
      <Link
        href={href}
        onClick={onClick}
        data-cursor-text={t("view")}
        className="block rounded-[24px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-brand-light"
      >
        <div ref={card} className="relative will-change-transform" style={{ ["--mx" as string]: "50%", ["--my" as string]: "50%" }}>
          {/* Halo lumineux qui suit le curseur */}
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-6 -z-10 rounded-[40px] opacity-0 blur-2xl transition-opacity duration-700 group-hover/card:opacity-100"
            style={{ background: "radial-gradient(400px circle at var(--mx) var(--my), rgba(96,165,250,0.45), transparent 60%)" }}
          />
          <div
            ref={media}
            data-card-media
            className="relative aspect-[4/3] overflow-hidden rounded-[24px] bg-night-800 ring-1 ring-white/10 lg:aspect-auto lg:h-[52vh]"
          >
            <div data-card-img className="absolute inset-0 transition-transform duration-[1.4s] ease-expo group-hover/card:scale-[1.08]">
              <Image
                src={project.cover || PLACEHOLDER}
                alt={project.title}
                fill
                sizes="(min-width: 1024px) 42vw, 92vw"
                className="object-cover"
                priority={index < 2}
              />
            </div>
            <div
              aria-hidden
              className="absolute inset-0 opacity-0 mix-blend-soft-light transition-opacity duration-700 group-hover/card:opacity-100"
              style={{ background: "radial-gradient(600px circle at var(--mx) var(--my), rgba(255,255,255,0.35), transparent 50%)" }}
            />
            <div className="absolute left-4 top-4 flex gap-2">
              {project.featured && (
                <span className="rounded-full bg-brand px-3 py-1 font-display text-[11px] font-medium uppercase tracking-wider text-white">
                  {t("featured")}
                </span>
              )}
              {project.category && (
                <span className="rounded-full bg-night-950/60 px-3 py-1 font-display text-[11px] uppercase tracking-wider text-paper backdrop-blur-md">
                  {project.category}
                </span>
              )}
            </div>
            <span className="absolute bottom-4 right-4 flex h-12 w-12 items-center justify-center rounded-full bg-paper text-night transition-transform duration-700 ease-expo group-hover/card:rotate-45 lg:hidden">
              <ArrowIcon className="h-5 w-5" />
            </span>
          </div>
        </div>
        <div className="mt-5 flex items-start justify-between gap-6">
          <div>
            <h3 className="font-display text-2xl font-bold tracking-tight md:text-4xl">
              <span className="bg-gradient-to-r from-current to-current bg-[length:0%_2px] bg-left-bottom bg-no-repeat transition-[background-size] duration-700 ease-expo group-hover/card:bg-[length:100%_2px]">
                {project.title}
              </span>
            </h3>
            {project.excerpt && <p className="mt-2 max-w-md text-theme-fg/65">{project.excerpt}</p>}
          </div>
          <p className="shrink-0 font-display text-sm tabular-nums text-theme-muted">
            {String(index + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
            {project.year && <span className="block text-right">{project.year}</span>}
          </p>
        </div>
      </Link>
    </article>
  );
}

export function Projects({ projects }: { projects: ProjectView[] }) {
  const t = useTranslations("projects");
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const lenis = useLenis();

  useDeferredGSAP(
    () => {
      const mm = gsap.matchMedia();
      const cards = gsap.utils.toArray<HTMLElement>("[data-project-card]");
      if (!cards.length) return;

      // Ordinateur : défilement horizontal épinglé
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const el = track.current!;
        const distance = () => Math.max(0, el.scrollWidth - window.innerWidth);
        const tween = gsap.to(el, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: section.current,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 1,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            onUpdate: (self) => progress.current && (progress.current.style.transform = `scaleX(${self.progress})`),
          },
        });
        cards.forEach((card) => {
          const mediaEl = card.querySelector("[data-card-media]");
          const img = card.querySelector("[data-card-img] img");
          gsap.fromTo(
            mediaEl,
            { clipPath: "inset(0% 0% 0% 100%)" },
            {
              clipPath: "inset(0% 0% 0% 0%)",
              ease: "expo.out",
              duration: 1.4,
              scrollTrigger: { trigger: card, containerAnimation: tween, start: "left 95%", toggleActions: "play none none reverse" },
            },
          );
          gsap.fromTo(
            img,
            { xPercent: -8, scale: 1.15 },
            {
              xPercent: 8,
              scale: 1.15,
              ease: "none",
              scrollTrigger: { trigger: card, containerAnimation: tween, start: "left right", end: "right left", scrub: true },
            },
          );
        });
        return () => ScrollTrigger.refresh();
      });

      // Mobile / tablette : liste verticale avec révélations
      mm.add("(max-width: 1023px) and (prefers-reduced-motion: no-preference)", () => {
        cards.forEach((card) => {
          const mediaEl = card.querySelector("[data-card-media]");
          gsap.fromTo(
            mediaEl,
            { clipPath: "inset(18% 8% 18% 8% round 24px)" },
            {
              clipPath: "inset(0% 0% 0% 0% round 24px)",
              duration: 1.4,
              ease: "expo.out",
              scrollTrigger: { trigger: card, start: "top 88%", once: true },
            },
          );
          gsap.from(card.querySelector("h3"), {
            y: 30,
            opacity: 0,
            duration: 1,
            scrollTrigger: { trigger: card, start: "top 75%", once: true },
          });
        });
      });
      return () => mm.revert();
    },
    { scope: section, dependencies: [projects.length] },
  );

  return (
    <section ref={section} id="projects" data-theme="deep" className="relative overflow-hidden" aria-labelledby="projects-title">
      <div className="flex flex-col py-24 md:py-32 lg:h-[100svh] lg:justify-center lg:py-0">
        <div className="container-x flex flex-col gap-6 md:flex-row md:items-end md:justify-between lg:mb-[5vh]">
          <div>
            <SectionLabel index="02" className="mb-6">
              {t("label")}
            </SectionLabel>
            <div id="projects-title">
              <AnimatedHeading text={t("title")} className="max-w-[16ch] font-display text-big font-bold" />
            </div>
          </div>
          {projects.length > 0 && (
            <p className="hidden items-center gap-3 font-display text-sm uppercase tracking-[0.2em] text-theme-muted lg:flex">
              {t("drag")} <span aria-hidden>→</span>
            </p>
          )}
        </div>

        {projects.length > 0 ? (
          <div className="mt-12 lg:mt-0">
            <div
              ref={track}
              className="container-x flex flex-col gap-16 will-change-transform lg:w-max lg:max-w-none lg:flex-row lg:items-start lg:gap-[4vw] lg:pr-[12vw]"
            >
              {projects.map((p, i) => (
                <ProjectCard key={p.id} project={p} index={i} total={projects.length} />
              ))}
              <div className="flex shrink-0 flex-col items-start justify-center gap-6 rounded-[24px] border border-dashed border-theme-fg/20 p-8 lg:h-[52vh] lg:w-[28vw] lg:p-12">
                <SplitText
                  as="p"
                  text={t("ctaTitle")}
                  split="words"
                  mask={false}
                  className="font-display text-3xl font-bold tracking-tight md:text-4xl"
                />
                <MagneticButton
                  href="#contact"
                  variant="outline"
                  size="md"
                  icon={<ArrowIcon className="h-4 w-4" />}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToTarget(lenis, "#contact");
                  }}
                >
                  {t("ctaButton")}
                </MagneticButton>
              </div>
            </div>
            <div className="container-x mt-10 hidden lg:block">
              <div className="h-px w-full bg-theme-fg/10">
                <div ref={progress} className="h-full origin-left scale-x-0 bg-brand-light" />
              </div>
            </div>
          </div>
        ) : (
          <div className="container-x mt-12">
            <div className={cn("flex flex-col items-start gap-6 rounded-[28px] border border-dashed border-theme-fg/20 p-8 md:p-14")}>
              <p className="max-w-xl text-xl text-theme-fg/75">{t("empty")}</p>
              <TransitionLink href="/#contact" className="font-display text-lg font-medium text-brand-light underline underline-offset-8">
                {t("emptyCta")}
              </TransitionLink>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
