import { cn } from "@/lib/utils";

/** Pictogramme : carré bleu arrondi, chevrons blancs, barre oblique bleu nuit. */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn("h-9 w-9 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <rect width="48" height="48" rx="12" fill="#2563EB" />
      <path d="M17.5 15.5 9.5 24l8 8.5" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30.5 15.5 38.5 24l-8 8.5" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27.2 12.5 20.8 35.5" fill="none" stroke="#0B1F3A" strokeWidth="3.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={markClassName} />
      <span className="font-display text-[1.35rem] font-bold leading-none tracking-tight">
        Gaara<span className="text-brand-light">Tech</span>
      </span>
    </span>
  );
}
