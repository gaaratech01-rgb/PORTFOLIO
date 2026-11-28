"use client";

import { scrollToTarget, useLenis } from "@/components/providers/SmoothScroll";

export function BackToTop({ label }: { label: string }) {
  const lenis = useLenis();
  return (
    <button
      type="button"
      onClick={() => scrollToTarget(lenis, 0)}
      className="group inline-flex items-center gap-2 font-display text-sm text-theme-fg/70 transition-colors hover:text-theme-fg"
    >
      {label}
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full ring-1 ring-theme-fg/20 transition-transform duration-500 ease-expo group-hover:-translate-y-1">
        ↑
      </span>
    </button>
  );
}
