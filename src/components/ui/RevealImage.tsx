"use client";

import { useRef } from "react";
import Image, { type ImageProps } from "next/image";
import { gsap } from "@/lib/gsap";
import { useDeferredGSAP } from "@/hooks/useDeferredGSAP";
import { cn } from "@/lib/utils";

interface Props extends Omit<ImageProps, "className"> {
  className?: string;
  imageClassName?: string;
  /** Direction de la révélation clip-path */
  from?: "bottom" | "top" | "left" | "right" | "center";
  /** Amplitude de la parallaxe interne (en %) — 0 pour désactiver */
  parallax?: number;
}

const clipFrom: Record<NonNullable<Props["from"]>, string> = {
  bottom: "inset(100% 0% 0% 0%)",
  top: "inset(0% 0% 100% 0%)",
  left: "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
  center: "inset(50% 50% 50% 50%)",
};

/** Image révélée en clip-path au scroll, avec parallaxe et dézoom intérieurs. */
export function RevealImage({ className, imageClassName, from = "bottom", parallax = 10, alt, ...image }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useDeferredGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(
        wrap.current,
        { clipPath: clipFrom[from] },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          duration: 1.6,
          ease: "expo.inOut",
          scrollTrigger: { trigger: wrap.current, start: "top 85%", once: true },
        },
      );
      gsap.fromTo(
        inner.current,
        { scale: 1.35 },
        {
          scale: 1,
          duration: 2,
          ease: "expo.out",
          scrollTrigger: { trigger: wrap.current, start: "top 85%", once: true },
        },
      );
      if (parallax) {
        gsap.fromTo(
          inner.current?.firstElementChild ?? null,
          { yPercent: -parallax },
          {
            yPercent: parallax,
            ease: "none",
            scrollTrigger: { trigger: wrap.current, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      }
    },
    { scope: wrap },
  );

  return (
    <div ref={wrap} className={cn("relative overflow-hidden", className)}>
      <div ref={inner} className="absolute inset-0 will-change-transform">
        <div className={cn("absolute inset-0", parallax ? "-inset-y-[12%]" : "")}>
          <Image alt={alt} fill className={cn("object-cover", imageClassName)} {...image} />
        </div>
      </div>
    </div>
  );
}
