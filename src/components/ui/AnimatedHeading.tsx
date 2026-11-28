"use client";

import { useRef, type ElementType } from "react";
import { gsap } from "@/lib/gsap";
import { useDeferredGSAP } from "@/hooks/useDeferredGSAP";
import { SplitText } from "./SplitText";

interface Props {
  text: string;
  as?: ElementType;
  className?: string;
  split?: "chars" | "words";
  delay?: number;
  stagger?: number;
}

/** Titre révélé lettre par lettre (ou mot par mot) quand il entre dans l'écran. */
export function AnimatedHeading({ text, as = "h2", className, split = "chars", delay = 0, stagger }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useDeferredGSAP(
    () => {
      const targets = ref.current?.querySelectorAll(split === "chars" ? "[data-char]" : "[data-word]");
      if (!targets?.length) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from(targets, {
        yPercent: 115,
        rotate: split === "chars" ? 6 : 3,
        duration: 1.2,
        delay,
        ease: "expo.out",
        stagger: stagger ?? (split === "chars" ? 0.022 : 0.06),
        scrollTrigger: { trigger: ref.current, start: "top 85%", once: true },
      });
    },
    { scope: ref, dependencies: [text] },
  );

  return (
    <div ref={ref}>
      <SplitText as={as} text={text} split={split} className={className} />
    </div>
  );
}
