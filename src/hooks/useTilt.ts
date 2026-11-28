"use client";

import { useEffect, type RefObject } from "react";
import { gsap } from "@/lib/gsap";

/**
 * Tilt 3D + halo lumineux : expose --mx / --my (position du curseur en %)
 * pour un dégradé radial en CSS, et incline la carte en perspective.
 */
export function useTilt<T extends HTMLElement>(ref: RefObject<T | null>, { max = 8 } = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.set(el, { transformPerspective: 1000, transformStyle: "preserve-3d" });
    const rxTo = gsap.quickTo(el, "rotationX", { duration: 0.8, ease: "power3.out" });
    const ryTo = gsap.quickTo(el, "rotationY", { duration: 0.8, ease: "power3.out" });

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty("--mx", `${px * 100}%`);
      el.style.setProperty("--my", `${py * 100}%`);
      ryTo((px - 0.5) * max * 2);
      rxTo(-(py - 0.5) * max * 2);
    };
    const onLeave = () => {
      rxTo(0);
      ryTo(0);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [ref, max]);
}
