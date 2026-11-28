"use client";

import { usePathname } from "next/navigation";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { useDeferredGSAP } from "@/hooks/useDeferredGSAP";

export const themes = {
  dark: { bg: "11 31 58", fg: "248 250 252", muted: "148 163 184", line: "248 250 252", accent: "96 165 250" },
  deep: { bg: "6 19 42", fg: "248 250 252", muted: "148 163 184", line: "248 250 252", accent: "96 165 250" },
  light: { bg: "248 250 252", fg: "11 31 58", muted: "71 85 105", line: "11 31 58", accent: "37 99 235" },
  blue: { bg: "37 99 235", fg: "248 250 252", muted: "219 234 254", line: "248 250 252", accent: "11 31 58" },
} as const;

export type ThemeName = keyof typeof themes;

function apply(name: ThemeName, immediate = false) {
  const t = themes[name] ?? themes.dark;
  const vars = { "--bg": t.bg, "--fg": t.fg, "--muted": t.muted, "--line": t.line, "--accent": t.accent };
  const root = document.documentElement;
  root.style.colorScheme = name === "light" ? "light" : "dark";
  if (immediate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    gsap.set(root, vars);
  } else {
    gsap.to(root, { ...vars, duration: 0.9, ease: "power2.inOut", overwrite: "auto" });
  }
}

/**
 * Change la couleur de fond (et du texte) au scroll : chaque section déclare
 * data-theme="dark|deep|light|blue" et le thème s'anime quand elle passe au centre de l'écran.
 */
export function ThemeController() {
  const pathname = usePathname();

  useDeferredGSAP(
    () => {
      let triggers: ScrollTrigger[] = [];
      // Créés après les autres ScrollTriggers (pins inclus) pour que leurs positions
      // tiennent compte de l'espace ajouté par le défilement horizontal épinglé.
      const id = window.setTimeout(() => {
        const sections = gsap.utils.toArray<HTMLElement>("main [data-theme], footer[data-theme]");
        const first = (sections[0]?.dataset.theme as ThemeName) ?? "dark";
        apply(first, true);
        triggers = sections.map((section) =>
          ScrollTrigger.create({
            trigger: section,
            start: "top 55%",
            end: "bottom 55%",
            refreshPriority: -10,
            onToggle: (self) => self.isActive && apply(section.dataset.theme as ThemeName),
          }),
        );
        ScrollTrigger.refresh();
      }, 60);
      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("load", refresh);
      document.fonts?.ready.then(refresh);
      return () => {
        window.clearTimeout(id);
        triggers.forEach((t) => t.kill());
        window.removeEventListener("load", refresh);
      };
    },
    { dependencies: [pathname], revertOnUpdate: true },
  );

  return null;
}
