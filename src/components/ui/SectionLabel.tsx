import { cn } from "@/lib/utils";

export function SectionLabel({
  index,
  children,
  className,
  as: Tag = "p",
  id,
}: {
  index: string;
  children: React.ReactNode;
  className?: string;
  as?: "p" | "h2";
  id?: string;
}) {
  return (
    <Tag
      id={id}
      className={cn("flex items-center gap-3 font-display text-xs font-medium uppercase tracking-[0.25em] text-theme-muted", className)}
    >
      <span className="text-brand-light">({index})</span>
      <span className="h-px w-8 bg-current opacity-40" />
      <span>{children}</span>
    </Tag>
  );
}
