import { cn } from "@/lib/utils";

/** Texte qui « roule » verticalement au survol (utilisé dans les liens de navigation). */
export function RollText({ children, className }: { children: string; className?: string }) {
  return (
    <span className={cn("relative inline-flex overflow-hidden", className)}>
      <span className="inline-block transition-transform duration-500 ease-expo group-hover:-translate-y-full">{children}</span>
      <span
        aria-hidden
        className="absolute inset-0 inline-block translate-y-full text-brand-light transition-transform duration-500 ease-expo group-hover:translate-y-0"
      >
        {children}
      </span>
    </span>
  );
}
