"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { gsap } from "@/lib/gsap";
import { useDeferredGSAP } from "@/hooks/useDeferredGSAP";
import type { ProjectView } from "@/lib/types";
import { RevealImage } from "@/components/ui/RevealImage";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { ArrowIcon } from "@/components/ui/Icons";
import { SectionLabel } from "@/components/ui/SectionLabel";

export function ProjectBody({ project }: { project: ProjectView }) {
  const t = useTranslations("projects");
  const root = useRef<HTMLDivElement>(null);

  useDeferredGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-info]", {
        y: 40,
        opacity: 0,
        duration: 1.1,
        stagger: 0.08,
        scrollTrigger: { trigger: "[data-infos]", start: "top 85%", once: true },
      });
      gsap.from("[data-desc] p", {
        y: 40,
        opacity: 0,
        duration: 1.2,
        stagger: 0.1,
        scrollTrigger: { trigger: "[data-desc]", start: "top 85%", once: true },
      });
    },
    { scope: root },
  );

  const infos = [
    { label: t("client"), value: project.client },
    { label: t("year"), value: project.year ? String(project.year) : null },
    { label: t("category"), value: project.category },
  ].filter((i) => i.value);

  const paragraphs = project.description.split(/\n{2,}|\r\n\r\n/).filter(Boolean);

  return (
    <div ref={root}>
      <section data-theme="light" className="section-y">
        <div className="container-x">
          <dl data-infos className="grid grid-cols-2 gap-8 border-b border-theme-fg/15 pb-12 md:grid-cols-4">
            {infos.map((info) => (
              <div key={info.label} data-info>
                <dt className="font-display text-xs uppercase tracking-[0.2em] text-theme-muted">{info.label}</dt>
                <dd className="mt-2 font-display text-xl font-semibold">{info.value}</dd>
              </div>
            ))}
            {project.technologies.length > 0 && (
              <div data-info className="col-span-2 md:col-span-1">
                <dt className="font-display text-xs uppercase tracking-[0.2em] text-theme-muted">{t("technologies")}</dt>
                <dd className="mt-3 flex flex-wrap gap-2">
                  {project.technologies.map((tech) => (
                    <span key={tech.id} className="rounded-full bg-night/5 px-3 py-1 text-sm ring-1 ring-night/10">
                      {tech.name}
                    </span>
                  ))}
                </dd>
              </div>
            )}
          </dl>

          <div className="mt-16 grid gap-10 md:mt-24 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionLabel index="01">{t("overview")}</SectionLabel>
            </div>
            <div data-desc className="space-y-6 lg:col-span-8">
              {paragraphs.map((p, i) => (
                <p
                  key={i}
                  className={
                    i === 0
                      ? "font-display text-2xl font-medium leading-snug tracking-tight md:text-4xl"
                      : "text-lg leading-relaxed text-theme-fg/75"
                  }
                >
                  {p}
                </p>
              ))}
              {project.siteUrl && (
                <div className="pt-6">
                  <MagneticButton href={project.siteUrl} external icon={<ArrowIcon className="h-5 w-5" />}>
                    {t("visit")}
                  </MagneticButton>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {project.images.length > 0 && (
        <section data-theme="dark" className="section-y" aria-label={t("gallery")}>
          <div className="container-x">
            <SectionLabel index="02" className="mb-12">
              {t("gallery")}
            </SectionLabel>
            <div className="grid gap-5 md:grid-cols-2 md:gap-8">
              {project.images.map((img, i) => (
                <RevealImage
                  key={img.url}
                  src={img.url}
                  alt={img.alt}
                  sizes={i % 3 === 0 ? "100vw" : "(min-width: 768px) 50vw, 100vw"}
                  className={i % 3 === 0 ? "aspect-[16/10] rounded-[24px] md:col-span-2" : "aspect-[4/5] rounded-[24px]"}
                  from={i % 2 === 0 ? "bottom" : "top"}
                  parallax={8}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
