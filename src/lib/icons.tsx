import "server-only";
import * as simpleIcons from "simple-icons";
import { icons as lucideIcons, type LucideProps } from "lucide-react";

type SimpleIcon = { title: string; slug: string; hex: string; path: string };

let bySlug: Map<string, SimpleIcon> | null = null;

/** Résout un slug Simple Icons côté serveur : seul le tracé SVG utile est envoyé au client. */
export function getSimpleIcon(slug: string | null | undefined): SimpleIcon | null {
  if (!slug) return null;
  if (!bySlug) {
    bySlug = new Map();
    for (const value of Object.values(simpleIcons) as unknown[]) {
      const icon = value as Partial<SimpleIcon>;
      if (icon && typeof icon === "object" && icon.slug && icon.path) bySlug.set(icon.slug, icon as SimpleIcon);
    }
  }
  return bySlug.get(slug.toLowerCase().trim()) ?? null;
}

/** Icône Lucide par nom (« Globe », « ShoppingBag »…), rendue côté serveur. */
export function LucideIcon({ name, ...props }: { name: string | null | undefined } & LucideProps) {
  const Icon = (name && lucideIcons[name as keyof typeof lucideIcons]) || lucideIcons.Sparkles;
  return <Icon aria-hidden {...props} />;
}
