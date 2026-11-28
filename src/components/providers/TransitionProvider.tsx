"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { DOMKeyframesDefinition, AnimationOptions } from "framer-motion";
import { usePathname, useRouter } from "@/i18n/navigation";
import { LogoMark } from "@/components/layout/Logo";
import { useLenis } from "./SmoothScroll";

type Href = string;

interface SharedImage {
  src: string;
  rect: DOMRect;
  alt: string;
}

interface TransitionApi {
  /** Rideau animé avec le logo puis navigation. */
  navigate: (href: Href) => void;
  /** Transition d'image partagée : l'image s'étend en plein écran puis la page change. */
  navigateWithImage: (href: Href, image: SharedImage) => void;
  /** Appelé par la page de destination quand son image principale est prête. */
  sharedImageReady: () => void;
  isTransitioning: boolean;
}

const TransitionContext = createContext<TransitionApi | null>(null);

export function usePageTransition() {
  const ctx = useContext(TransitionContext);
  if (!ctx) throw new Error("usePageTransition doit être utilisé dans <TransitionProvider>");
  return ctx;
}

const EASE = [0.76, 0, 0.24, 1] as const;

/**
 * Framer Motion est chargé à la demande (préchargé dès que le navigateur est libre) :
 * il ne pèse pas sur le premier affichage, et il est prêt avant le premier clic.
 */
type FM = typeof import("framer-motion");
let fmPromise: Promise<FM> | null = null;
const loadMotion = () => (fmPromise ??= import("framer-motion"));
const prefersReduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function TransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const lenis = useLenis();
  const scope = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [shared, setShared] = useState<SharedImage | null>(null);
  const [busy, setBusy] = useState(false);
  const pendingPath = useRef<((path: string) => void) | null>(null);
  const imageReady = useRef<(() => void) | null>(null);

  const animateCurtain = useCallback(async (selector: string, keyframes: DOMKeyframesDefinition, options: AnimationOptions) => {
    const { animate } = await loadMotion();
    const targets = scope.current?.querySelectorAll<HTMLElement>(selector);
    if (targets?.length) await animate(Array.from(targets), keyframes, options);
  }, []);

  // Précharge Framer Motion pendant un temps mort
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const prefetch = () => void loadMotion();
    if (w.requestIdleCallback) w.requestIdleCallback(prefetch, { timeout: 4000 });
    else window.setTimeout(prefetch, 2500);
  }, []);

  // Résout la promesse d'attente dès que le pathname change.
  useEffect(() => {
    pendingPath.current?.(pathname);
    pendingPath.current = null;
  }, [pathname]);

  const waitForRoute = useCallback(
    (timeout = 4000) =>
      new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, timeout);
        pendingPath.current = () => {
          window.clearTimeout(timer);
          // Laisse React peindre la nouvelle page avant l'animation de sortie
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        };
      }),
    [],
  );

  const toTop = useCallback(() => {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
  }, [lenis]);

  const navigate = useCallback(
    async (href: Href) => {
      const [target, hash] = href.split("#");
      if (busy || (target === pathname && !hash)) return;
      if (prefersReduced()) {
        router.push(href);
        return;
      }
      setBusy(true);
      lenis?.stop();
      const root = scope.current;
      if (!root) return;
      root.style.visibility = "visible";
      await Promise.all([
        animateCurtain("[data-panel='1']", { y: ["100%", "0%"] }, { duration: 0.7, ease: EASE }),
        animateCurtain(
          "[data-panel='2']",
          { transform: ["translateY(100%)", "translateY(0%)"] },
          { duration: 0.7, ease: EASE, delay: 0.1 },
        ),
        animateCurtain("[data-logo]", { opacity: [0, 1], scale: [0.8, 1] }, { duration: 0.5, delay: 0.45 }),
      ]);
      const routeChanged = waitForRoute();
      router.push(href, { scroll: false });
      await routeChanged;
      lenis?.start();
      if (hash) {
        const el = document.getElementById(hash);
        if (lenis && el) lenis.scrollTo(el, { immediate: true, force: true });
        else el?.scrollIntoView();
      } else toTop();
      await Promise.all([
        animateCurtain("[data-logo]", { opacity: [1, 0], scale: [1, 1.1] }, { duration: 0.3 }),
        animateCurtain(
          "[data-panel='2']",
          { transform: ["translateY(0%)", "translateY(-100%)"] },
          { duration: 0.75, ease: EASE, delay: 0.15 },
        ),
        animateCurtain(
          "[data-panel='1']",
          { transform: ["translateY(0%)", "translateY(-100%)"] },
          { duration: 0.75, ease: EASE, delay: 0.25 },
        ),
      ]);
      root.style.visibility = "hidden";
      setBusy(false);
    },
    [animateCurtain, busy, lenis, pathname, router, scope, toTop, waitForRoute],
  );

  const navigateWithImage = useCallback(
    async (href: Href, image: SharedImage) => {
      if (busy) return;
      if (prefersReduced()) {
        router.push(href);
        return;
      }
      setBusy(true);
      lenis?.stop();
      setShared(image);
      // attend le montage de l'overlay
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const el = overlayRef.current;
      const { animate } = await loadMotion();
      if (el) {
        await animate(
          el,
          {
            top: [`${image.rect.top}px`, "0px"],
            left: [`${image.rect.left}px`, "0px"],
            width: [`${image.rect.width}px`, `${window.innerWidth}px`],
            height: [`${image.rect.height}px`, `${window.innerHeight}px`],
            borderRadius: ["24px", "0px"],
          },
          { duration: 0.9, ease: EASE },
        );
      }
      const ready = new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, 2500);
        imageReady.current = () => {
          window.clearTimeout(timer);
          resolve();
        };
      });
      const routeChanged = waitForRoute();
      router.push(href, { scroll: false });
      await routeChanged;
      toTop();
      await ready;
      lenis?.start();
      if (overlayRef.current) await animate(overlayRef.current, { opacity: [1, 0] }, { duration: 0.45, delay: 0.1 });
      setShared(null);
      setBusy(false);
    },
    [busy, lenis, router, toTop, waitForRoute],
  );

  const sharedImageReady = useCallback(() => {
    imageReady.current?.();
    imageReady.current = null;
  }, []);

  return (
    <TransitionContext.Provider value={{ navigate, navigateWithImage, sharedImageReady, isTransitioning: busy }}>
      {children}

      {/* Rideau avec logo */}
      <div ref={scope} aria-hidden className="pointer-events-none fixed inset-0 z-[9000]" style={{ visibility: "hidden" }}>
        <div data-panel="1" className="absolute inset-0 translate-y-full bg-brand" />
        <div data-panel="2" className="absolute inset-0 flex translate-y-full items-center justify-center bg-night-950">
          <div data-logo className="flex flex-col items-center gap-5 opacity-0">
            <LogoMark className="h-16 w-16" />
            <span className="font-display text-2xl font-bold tracking-tight text-paper">
              Gaara<span className="text-brand-light">Tech</span>
            </span>
          </div>
        </div>
      </div>

      {/* Image partagée (shared element) */}
      {shared && (
        <div
          ref={overlayRef}
          aria-hidden
          className="pointer-events-none fixed z-[8999] overflow-hidden bg-night-900"
          style={{
            top: shared.rect.top,
            left: shared.rect.left,
            width: shared.rect.width,
            height: shared.rect.height,
            borderRadius: 24,
          }}
        >
          {/* Même URL que l'image déjà chargée dans la carte : affichage instantané, sans nouveau téléchargement */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shared.src} alt={shared.alt} className="absolute inset-0 h-full w-full object-cover" decoding="sync" />
          <div className="absolute inset-0 bg-gradient-to-t from-night-950/80 via-night-950/10 to-transparent" />
        </div>
      )}
    </TransitionContext.Provider>
  );
}
