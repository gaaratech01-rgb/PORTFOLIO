"use client";

import { useEffect, type RefObject } from "react";
import { useGSAP } from "@/lib/gsap";
import { appStore, useAppStore } from "@/lib/store";

type Callback = Parameters<typeof useGSAP>[0];
type Config = { scope?: RefObject<Element | null>; dependencies?: unknown[]; revertOnUpdate?: boolean };

/**
 * Comme useGSAP, mais n'installe les animations de scroll qu'une fois l'intro terminée
 * et le navigateur disponible : la mesure des ScrollTriggers (reflows) ne bloque plus
 * le premier rendu ni l'hydratation.
 */
export function useDeferredGSAP(callback: Callback, config: Config = {}) {
  const ready = useAppStore((s) => s.animReady);
  useGSAP(
    (context, contextSafe) => {
      if (!ready || typeof callback !== "function") return;
      return callback(context, contextSafe);
    },
    { ...config, dependencies: [...(config.dependencies ?? []), ready] },
  );
}

/** À monter une seule fois : passe animReady à true après l'intro, au premier moment libre. */
export function useAnimationsReadySignal() {
  const introDone = useAppStore((s) => s.introDone);
  useEffect(() => {
    if (!introDone || appStore.get().animReady) return;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const go = () => appStore.set({ animReady: true });
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(go, { timeout: 900 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(go, 200);
    return () => window.clearTimeout(id);
  }, [introDone]);
}
