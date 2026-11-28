import "server-only";
import { cache } from "react";
import type { Locale } from "@/i18n/routing";
import { getPublicClient } from "./supabase/public";
import { fallbackProjects, fallbackServices, fallbackSettings, fallbackTechnologies } from "./fallback";
import type {
  ProjectRow,
  ProjectView,
  ServiceRow,
  ServiceView,
  SettingsView,
  SiteSettingsRow,
  TechnologyRow,
  TechnologyView,
  TestimonialRow,
  TestimonialView,
} from "./types";
import { tr } from "./utils";

const toTech = (t: TechnologyRow): TechnologyView => ({
  id: t.id,
  name: t.name,
  category: t.category,
  icon: t.icon,
  iconUrl: t.icon_url,
  level: t.level,
});

function logError(scope: string, error: unknown) {
  console.error(`[data:${scope}]`, error);
}

/* ── Paramètres ─────────────────────────────────────────────────── */
export const getSettingsRow = cache(async (): Promise<SiteSettingsRow> => {
  const supabase = getPublicClient();
  if (!supabase) return fallbackSettings;
  const { data, error } = await supabase.from("site_settings").select("*").eq("id", 1).maybeSingle();
  if (error) logError("settings", error);
  return { ...fallbackSettings, ...(data ?? {}) } as SiteSettingsRow;
});

export async function getSettings(locale: Locale): Promise<SettingsView> {
  const s = await getSettingsRow();
  return {
    heroTitle: tr(s.hero_title, locale) || null,
    heroSubtitle: tr(s.hero_subtitle, locale) || null,
    aboutText: tr(s.about_text, locale) || null,
    photo: s.photo_url,
    email: s.email || fallbackSettings.email,
    whatsapp: s.whatsapp || fallbackSettings.whatsapp,
    socials: Array.isArray(s.socials) ? s.socials.filter((x) => x?.url) : [],
    available: s.available,
    seoTitle: tr(s.seo_title, locale) || null,
    seoDescription: tr(s.seo_description, locale) || null,
    ogImage: s.og_image_url,
  };
}

/* ── Traductions surchargées depuis l'admin ─────────────────────── */
export const getTranslationOverrides = cache(async (locale: Locale): Promise<Record<string, string>> => {
  const supabase = getPublicClient();
  if (!supabase) return {};
  const { data, error } = await supabase.from("translations").select(`key, ${locale}`);
  if (error) {
    logError("translations", error);
    return {};
  }
  const out: Record<string, string> = {};
  for (const row of (data ?? []) as unknown as Record<string, string | null>[]) {
    const value = row[locale];
    if (row.key && value?.trim()) out[row.key] = value;
  }
  return out;
});

/* ── Technologies ───────────────────────────────────────────────── */
export const getTechnologies = cache(async (): Promise<TechnologyView[]> => {
  const supabase = getPublicClient();
  if (!supabase) return fallbackTechnologies.map(toTech);
  const { data, error } = await supabase.from("technologies").select("*").order("sort_order");
  if (error) logError("technologies", error);
  return ((data ?? []) as TechnologyRow[]).map(toTech);
});

/* ── Services ───────────────────────────────────────────────────── */
export const getServices = cache(async (locale: Locale): Promise<ServiceView[]> => {
  const supabase = getPublicClient();
  let rows: ServiceRow[] = fallbackServices;
  if (supabase) {
    const { data, error } = await supabase.from("services").select("*").eq("published", true).order("sort_order");
    if (error) logError("services", error);
    rows = (data ?? []) as ServiceRow[];
  }
  return rows.map((s) => ({
    id: s.id,
    title: tr(s.title, locale),
    description: tr(s.description, locale),
    priceFrom: s.price_from === null ? null : Number(s.price_from),
    currency: s.currency || "USD",
    icon: s.icon,
  }));
});

/* ── Témoignages (aucun repli : uniquement de vrais avis) ───────── */
export const getTestimonials = cache(async (locale: Locale): Promise<TestimonialView[]> => {
  const supabase = getPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("testimonials")
    .select("*")
    .eq("published", true)
    .order("sort_order")
    .order("created_at", { ascending: false });
  if (error) logError("testimonials", error);
  return ((data ?? []) as TestimonialRow[])
    .map((t) => ({
      id: t.id,
      name: t.client_name,
      company: t.company,
      photo: t.photo_url,
      content: tr(t.content, locale),
      rating: t.rating,
    }))
    .filter((t) => t.content);
});

/* ── Projets ────────────────────────────────────────────────────── */
type ProjectQueryRow = ProjectRow & {
  project_images: { url: string; alt: string | null; sort_order: number }[] | null;
  project_technologies: { technologies: TechnologyRow | null }[] | null;
};

function projectToView(row: ProjectQueryRow, locale: Locale): ProjectView {
  const title = tr(row.title, locale);
  return {
    id: row.id,
    slug: row.slug,
    title,
    client: row.client,
    year: row.year,
    category: tr(row.category, locale),
    excerpt: tr(row.excerpt, locale),
    description: tr(row.description, locale),
    cover: row.cover_url,
    siteUrl: row.site_url,
    featured: row.featured,
    images: [...(row.project_images ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((img, i) => ({ url: img.url, alt: img.alt || `${title} — ${i + 1}` })),
    technologies: (row.project_technologies ?? [])
      .map((pt) => pt.technologies)
      .filter((t): t is TechnologyRow => Boolean(t))
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(toTech),
  };
}

function fallbackProjectViews(locale: Locale): ProjectView[] {
  return fallbackProjects.map((p) =>
    projectToView(
      {
        ...p,
        project_images: p.images.map((url, i) => ({ url, alt: null, sort_order: i })),
        project_technologies: p.techIcons.map((icon) => ({
          technologies: fallbackTechnologies.find((t) => t.icon === icon) ?? null,
        })),
      },
      locale,
    ),
  );
}

const PROJECT_SELECT = "*, project_images(url, alt, sort_order), project_technologies(technologies(*))";

export const getProjects = cache(async (locale: Locale): Promise<ProjectView[]> => {
  const supabase = getPublicClient();
  if (!supabase) return fallbackProjectViews(locale);
  const { data, error } = await supabase
    .from("projects")
    .select(PROJECT_SELECT)
    .eq("status", "published")
    .order("sort_order")
    .order("created_at", { ascending: false });
  if (error) logError("projects", error);
  return ((data ?? []) as ProjectQueryRow[]).map((row) => projectToView(row, locale));
});

export async function getProjectBySlug(locale: Locale, slug: string) {
  const projects = await getProjects(locale);
  const index = projects.findIndex((p) => p.slug === slug);
  if (index === -1) return null;
  const next = projects.length > 1 ? projects[(index + 1) % projects.length] : null;
  return { project: projects[index], next, index, total: projects.length };
}

export const getProjectSlugs = cache(async (): Promise<{ slug: string; updatedAt: string }[]> => {
  const supabase = getPublicClient();
  if (!supabase) return fallbackProjects.map((p) => ({ slug: p.slug, updatedAt: p.updated_at }));
  const { data, error } = await supabase.from("projects").select("slug, updated_at").eq("status", "published");
  if (error) logError("slugs", error);
  return (data ?? []).map((p) => ({ slug: p.slug as string, updatedAt: p.updated_at as string }));
});
