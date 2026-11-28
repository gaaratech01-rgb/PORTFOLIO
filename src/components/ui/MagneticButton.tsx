"use client";

import { useRef, type ReactNode, type MouseEvent, type PointerEvent } from "react";
import { useMagnetic } from "@/hooks/useMagnetic";
import { cn } from "@/lib/utils";

type Variant = "primary" | "outline" | "ghost" | "whatsapp";

interface Props {
  children: ReactNode;
  href?: string;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  variant?: Variant;
  className?: string;
  external?: boolean;
  type?: "button" | "submit";
  disabled?: boolean;
  icon?: ReactNode;
  ariaLabel?: string;
  size?: "md" | "lg";
}

const variants: Record<Variant, string> = {
  primary: "bg-brand text-white [--fill:theme(colors.paper)] hover:text-night",
  outline: "border border-theme-fg/25 text-theme-fg [--fill:theme(colors.brand.DEFAULT)] hover:text-white hover:border-brand",
  ghost: "bg-theme-fg/5 text-theme-fg [--fill:theme(colors.brand.DEFAULT)] hover:text-white",
  whatsapp: "border border-theme-fg/25 text-theme-fg [--fill:#25D366] hover:text-night-950 hover:border-[#25D366]",
};

/**
 * Bouton magnétique : il se laisse attirer par le curseur, et un disque de couleur
 * s'étend depuis le point d'entrée de la souris.
 */
export function MagneticButton({
  children,
  href,
  onClick,
  variant = "primary",
  className,
  external,
  type = "button",
  disabled,
  icon,
  ariaLabel,
  size = "lg",
}: Props) {
  const ref = useRef<HTMLElement>(null);
  useMagnetic(ref);

  const setOrigin = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--fx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--fy", `${e.clientY - r.top}px`);
  };

  const classes = cn(
    "group/btn relative isolate inline-flex select-none items-center justify-center gap-3 overflow-hidden rounded-full font-display font-medium transition-[color,border-color] duration-500 ease-expo",
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-light",
    "disabled:pointer-events-none disabled:opacity-60",
    size === "lg" ? "h-14 px-7 text-[15px] md:h-16 md:px-9 md:text-base" : "h-11 px-5 text-sm",
    variants[variant],
    className,
  );

  const inner = (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute -z-10 aspect-square w-[250%] -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full bg-[var(--fill)] transition-transform duration-700 ease-expo group-hover/btn:scale-100"
        style={{ left: "var(--fx, 50%)", top: "var(--fy, 50%)" }}
      />
      <span data-magnetic-inner className="relative inline-flex items-center gap-3">
        {children}
        {icon && (
          <span className="relative inline-flex h-5 w-5 overflow-hidden">
            <span className="absolute inset-0 transition-transform duration-500 ease-expo group-hover/btn:translate-x-full group-hover/btn:-translate-y-full">
              {icon}
            </span>
            <span className="absolute inset-0 -translate-x-full translate-y-full transition-transform duration-500 ease-expo group-hover/btn:translate-x-0 group-hover/btn:translate-y-0">
              {icon}
            </span>
          </span>
        )}
      </span>
    </>
  );

  if (href) {
    return (
      <a
        ref={ref as React.RefObject<HTMLAnchorElement>}
        href={href}
        onClick={onClick}
        onPointerEnter={setOrigin}
        onPointerLeave={setOrigin}
        className={classes}
        aria-label={ariaLabel}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {inner}
      </a>
    );
  }
  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement>}
      type={type}
      onClick={onClick}
      onPointerEnter={setOrigin}
      onPointerLeave={setOrigin}
      disabled={disabled}
      className={classes}
      aria-label={ariaLabel}
    >
      {inner}
    </button>
  );
}
