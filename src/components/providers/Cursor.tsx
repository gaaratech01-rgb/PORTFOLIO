"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "@/lib/gsap";
import { useFinePointer, useReducedMotion } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";

type Mode = "default" | "hover" | "label" | "hidden";

/**
 * Curseur personnalisé : un point précis + un anneau qui suit avec inertie.
 * - [data-cursor="hover"] : l'anneau grossit
 * - [data-cursor-text="Voir"] : l'anneau devient une pastille avec le texte
 * Désactivé sur écran tactile et avec prefers-reduced-motion.
 */
export function Cursor() {
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const enabled = fine && !reduced;
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("default");
  const [label, setLabel] = useState("");
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();

  // Après un changement de page, l'élément survolé a disparu : on réinitialise.
  useEffect(() => {
    setMode("default");
  }, [pathname]);

  useEffect(() => {
    if (!enabled || !dot.current || !ring.current) return;
    document.documentElement.classList.add("has-custom-cursor");

    const dx = gsap.quickTo(dot.current, "x", { duration: 0.12, ease: "power3.out" });
    const dy = gsap.quickTo(dot.current, "y", { duration: 0.12, ease: "power3.out" });
    const rx = gsap.quickTo(ring.current, "x", { duration: 0.55, ease: "power3.out" });
    const ry = gsap.quickTo(ring.current, "y", { duration: 0.55, ease: "power3.out" });

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      setVisible(true);
      dx(e.clientX);
      dy(e.clientY);
      rx(e.clientX);
      ry(e.clientY);
    };
    const onOver = (e: PointerEvent) => {
      const target = e.target as Element | null;
      const labelled = target?.closest<HTMLElement>("[data-cursor-text]");
      if (labelled) {
        setMode("label");
        setLabel(labelled.dataset.cursorText ?? "");
        return;
      }
      if (target?.closest("[data-cursor='hide'], input, textarea, select")) return setMode("hidden");
      if (target?.closest("a, button, [role='button'], label, [data-cursor='hover']")) return setMode("hover");
      setMode("default");
    };
    const onLeaveWindow = () => setVisible(false);
    const onDown = () => ring.current && gsap.to(ring.current, { scale: 0.85, duration: 0.2 });
    const onUp = () => ring.current && gsap.to(ring.current, { scale: 1, duration: 0.4, ease: "elastic.out(1,0.4)" });

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.documentElement.addEventListener("pointerleave", onLeaveWindow);
    return () => {
      document.documentElement.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeaveWindow);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden
      className={cn("pointer-events-none fixed inset-0 z-[9999] transition-opacity duration-300", visible ? "opacity-100" : "opacity-0")}
    >
      <div ref={ring} className="absolute left-0 top-0">
        <div
          className={cn(
            "flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition-[width,height,background-color,border-color,opacity] duration-500 ease-expo",
            mode === "default" && "h-10 w-10 border-white/40 mix-blend-difference",
            mode === "hover" && "h-16 w-16 border-white/80 bg-white/10 mix-blend-difference",
            mode === "label" && "h-24 w-24 border-transparent bg-brand",
            mode === "hidden" && "h-6 w-6 border-transparent opacity-0",
          )}
        >
          <span
            className={cn(
              "font-display text-[13px] font-medium uppercase tracking-wider text-white transition-all duration-300",
              mode === "label" ? "scale-100 opacity-100" : "scale-50 opacity-0",
            )}
          >
            {label}
          </span>
        </div>
      </div>
      <div ref={dot} className="absolute left-0 top-0">
        <div
          className={cn(
            "h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white mix-blend-difference transition-transform duration-300",
            (mode === "label" || mode === "hidden") && "scale-0",
          )}
        />
      </div>
    </div>
  );
}
