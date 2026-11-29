"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { TransitionLink } from "@/components/ui/TransitionLink";
import { WhatsAppIcon } from "@/components/ui/Icons";
import { appStore, useAppStore } from "@/lib/store";
import { cn, formatWhatsapp, whatsappLink } from "@/lib/utils";
import { useLenis } from "@/components/providers/SmoothScroll";
import { Logo } from "./Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { RollText } from "./RollLink";

export interface NavItem {
  key: "projects" | "about" | "services" | "process" | "contact";
  href: string;
}

export function Header({ available, whatsapp, items }: { available: boolean; whatsapp: string; items: NavItem[] }) {
  const t = useTranslations("nav");
  const tw = useTranslations("whatsapp");
  const lenis = useLenis();
  const open = useAppStore((s) => s.menuOpen);
  const introDone = useAppStore((s) => s.introDone);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      if (Math.abs(y - last) > 6) {
        setHidden(y > last && y > 300);
        last = y;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (open) lenis?.stop();
    else lenis?.start();
    document.documentElement.classList.toggle("menu-open", open);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && appStore.set({ menuOpen: false });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, lenis]);

  const close = () => appStore.set({ menuOpen: false });

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[9999] focus:rounded-full focus:bg-brand focus:px-4 focus:py-2 focus:text-white"
      >
        {t("skip")}
      </a>
      <header
        className={cn(
          "pt-safe px-safe fixed inset-x-0 top-0 z-[900] transition-[transform,opacity] duration-700 ease-expo",
          (hidden && !open) || !introDone ? "-translate-y-full" : "translate-y-0",
          !introDone && "opacity-0",
        )}
      >
        <div
          className={cn(
            "mx-3 mt-3 flex items-center justify-between rounded-full px-4 py-2.5 transition-[background-color,box-shadow,backdrop-filter] duration-500 md:mx-6 md:mt-5 md:px-6 md:py-3",
            scrolled && !open
              ? "bg-theme-bg/70 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.35)] backdrop-blur-xl ring-1 ring-theme-fg/10"
              : "bg-transparent",
          )}
        >
          <TransitionLink
            href="/"
            onClick={close}
            aria-label="GaaraTech — accueil"
            className="relative z-10 text-theme-fg"
            data-cursor="hover"
          >
            <Logo markClassName="h-9 w-9 md:h-10 md:w-10" />
          </TransitionLink>

          <nav aria-label="Principal" className="hidden lg:block">
            <ul className="flex items-center gap-8">
              {items.map((item) => (
                <li key={item.key}>
                  <TransitionLink href={item.href} className="group font-display text-sm font-medium text-theme-fg/80 hover:text-theme-fg">
                    <RollText>{t(item.key)}</RollText>
                  </TransitionLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="relative z-10 flex items-center gap-3">
            <span
              className={cn(
                "hidden items-center gap-2 rounded-full px-3 py-1.5 font-display text-xs text-theme-fg/80 ring-1 ring-theme-fg/15 xl:inline-flex",
              )}
            >
              <span className={cn("relative h-2 w-2 rounded-full", available ? "bg-emerald-400" : "bg-amber-400")}>
                {available && <span className="absolute inset-0 rounded-full bg-emerald-400 motion-safe:animate-ping" />}
              </span>
              {available ? t("available") : t("unavailable")}
            </span>
            <LanguageSwitcher className="hidden md:flex" />
            <button
              type="button"
              onClick={() => appStore.set({ menuOpen: !open })}
              aria-expanded={open}
              aria-controls="mobile-menu"
              className="group flex h-11 items-center gap-3 rounded-full bg-theme-fg px-4 font-display text-sm font-medium text-theme-bg lg:hidden"
            >
              <span>{open ? t("close") : t("menu")}</span>
              <span className="relative block h-3 w-4">
                <span
                  className={cn(
                    "absolute left-0 h-[1.5px] w-4 bg-current transition-all duration-500 ease-expo",
                    open ? "top-1.5 rotate-45" : "top-0.5",
                  )}
                />
                <span
                  className={cn(
                    "absolute left-0 h-[1.5px] w-4 bg-current transition-all duration-500 ease-expo",
                    open ? "top-1.5 -rotate-45" : "top-2.5",
                  )}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Menu plein écran : ouverture en cercle (clip-path) et liens en cascade, en CSS pur */}
      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label={t("menu")}
        aria-hidden={!open}
        inert={!open}
        className={cn(
          "fixed inset-0 z-[850] flex flex-col overflow-y-auto overscroll-contain bg-night-950 px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[calc(6.5rem+env(safe-area-inset-top))] text-paper transition-[clip-path,visibility] duration-[800ms] ease-in-out-expo lg:hidden",
          open ? "visible [clip-path:circle(150%_at_90%_4%)]" : "invisible [clip-path:circle(0%_at_90%_4%)]",
        )}
      >
        <nav aria-label="Mobile" className="flex-1">
          <ul className="space-y-1">
            {items.map((item, i) => (
              <li key={item.key} className="overflow-hidden">
                <div
                  className={cn("transition-transform duration-700 ease-expo", open ? "translate-y-0" : "translate-y-[110%]")}
                  style={{ transitionDelay: open ? `${150 + i * 60}ms` : "0ms" }}
                >
                  <TransitionLink
                    href={item.href}
                    onClick={close}
                    className="flex items-baseline gap-4 py-1.5 font-display text-[clamp(2.25rem,11vw,4.5rem)] font-bold leading-[1.05] tracking-tight [@media(max-height:600px)]:text-[clamp(1.75rem,8vh,2.5rem)]"
                  >
                    <span className="font-sans text-sm font-normal text-brand-light">0{i + 1}</span>
                    {t(item.key)}
                  </TransitionLink>
                </div>
              </li>
            ))}
          </ul>
        </nav>
        <div
          className={cn(
            "flex flex-col gap-5 border-t border-paper/10 pt-6 transition-all duration-700 ease-expo [--bg:6_19_42] [--fg:248_250_252]",
            open ? "translate-y-0 opacity-100 delay-500" : "translate-y-5 opacity-0",
          )}
        >
          <a
            href={whatsappLink(whatsapp, tw("prefill"))}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-3 font-display text-lg"
          >
            <WhatsAppIcon className="h-5 w-5 text-[#25D366]" /> {formatWhatsapp(whatsapp)}
          </a>
          <LanguageSwitcher long />
        </div>
      </div>
    </>
  );
}
