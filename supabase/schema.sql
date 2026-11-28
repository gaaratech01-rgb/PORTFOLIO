-- ════════════════════════════════════════════════════════════════════
--  GaaraTech — Schéma Supabase complet
--  À exécuter dans : Supabase Dashboard → SQL Editor → New query → Run
--  Le script est idempotent : il peut être relancé sans casser l'existant.
--
--  Convention : les champs traduisibles sont des JSONB { "fr": "", "en": "", "ht": "" }
-- ════════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";

-- ─── Utilitaires ─────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ─── Administrateurs ─────────────────────────────────────────────────
-- Seuls les utilisateurs présents dans cette table peuvent écrire.
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

drop policy if exists "admin_users: self read" on public.admin_users;
create policy "admin_users: self read" on public.admin_users
  for select to authenticated using (user_id = auth.uid());

-- ─── Projets ─────────────────────────────────────────────────────────
create table if not exists public.projects (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title        jsonb not null default '{}'::jsonb,
  client       text,
  year         int check (year between 2000 and 2100),
  category     jsonb not null default '{}'::jsonb,
  excerpt      jsonb not null default '{}'::jsonb,   -- description courte
  description  jsonb not null default '{}'::jsonb,   -- description longue
  cover_url    text,
  site_url     text,
  featured     boolean not null default false,
  status       text not null default 'draft' check (status in ('draft', 'published')),
  sort_order   int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists projects_status_order_idx on public.projects (status, sort_order);
drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

create table if not exists public.project_images (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  url         text not null,
  alt         text,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists project_images_project_idx on public.project_images (project_id, sort_order);

-- ─── Technologies ────────────────────────────────────────────────────
create table if not exists public.technologies (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  category    text not null default 'language' check (category in ('language', 'framework', 'tool', 'design')),
  icon        text,          -- slug Simple Icons (ex. "nextdotjs", "typescript")
  icon_url    text,          -- ou icône uploadée (prioritaire)
  level       int not null default 80 check (level between 0 and 100),
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists public.project_technologies (
  project_id    uuid not null references public.projects (id) on delete cascade,
  technology_id uuid not null references public.technologies (id) on delete cascade,
  primary key (project_id, technology_id)
);

-- ─── Services ────────────────────────────────────────────────────────
create table if not exists public.services (
  id           uuid primary key default gen_random_uuid(),
  title        jsonb not null default '{}'::jsonb,
  description  jsonb not null default '{}'::jsonb,
  price_from   numeric(10, 2),
  currency     text not null default 'USD',
  icon         text,           -- nom d'icône Lucide (ex. "Globe")
  published    boolean not null default true,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);

-- ─── Témoignages ─────────────────────────────────────────────────────
create table if not exists public.testimonials (
  id           uuid primary key default gen_random_uuid(),
  client_name  text not null,
  company      text,
  photo_url    text,
  content      jsonb not null default '{}'::jsonb,
  rating       int not null default 5 check (rating between 1 and 5),
  published    boolean not null default false,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);

-- ─── Messages (formulaire de contact) ────────────────────────────────
create table if not exists public.messages (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 2 and 120),
  phone         text not null check (char_length(phone) between 6 and 40),
  project_type  text not null check (char_length(project_type) <= 40),
  budget        text not null check (char_length(budget) <= 40),
  message       text not null check (char_length(message) between 10 and 5000),
  locale        text not null default 'fr' check (locale in ('fr', 'en', 'ht')),
  status        text not null default 'new' check (status in ('new', 'in_progress', 'done')),
  created_at    timestamptz not null default now()
);
create index if not exists messages_status_idx on public.messages (status, created_at desc);

-- ─── Paramètres du site (une seule ligne, id = 1) ────────────────────
create table if not exists public.site_settings (
  id               int primary key default 1 check (id = 1),
  hero_title       jsonb not null default '{}'::jsonb,
  hero_subtitle    jsonb not null default '{}'::jsonb,
  about_text       jsonb not null default '{}'::jsonb,
  photo_url        text,
  email            text not null default 'gaaratech01@gmail.com',
  whatsapp         text not null default '50948143753',
  socials          jsonb not null default '[]'::jsonb,   -- [{ "platform": "instagram", "url": "https://…" }]
  available        boolean not null default true,
  seo_title        jsonb not null default '{}'::jsonb,
  seo_description  jsonb not null default '{}'::jsonb,
  og_image_url     text,
  updated_at       timestamptz not null default now()
);
drop trigger if exists site_settings_updated_at on public.site_settings;
create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ─── Traductions de l'interface (surcharge des fichiers messages/*.json) ─
create table if not exists public.translations (
  key         text primary key,     -- ex. "hero.eyebrow", "process.steps.1.text"
  fr          text,
  en          text,
  ht          text,
  updated_at  timestamptz not null default now()
);
drop trigger if exists translations_updated_at on public.translations;
create trigger translations_updated_at before update on public.translations
  for each row execute function public.set_updated_at();

-- ─── Visites (compteur anonyme, sans cookie ni donnée personnelle) ────
create table if not exists public.page_views (
  id          bigint generated always as identity primary key,
  path        text not null check (char_length(path) <= 300),
  locale      text,
  created_at  timestamptz not null default now()
);
create index if not exists page_views_created_idx on public.page_views (created_at desc);

-- ════════════════════════════════════════════════════════════════════
--  ROW LEVEL SECURITY
-- ════════════════════════════════════════════════════════════════════
alter table public.projects             enable row level security;
alter table public.project_images       enable row level security;
alter table public.technologies         enable row level security;
alter table public.project_technologies enable row level security;
alter table public.services             enable row level security;
alter table public.testimonials         enable row level security;
alter table public.messages             enable row level security;
alter table public.site_settings        enable row level security;
alter table public.translations         enable row level security;
alter table public.page_views           enable row level security;

-- Projets : lecture publique des projets publiés, tout pour l'admin
drop policy if exists "projects: public read published" on public.projects;
create policy "projects: public read published" on public.projects
  for select using (status = 'published' or public.is_admin());
drop policy if exists "projects: admin write" on public.projects;
create policy "projects: admin write" on public.projects
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "project_images: public read" on public.project_images;
create policy "project_images: public read" on public.project_images
  for select using (
    public.is_admin() or exists (
      select 1 from public.projects p where p.id = project_id and p.status = 'published'
    )
  );
drop policy if exists "project_images: admin write" on public.project_images;
create policy "project_images: admin write" on public.project_images
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "project_technologies: public read" on public.project_technologies;
create policy "project_technologies: public read" on public.project_technologies
  for select using (
    public.is_admin() or exists (
      select 1 from public.projects p where p.id = project_id and p.status = 'published'
    )
  );
drop policy if exists "project_technologies: admin write" on public.project_technologies;
create policy "project_technologies: admin write" on public.project_technologies
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Technologies : lecture publique
drop policy if exists "technologies: public read" on public.technologies;
create policy "technologies: public read" on public.technologies for select using (true);
drop policy if exists "technologies: admin write" on public.technologies;
create policy "technologies: admin write" on public.technologies
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Services : lecture publique des services publiés
drop policy if exists "services: public read" on public.services;
create policy "services: public read" on public.services
  for select using (published or public.is_admin());
drop policy if exists "services: admin write" on public.services;
create policy "services: admin write" on public.services
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Témoignages : uniquement les avis publiés
drop policy if exists "testimonials: public read" on public.testimonials;
create policy "testimonials: public read" on public.testimonials
  for select using (published or public.is_admin());
drop policy if exists "testimonials: admin write" on public.testimonials;
create policy "testimonials: admin write" on public.testimonials
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Messages : insertion publique (statut forcé à "new"), lecture/gestion admin
drop policy if exists "messages: public insert" on public.messages;
create policy "messages: public insert" on public.messages
  for insert to anon, authenticated with check (status = 'new');
drop policy if exists "messages: admin read" on public.messages;
create policy "messages: admin read" on public.messages
  for select to authenticated using (public.is_admin());
drop policy if exists "messages: admin update" on public.messages;
create policy "messages: admin update" on public.messages
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "messages: admin delete" on public.messages;
create policy "messages: admin delete" on public.messages
  for delete to authenticated using (public.is_admin());

-- Paramètres & traductions : lecture publique, écriture admin
drop policy if exists "site_settings: public read" on public.site_settings;
create policy "site_settings: public read" on public.site_settings for select using (true);
drop policy if exists "site_settings: admin write" on public.site_settings;
create policy "site_settings: admin write" on public.site_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "translations: public read" on public.translations;
create policy "translations: public read" on public.translations for select using (true);
drop policy if exists "translations: admin write" on public.translations;
create policy "translations: admin write" on public.translations
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Visites : insertion publique, lecture admin
drop policy if exists "page_views: public insert" on public.page_views;
create policy "page_views: public insert" on public.page_views
  for insert to anon, authenticated with check (true);
drop policy if exists "page_views: admin read" on public.page_views;
create policy "page_views: admin read" on public.page_views
  for select to authenticated using (public.is_admin());

-- ════════════════════════════════════════════════════════════════════
--  STOCKAGE DES IMAGES (bucket public "media")
-- ════════════════════════════════════════════════════════════════════
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/svg+xml'])
on conflict (id) do update set public = true;

drop policy if exists "media: public read" on storage.objects;
create policy "media: public read" on storage.objects
  for select using (bucket_id = 'media');
drop policy if exists "media: admin insert" on storage.objects;
create policy "media: admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "media: admin update" on storage.objects;
create policy "media: admin update" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_admin());
drop policy if exists "media: admin delete" on storage.objects;
create policy "media: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_admin());

-- ════════════════════════════════════════════════════════════════════
--  DONNÉES INITIALES
-- ════════════════════════════════════════════════════════════════════
insert into public.site_settings (id, hero_title, hero_subtitle, socials, available)
values (
  1,
  '{"fr": "Je crée des sites qui font *vendre.*", "en": "I build websites that *sell.*", "ht": "Mwen kreye sit ki fè *vann.*"}',
  '{"fr": "Des sites web sur mesure, rapides et mémorables, pensés pour transformer vos visiteurs en clients.", "en": "Custom, fast and memorable websites, designed to turn your visitors into customers.", "ht": "Sit entènèt sou mezi, rapid e inoubliyab, ki fèt pou transfòme vizitè w yo an kliyan."}',
  '[]',
  true
)
on conflict (id) do nothing;

insert into public.technologies (name, category, icon, level, sort_order)
select * from (values
  ('HTML5',        'language',  'html5',        95, 1),
  ('CSS3',         'language',  'css',          92, 2),
  ('JavaScript',   'language',  'javascript',   90, 3),
  ('TypeScript',   'language',  'typescript',   85, 4),
  ('PHP',          'language',  'php',          75, 5),
  ('SQL',          'language',  'postgresql',   78, 6),
  ('React',        'framework', 'react',        90, 7),
  ('Next.js',      'framework', 'nextdotjs',    88, 8),
  ('Tailwind CSS', 'framework', 'tailwindcss',  94, 9),
  ('Node.js',      'framework', 'nodedotjs',    80, 10),
  ('WordPress',    'framework', 'wordpress',    85, 11),
  ('GSAP',         'framework', 'greensock',    82, 12),
  ('Git',          'tool',      'git',          86, 13),
  ('Supabase',     'tool',      'supabase',     84, 14),
  ('Vercel',       'tool',      'vercel',       88, 15),
  ('Figma',        'design',    'figma',        87, 16)
) as v(name, category, icon, level, sort_order)
where not exists (select 1 from public.technologies);

insert into public.services (title, description, price_from, icon, sort_order)
select title::jsonb, description::jsonb, price_from, icon, sort_order from (values
  ('{"fr": "Site vitrine", "en": "Showcase website", "ht": "Sit vitrin"}',
   '{"fr": "Un site élégant qui présente votre entreprise et inspire confiance dès la première seconde.", "en": "An elegant website that presents your business and builds trust from the very first second.", "ht": "Yon sit elegan ki prezante antrepriz ou e ki bay konfyans depi premye segonn lan."}',
   350, 'Globe', 1),
  ('{"fr": "Boutique en ligne", "en": "Online store", "ht": "Boutik an liy"}',
   '{"fr": "Vendez vos produits 24h/24 avec un catalogue, un panier et des paiements simples.", "en": "Sell your products 24/7 with a catalog, a cart and simple payments.", "ht": "Vann pwodwi w yo 24è/24 ak yon katalòg, yon panye ak peman ki fasil."}',
   800, 'ShoppingBag', 2),
  ('{"fr": "Landing page", "en": "Landing page", "ht": "Landing page"}',
   '{"fr": "Une page unique, ultra ciblée, conçue pour convertir vos campagnes publicitaires.", "en": "A single, laser-focused page designed to convert your ad campaigns.", "ht": "Yon sèl paj, byen sible, ki fèt pou konvèti kanpay piblisite w yo."}',
   200, 'Rocket', 3),
  ('{"fr": "Application web", "en": "Web application", "ht": "Aplikasyon web"}',
   '{"fr": "Tableaux de bord, réservations, espaces clients : des outils sur mesure pour votre activité.", "en": "Dashboards, bookings, client portals: custom tools for your business.", "ht": "Tablo bò, rezèvasyon, espas kliyan : zouti sou mezi pou biznis ou."}',
   1500, 'LayoutDashboard', 4),
  ('{"fr": "Refonte & SEO", "en": "Redesign & SEO", "ht": "Refè sit & SEO"}',
   '{"fr": "Modernisez votre site existant et gagnez en visibilité sur Google.", "en": "Modernize your existing website and gain visibility on Google.", "ht": "Modènize sit ou genyen an epi vin pi vizib sou Google."}',
   300, 'Sparkles', 5),
  ('{"fr": "Maintenance", "en": "Maintenance", "ht": "Antretyen"}',
   '{"fr": "Mises à jour, sauvegardes et sécurité : votre site reste rapide et protégé.", "en": "Updates, backups and security: your website stays fast and protected.", "ht": "Mizajou, sovgad ak sekirite : sit ou a rete rapid e pwoteje."}',
   50, 'ShieldCheck', 6)
) as v(title, description, price_from, icon, sort_order)
where not exists (select 1 from public.services);

-- ════════════════════════════════════════════════════════════════════
--  DÉSIGNER L'ADMINISTRATEUR
--  1. Supabase → Authentication → Users → "Add user" (email + mot de passe)
--  2. Puis exécutez (en remplaçant l'email) :
--
--  insert into public.admin_users (user_id)
--  select id from auth.users where email = 'gaaratech01@gmail.com'
--  on conflict do nothing;
-- ════════════════════════════════════════════════════════════════════
