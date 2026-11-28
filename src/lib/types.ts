import type { Locale } from "@/i18n/routing";

export type Localized = Partial<Record<Locale, string>>;

export type TechCategory = "language" | "framework" | "tool" | "design";
export const techCategories: TechCategory[] = ["language", "framework", "tool", "design"];

export type MessageStatus = "new" | "in_progress" | "done";
export type ProjectStatus = "draft" | "published";

/* ── Lignes de la base ─────────────────────────────────────────── */
export interface ProjectRow {
  id: string;
  slug: string;
  title: Localized;
  client: string | null;
  year: number | null;
  category: Localized;
  excerpt: Localized;
  description: Localized;
  cover_url: string | null;
  site_url: string | null;
  featured: boolean;
  status: ProjectStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectImageRow {
  id: string;
  project_id: string;
  url: string;
  alt: string | null;
  sort_order: number;
}

export interface TechnologyRow {
  id: string;
  name: string;
  category: TechCategory;
  icon: string | null;
  icon_url: string | null;
  level: number;
  sort_order: number;
}

export interface ServiceRow {
  id: string;
  title: Localized;
  description: Localized;
  price_from: number | null;
  currency: string;
  icon: string | null;
  published: boolean;
  sort_order: number;
}

export interface TestimonialRow {
  id: string;
  client_name: string;
  company: string | null;
  photo_url: string | null;
  content: Localized;
  rating: number;
  published: boolean;
  sort_order: number;
  created_at: string;
}

export interface MessageRow {
  id: string;
  name: string;
  phone: string;
  project_type: string;
  budget: string;
  message: string;
  locale: Locale;
  status: MessageStatus;
  created_at: string;
}

export interface SocialLink {
  platform: string;
  url: string;
}

export interface SiteSettingsRow {
  id: number;
  hero_title: Localized;
  hero_subtitle: Localized;
  about_text: Localized;
  photo_url: string | null;
  email: string;
  whatsapp: string;
  socials: SocialLink[];
  available: boolean;
  seo_title: Localized;
  seo_description: Localized;
  og_image_url: string | null;
  updated_at?: string;
}

export interface TranslationRow {
  key: string;
  fr: string | null;
  en: string | null;
  ht: string | null;
}

/* ── Modèles résolus dans une langue (site public) ─────────────── */
export interface TechnologyView {
  id: string;
  name: string;
  category: TechCategory;
  icon: string | null;
  iconUrl: string | null;
  level: number;
}

export interface ProjectView {
  id: string;
  slug: string;
  title: string;
  client: string | null;
  year: number | null;
  category: string;
  excerpt: string;
  description: string;
  cover: string | null;
  siteUrl: string | null;
  featured: boolean;
  images: { url: string; alt: string }[];
  technologies: TechnologyView[];
}

export interface ServiceView {
  id: string;
  title: string;
  description: string;
  priceFrom: number | null;
  currency: string;
  icon: string | null;
}

export interface TestimonialView {
  id: string;
  name: string;
  company: string | null;
  photo: string | null;
  content: string;
  rating: number;
}

export interface SettingsView {
  heroTitle: string | null;
  heroSubtitle: string | null;
  aboutText: string | null;
  photo: string | null;
  email: string;
  whatsapp: string;
  socials: SocialLink[];
  available: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  ogImage: string | null;
}
