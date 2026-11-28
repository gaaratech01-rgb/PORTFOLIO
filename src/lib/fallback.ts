/**
 * Contenu de démonstration utilisé UNIQUEMENT quand Supabase n'est pas configuré
 * (développement local sans .env). Dès que la base est branchée, tout vient de l'admin.
 * Les témoignages n'ont volontairement aucun contenu de repli : seuls de vrais avis s'affichent.
 */
import type { ProjectRow, ServiceRow, SiteSettingsRow, TechnologyRow } from "./types";
import { DEFAULT_EMAIL, DEFAULT_WHATSAPP } from "./utils";

export const fallbackSettings: SiteSettingsRow = {
  id: 1,
  hero_title: {},
  hero_subtitle: {},
  about_text: {},
  photo_url: null,
  email: DEFAULT_EMAIL,
  whatsapp: DEFAULT_WHATSAPP,
  socials: [],
  available: true,
  seo_title: {},
  seo_description: {},
  og_image_url: null,
};

const tech = (name: string, category: TechnologyRow["category"], icon: string, level: number, sort_order: number): TechnologyRow => ({
  id: `t-${icon}`,
  name,
  category,
  icon,
  icon_url: null,
  level,
  sort_order,
});

export const fallbackTechnologies: TechnologyRow[] = [
  tech("HTML5", "language", "html5", 95, 1),
  tech("CSS3", "language", "css", 92, 2),
  tech("JavaScript", "language", "javascript", 90, 3),
  tech("TypeScript", "language", "typescript", 85, 4),
  tech("PHP", "language", "php", 75, 5),
  tech("SQL", "language", "postgresql", 78, 6),
  tech("React", "framework", "react", 90, 7),
  tech("Next.js", "framework", "nextdotjs", 88, 8),
  tech("Tailwind CSS", "framework", "tailwindcss", 94, 9),
  tech("Node.js", "framework", "nodedotjs", 80, 10),
  tech("WordPress", "framework", "wordpress", 85, 11),
  tech("GSAP", "framework", "greensock", 82, 12),
  tech("Git", "tool", "git", 86, 13),
  tech("Supabase", "tool", "supabase", 84, 14),
  tech("Vercel", "tool", "vercel", 88, 15),
  tech("Figma", "design", "figma", 87, 16),
];

const service = (
  i: number,
  icon: string,
  price: number,
  title: ServiceRow["title"],
  description: ServiceRow["description"],
): ServiceRow => ({
  id: `s-${i}`,
  title,
  description,
  price_from: price,
  currency: "USD",
  icon,
  published: true,
  sort_order: i,
});

export const fallbackServices: ServiceRow[] = [
  service(
    1,
    "Globe",
    350,
    { fr: "Site vitrine", en: "Showcase website", ht: "Sit vitrin" },
    {
      fr: "Un site élégant qui présente votre entreprise et inspire confiance dès la première seconde.",
      en: "An elegant website that presents your business and builds trust from the very first second.",
      ht: "Yon sit elegan ki prezante antrepriz ou e ki bay konfyans depi premye segonn lan.",
    },
  ),
  service(
    2,
    "ShoppingBag",
    800,
    { fr: "Boutique en ligne", en: "Online store", ht: "Boutik an liy" },
    {
      fr: "Vendez vos produits 24h/24 avec un catalogue, un panier et des paiements simples.",
      en: "Sell your products 24/7 with a catalog, a cart and simple payments.",
      ht: "Vann pwodwi w yo 24è/24 ak yon katalòg, yon panye ak peman ki fasil.",
    },
  ),
  service(
    3,
    "Rocket",
    200,
    { fr: "Landing page", en: "Landing page", ht: "Landing page" },
    {
      fr: "Une page unique, ultra ciblée, conçue pour convertir vos campagnes publicitaires.",
      en: "A single, laser-focused page designed to convert your ad campaigns.",
      ht: "Yon sèl paj, byen sible, ki fèt pou konvèti kanpay piblisite w yo.",
    },
  ),
  service(
    4,
    "LayoutDashboard",
    1500,
    { fr: "Application web", en: "Web application", ht: "Aplikasyon web" },
    {
      fr: "Tableaux de bord, réservations, espaces clients : des outils sur mesure pour votre activité.",
      en: "Dashboards, bookings, client portals: custom tools for your business.",
      ht: "Tablo bò, rezèvasyon, espas kliyan : zouti sou mezi pou biznis ou.",
    },
  ),
  service(
    5,
    "Sparkles",
    300,
    { fr: "Refonte & SEO", en: "Redesign & SEO", ht: "Refè sit & SEO" },
    {
      fr: "Modernisez votre site existant et gagnez en visibilité sur Google.",
      en: "Modernize your existing website and gain visibility on Google.",
      ht: "Modènize sit ou genyen an epi vin pi vizib sou Google.",
    },
  ),
  service(
    6,
    "ShieldCheck",
    50,
    { fr: "Maintenance", en: "Maintenance", ht: "Antretyen" },
    {
      fr: "Mises à jour, sauvegardes et sécurité : votre site reste rapide et protégé.",
      en: "Updates, backups and security: your website stays fast and protected.",
      ht: "Mizajou, sovgad ak sekirite : sit ou a rete rapid e pwoteje.",
    },
  ),
];

type DemoProject = ProjectRow & { images: string[]; techIcons: string[] };

const demo = (
  i: number,
  slug: string,
  title: string,
  client: string,
  year: number,
  category: ProjectRow["category"],
  excerpt: ProjectRow["excerpt"],
  description: ProjectRow["description"],
  techIcons: string[],
): DemoProject => ({
  id: `p-${i}`,
  slug,
  title: { fr: title, en: title, ht: title },
  client,
  year,
  category,
  excerpt,
  description,
  cover_url: `/demo/${slug}-cover.webp`,
  site_url: null,
  featured: i === 1,
  status: "published",
  sort_order: i,
  created_at: "2026-01-01",
  updated_at: "2026-01-01",
  images: [1, 2, 3].map((n) => `/demo/${slug}-${n}.webp`),
  techIcons,
});

export const fallbackProjects: DemoProject[] = [
  demo(
    1,
    "kafe-lakay",
    "Kafe Lakay",
    "Kafe Lakay (démo)",
    2026,
    { fr: "Boutique en ligne", en: "Online store", ht: "Boutik an liy" },
    {
      fr: "Une boutique de café haïtien premium, du grain à la tasse.",
      en: "A premium Haitian coffee store, from bean to cup.",
      ht: "Yon boutik kafe ayisyen premium, depi grenn rive nan tas.",
    },
    {
      fr: "Projet de démonstration. Kafe Lakay illustre une boutique en ligne complète : catalogue filtrable, fiches produits immersives, panier persistant et commande via WhatsApp. L'objectif : raconter l'origine du café haïtien tout en rendant l'achat aussi simple qu'un message.",
      en: "Demo project. Kafe Lakay showcases a complete online store: filterable catalog, immersive product pages, persistent cart and WhatsApp checkout. The goal: tell the story of Haitian coffee while making buying as simple as sending a message.",
      ht: "Pwojè demonstrasyon. Kafe Lakay montre yon boutik an liy konplè : katalòg ak filt, paj pwodwi, panye ak kòmand sou WhatsApp.",
    },
    ["nextdotjs", "tailwindcss", "supabase", "typescript"],
  ),
  demo(
    2,
    "atlas-immobilier",
    "Atlas Immobilier",
    "Atlas Immobilier (démo)",
    2025,
    { fr: "Site vitrine", en: "Showcase website", ht: "Sit vitrin" },
    {
      fr: "Une agence immobilière qui présente ses biens comme dans un magazine.",
      en: "A real estate agency presenting its listings like a magazine.",
      ht: "Yon ajans imobilye ki prezante kay li yo tankou nan yon magazin.",
    },
    {
      fr: "Projet de démonstration. Un site vitrine éditorial avec recherche de biens, visites en galerie plein écran et prise de rendez-vous. La typographie généreuse et les photos en grand format valorisent chaque propriété.",
      en: "Demo project. An editorial showcase site with property search, full-screen gallery tours and appointment booking. Generous typography and large photography elevate every property.",
      ht: "Pwojè demonstrasyon. Yon sit vitrin ak rechèch kay, galri plen ekran ak randevou.",
    },
    ["react", "greensock", "tailwindcss", "vercel"],
  ),
  demo(
    3,
    "lumen-beaute",
    "Lumen Beauté",
    "Lumen Beauté (démo)",
    2025,
    { fr: "Landing page", en: "Landing page", ht: "Landing page" },
    {
      fr: "Une landing page de lancement pour une marque de soins naturels.",
      en: "A launch landing page for a natural skincare brand.",
      ht: "Yon landing page lansman pou yon mak swen natirèl.",
    },
    {
      fr: "Projet de démonstration. Une page de lancement pensée pour la conversion : storytelling produit, preuves sociales, offre limitée et formulaire de précommande optimisé pour mobile.",
      en: "Demo project. A conversion-focused launch page: product storytelling, social proof, limited offer and a mobile-optimized pre-order form.",
      ht: "Pwojè demonstrasyon. Yon paj lansman ki fèt pou konvèsyon, ak yon fòmilè prekòmand pou telefòn.",
    },
    ["html5", "css", "javascript", "figma"],
  ),
  demo(
    4,
    "nova-academy",
    "Nova Academy",
    "Nova Academy (démo)",
    2024,
    { fr: "Application web", en: "Web application", ht: "Aplikasyon web" },
    {
      fr: "Une plateforme d'inscription et de suivi pour une école de formation.",
      en: "An enrollment and tracking platform for a training school.",
      ht: "Yon platfòm enskripsyon ak swivi pou yon lekòl fòmasyon.",
    },
    {
      fr: "Projet de démonstration. Une application web avec inscriptions en ligne, espace étudiant, suivi des paiements et tableau de bord administrateur.",
      en: "Demo project. A web app with online enrollment, student portal, payment tracking and an admin dashboard.",
      ht: "Pwojè demonstrasyon. Yon aplikasyon web ak enskripsyon an liy, espas etidyan ak tablo bò.",
    },
    ["nextdotjs", "nodedotjs", "postgresql", "supabase"],
  ),
];
