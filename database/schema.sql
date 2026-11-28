-- ════════════════════════════════════════════════════════════════════
--  GaaraTech — Schéma MariaDB (10.6+) / MySQL 8+
--  mariadb -u root -p devgaara < database/schema.sql
--  Idempotent : peut être relancé sans perte ni doublon.
--
--  Convention : les champs traduisibles sont du JSON { "fr": "", "en": "", "ht": "" }
--  La sécurité (ex-RLS) est appliquée par l'application : toutes les écritures
--  passent par des server actions qui vérifient la session admin, et l'utilisateur
--  SQL de l'application n'a que les droits SELECT/INSERT/UPDATE/DELETE.
-- ════════════════════════════════════════════════════════════════════

SET NAMES utf8mb4;

-- ─── Administrateurs (mot de passe haché en bcrypt) ──────────────────
CREATE TABLE IF NOT EXISTS admin_users (
  id            CHAR(36)     NOT NULL PRIMARY KEY,
  email         VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at DATETIME     NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Projets ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (
  id           CHAR(36)     NOT NULL PRIMARY KEY,
  slug         VARCHAR(120) NOT NULL UNIQUE,
  title        JSON         NOT NULL,
  client       VARCHAR(190) NULL,
  year         SMALLINT     NULL,
  category     JSON         NOT NULL,
  excerpt      JSON         NOT NULL,
  description  JSON         NOT NULL,
  cover_url    VARCHAR(500) NULL,
  site_url     VARCHAR(500) NULL,
  featured     TINYINT(1)   NOT NULL DEFAULT 0,
  status       ENUM('draft','published') NOT NULL DEFAULT 'draft',
  sort_order   INT          NOT NULL DEFAULT 0,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY projects_status_order_idx (status, sort_order),
  CONSTRAINT projects_slug_check CHECK (slug REGEXP '^[a-z0-9]+(-[a-z0-9]+)*$'),
  CONSTRAINT projects_year_check CHECK (year IS NULL OR year BETWEEN 2000 AND 2100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_images (
  id          CHAR(36)     NOT NULL PRIMARY KEY,
  project_id  CHAR(36)     NOT NULL,
  url         VARCHAR(500) NOT NULL,
  alt         VARCHAR(300) NULL,
  sort_order  INT          NOT NULL DEFAULT 0,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY project_images_project_idx (project_id, sort_order),
  CONSTRAINT project_images_project_fk FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Technologies ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS technologies (
  id          CHAR(36)     NOT NULL PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  category    ENUM('language','framework','tool','design') NOT NULL DEFAULT 'language',
  icon        VARCHAR(120) NULL,   -- slug Simple Icons (ex. "nextdotjs")
  icon_url    VARCHAR(500) NULL,   -- ou icône envoyée (prioritaire)
  level       TINYINT UNSIGNED NOT NULL DEFAULT 80,
  sort_order  INT          NOT NULL DEFAULT 0,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT technologies_level_check CHECK (level BETWEEN 0 AND 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_technologies (
  project_id    CHAR(36) NOT NULL,
  technology_id CHAR(36) NOT NULL,
  PRIMARY KEY (project_id, technology_id),
  CONSTRAINT pt_project_fk FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT pt_technology_fk FOREIGN KEY (technology_id) REFERENCES technologies (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Services ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS services (
  id           CHAR(36)      NOT NULL PRIMARY KEY,
  title        JSON          NOT NULL,
  description  JSON          NOT NULL,
  price_from   DECIMAL(10,2) NULL,
  currency     CHAR(3)       NOT NULL DEFAULT 'USD',
  icon         VARCHAR(60)   NULL,   -- nom d'icône Lucide (ex. "Globe")
  published    TINYINT(1)    NOT NULL DEFAULT 1,
  sort_order   INT           NOT NULL DEFAULT 0,
  created_at   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Témoignages ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS testimonials (
  id           CHAR(36)     NOT NULL PRIMARY KEY,
  client_name  VARCHAR(190) NOT NULL,
  company      VARCHAR(190) NULL,
  photo_url    VARCHAR(500) NULL,
  content      JSON         NOT NULL,
  rating       TINYINT      NOT NULL DEFAULT 5,
  published    TINYINT(1)   NOT NULL DEFAULT 0,
  sort_order   INT          NOT NULL DEFAULT 0,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT testimonials_rating_check CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Messages (formulaire de contact) ────────────────────────────────
CREATE TABLE IF NOT EXISTS messages (
  id            CHAR(36)     NOT NULL PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  phone         VARCHAR(40)  NOT NULL,
  project_type  VARCHAR(40)  NOT NULL,
  budget        VARCHAR(40)  NOT NULL,
  message       TEXT         NOT NULL,
  locale        ENUM('fr','en','ht') NOT NULL DEFAULT 'fr',
  status        ENUM('new','in_progress','done') NOT NULL DEFAULT 'new',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY messages_status_idx (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Paramètres du site (une seule ligne, id = 1) ────────────────────
CREATE TABLE IF NOT EXISTS site_settings (
  id               TINYINT      NOT NULL PRIMARY KEY DEFAULT 1,
  hero_title       JSON         NOT NULL,
  hero_subtitle    JSON         NOT NULL,
  about_text       JSON         NOT NULL,
  photo_url        VARCHAR(500) NULL,
  email            VARCHAR(190) NOT NULL DEFAULT 'gaaratech01@gmail.com',
  whatsapp         VARCHAR(20)  NOT NULL DEFAULT '50948143753',
  socials          JSON         NOT NULL,
  available        TINYINT(1)   NOT NULL DEFAULT 1,
  seo_title        JSON         NOT NULL,
  seo_description  JSON         NOT NULL,
  og_image_url     VARCHAR(500) NULL,
  updated_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT site_settings_singleton CHECK (id = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Traductions de l'interface (surcharge des fichiers messages/*.json) ─
CREATE TABLE IF NOT EXISTS translations (
  `key`       VARCHAR(190) NOT NULL PRIMARY KEY,   -- ex. "hero.eyebrow"
  fr          TEXT NULL,
  en          TEXT NULL,
  ht          TEXT NULL,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Visites (compteur anonyme) ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS page_views (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  path        VARCHAR(300) NOT NULL,
  locale      VARCHAR(5)   NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY page_views_created_idx (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ════════════════════════════════════════════════════════════════════
--  DONNÉES INITIALES (insérées uniquement si les tables sont vides)
-- ════════════════════════════════════════════════════════════════════
INSERT IGNORE INTO site_settings (id, hero_title, hero_subtitle, about_text, socials, seo_title, seo_description)
VALUES (
  1,
  '{"fr": "Je crée des sites qui font *vendre.*", "en": "I build websites that *sell.*", "ht": "Mwen kreye sit ki fè *vann.*"}',
  '{"fr": "Des sites web sur mesure, rapides et mémorables, pensés pour transformer vos visiteurs en clients.", "en": "Custom, fast and memorable websites, designed to turn your visitors into customers.", "ht": "Sit entènèt sou mezi, rapid e inoubliyab, ki fèt pou transfòme vizitè w yo an kliyan."}',
  '{}', '[]', '{}', '{}'
);

INSERT INTO technologies (id, name, category, icon, level, sort_order)
SELECT UUID(), v.name, v.category, v.icon, v.level, v.sort_order FROM (
  SELECT 'HTML5' AS name, 'language' AS category, 'html5' AS icon, 95 AS level, 1 AS sort_order
  UNION ALL SELECT 'CSS3', 'language', 'css', 92, 2
  UNION ALL SELECT 'JavaScript', 'language', 'javascript', 90, 3
  UNION ALL SELECT 'TypeScript', 'language', 'typescript', 85, 4
  UNION ALL SELECT 'PHP', 'language', 'php', 75, 5
  UNION ALL SELECT 'SQL', 'language', 'mariadb', 78, 6
  UNION ALL SELECT 'React', 'framework', 'react', 90, 7
  UNION ALL SELECT 'Next.js', 'framework', 'nextdotjs', 88, 8
  UNION ALL SELECT 'Tailwind CSS', 'framework', 'tailwindcss', 94, 9
  UNION ALL SELECT 'Node.js', 'framework', 'nodedotjs', 80, 10
  UNION ALL SELECT 'WordPress', 'framework', 'wordpress', 85, 11
  UNION ALL SELECT 'GSAP', 'framework', 'greensock', 82, 12
  UNION ALL SELECT 'Git', 'tool', 'git', 86, 13
  UNION ALL SELECT 'Nginx', 'tool', 'nginx', 80, 14
  UNION ALL SELECT 'Linux', 'tool', 'linux', 82, 15
  UNION ALL SELECT 'Figma', 'design', 'figma', 87, 16
) AS v
WHERE NOT EXISTS (SELECT 1 FROM technologies);

INSERT INTO services (id, title, description, price_from, icon, sort_order)
SELECT UUID(), v.title, v.description, v.price_from, v.icon, v.sort_order FROM (
  SELECT '{"fr": "Site vitrine", "en": "Showcase website", "ht": "Sit vitrin"}' AS title,
         '{"fr": "Un site élégant qui présente votre entreprise et inspire confiance dès la première seconde.", "en": "An elegant website that presents your business and builds trust from the very first second.", "ht": "Yon sit elegan ki prezante antrepriz ou e ki bay konfyans depi premye segonn lan."}' AS description,
         350 AS price_from, 'Globe' AS icon, 1 AS sort_order
  UNION ALL SELECT '{"fr": "Boutique en ligne", "en": "Online store", "ht": "Boutik an liy"}',
         '{"fr": "Vendez vos produits 24h/24 avec un catalogue, un panier et des paiements simples.", "en": "Sell your products 24/7 with a catalog, a cart and simple payments.", "ht": "Vann pwodwi w yo 24è/24 ak yon katalòg, yon panye ak peman ki fasil."}',
         800, 'ShoppingBag', 2
  UNION ALL SELECT '{"fr": "Landing page", "en": "Landing page", "ht": "Landing page"}',
         '{"fr": "Une page unique, ultra ciblée, conçue pour convertir vos campagnes publicitaires.", "en": "A single, laser-focused page designed to convert your ad campaigns.", "ht": "Yon sèl paj, byen sible, ki fèt pou konvèti kanpay piblisite w yo."}',
         200, 'Rocket', 3
  UNION ALL SELECT '{"fr": "Application web", "en": "Web application", "ht": "Aplikasyon web"}',
         '{"fr": "Tableaux de bord, réservations, espaces clients : des outils sur mesure pour votre activité.", "en": "Dashboards, bookings, client portals: custom tools for your business.", "ht": "Tablo bò, rezèvasyon, espas kliyan : zouti sou mezi pou biznis ou."}',
         1500, 'LayoutDashboard', 4
  UNION ALL SELECT '{"fr": "Refonte & SEO", "en": "Redesign & SEO", "ht": "Refè sit & SEO"}',
         '{"fr": "Modernisez votre site existant et gagnez en visibilité sur Google.", "en": "Modernize your existing website and gain visibility on Google.", "ht": "Modènize sit ou genyen an epi vin pi vizib sou Google."}',
         300, 'Sparkles', 5
  UNION ALL SELECT '{"fr": "Maintenance", "en": "Maintenance", "ht": "Antretyen"}',
         '{"fr": "Mises à jour, sauvegardes et sécurité : votre site reste rapide et protégé.", "en": "Updates, backups and security: your website stays fast and protected.", "ht": "Mizajou, sovgad ak sekirite : sit ou a rete rapid e pwoteje."}',
         50, 'ShieldCheck', 6
) AS v
WHERE NOT EXISTS (SELECT 1 FROM services);
