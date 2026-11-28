"use client";

import type { ComponentProps, MouseEvent } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { usePageTransition } from "@/components/providers/TransitionProvider";
import { scrollToTarget, useLenis } from "@/components/providers/SmoothScroll";
import { appStore } from "@/lib/store";

type Props = ComponentProps<typeof Link>;

/**
 * Lien interne avec transition rideau. Les ancres (#section) de la page courante
 * défilent en douceur avec Lenis au lieu de recharger.
 */
export function TransitionLink({ href, onClick, ...props }: Props) {
  const { navigate } = usePageTransition();
  const pathname = usePathname();
  const lenis = useLenis();

  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const raw = typeof href === "string" ? href : (href.pathname ?? "/") + (href.hash ? `#${href.hash}` : "");
    const [path, hash] = raw.split("#");
    const targetPath = path || pathname;

    e.preventDefault();
    if (targetPath === pathname) {
      // Si le menu mobile est ouvert, on le laisse se fermer (Lenis redémarre, overflow restauré)
      const delay = appStore.get().menuOpen || document.documentElement.classList.contains("menu-open") ? 80 : 0;
      window.setTimeout(() => scrollToTarget(lenis, hash ? `#${hash}` : 0), delay);
      return;
    }
    navigate(raw);
  };

  return <Link href={href} onClick={handle} {...props} />;
}
