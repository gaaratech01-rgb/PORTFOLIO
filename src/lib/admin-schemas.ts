import { z } from "zod";

const localized = z.object({
  fr: z.string().trim().optional().default(""),
  en: z.string().trim().optional().default(""),
  ht: z.string().trim().optional().default(""),
});
const localizedRequired = localized.refine((v) => v.fr.length > 0, { message: "Le texte français est obligatoire", path: ["fr"] });

const optionalUrl = z
  .string()
  .trim()
  .refine((v) => v === "" || /^https?:\/\/.+/.test(v), "URL invalide (https://…)")
  .optional()
  .default("");

export const projectSchema = z.object({
  title: localizedRequired,
  slug: z
    .string()
    .trim()
    .min(1, "Slug requis")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Minuscules, chiffres et tirets uniquement"),
  client: z.string().trim().optional().default(""),
  year: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number({ invalid_type_error: "Année invalide" }).int().min(2000, "Année invalide").max(2100, "Année invalide").nullable(),
  ),
  category: localized,
  excerpt: localized,
  description: localized,
  cover_url: z.string().nullable().optional(),
  site_url: optionalUrl,
  featured: z.boolean().default(false),
  status: z.enum(["draft", "published"]).default("draft"),
  technology_ids: z.array(z.string()).default([]),
  images: z.array(z.object({ url: z.string(), alt: z.string().nullable().optional() })).default([]),
});
export type ProjectFormValues = z.infer<typeof projectSchema>;

export const technologySchema = z.object({
  name: z.string().trim().min(1, "Nom requis"),
  category: z.enum(["language", "framework", "tool", "design"]),
  icon: z.string().trim().optional().default(""),
  icon_url: z.string().nullable().optional(),
  level: z.coerce.number().int().min(0).max(100),
});
export type TechnologyFormValues = z.infer<typeof technologySchema>;

export const serviceSchema = z.object({
  title: localizedRequired,
  description: localized,
  price_from: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number({ invalid_type_error: "Prix invalide" }).min(0, "Prix invalide").nullable(),
  ),
  currency: z.string().trim().min(3).max(3).default("USD"),
  icon: z.string().trim().optional().default("Globe"),
  published: z.boolean().default(true),
});
export type ServiceFormValues = z.infer<typeof serviceSchema>;

export const testimonialSchema = z.object({
  client_name: z.string().trim().min(2, "Nom requis"),
  company: z.string().trim().optional().default(""),
  photo_url: z.string().nullable().optional(),
  content: localizedRequired,
  rating: z.coerce.number().int().min(1).max(5),
  published: z.boolean().default(false),
});
export type TestimonialFormValues = z.infer<typeof testimonialSchema>;

export const settingsSchema = z.object({
  hero_title: localized,
  hero_subtitle: localized,
  about_text: localized,
  photo_url: z.string().nullable().optional(),
  email: z.string().trim().email("Email invalide"),
  whatsapp: z
    .string()
    .trim()
    .regex(/^\+?[\d\s-]{8,20}$/, "Numéro invalide (ex. 50948143753)"),
  socials: z
    .array(z.object({ platform: z.string().trim().min(1, "Réseau requis"), url: z.string().trim().url("URL invalide") }))
    .default([]),
  available: z.boolean(),
  seo_title: localized,
  seo_description: localized,
  og_image_url: z.string().nullable().optional(),
});
export type SettingsFormValues = z.infer<typeof settingsSchema>;
