# GaaraTech — Portfolio

Portfolio de **GaaraTech**, développeur web freelance basé en Haïti.
Site public immersif (FR / EN / Kreyòl) et tableau de bord `/admin` pour tout gérer sans toucher au code.

**Stack :** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · GSAP + ScrollTrigger · Framer Motion · Lenis · React Three Fiber · Supabase (Postgres, Auth, Storage) · Zod + React Hook Form · next-intl

---

## Sommaire

1. [Arborescence](#1-arborescence)
2. [Installation locale](#2-installation-locale)
3. [Configurer Supabase](#3-configurer-supabase)
4. [Déployer sur Vercel](#4-déployer-sur-vercel)
5. [Utiliser l'admin](#5-utiliser-ladmin)
6. [Architecture et choix techniques](#6-architecture-et-choix-techniques)
7. [Animations : où se trouve quoi](#7-animations--où-se-trouve-quoi)
8. [Qualité, performance et accessibilité](#8-qualité-performance-et-accessibilité)

---

## 1. Arborescence

```
.
├── .env.example                  Variables d'environnement à copier en .env.local
├── next.config.ts                Plugin next-intl, images Supabase, en-têtes de sécurité
├── tailwind.config.ts            Couleurs de marque, polices, tailles « giant / huge / big »
├── supabase/
│   └── schema.sql                Schéma complet + RLS + bucket « media » + données initiales
├── scripts/
│   └── generate-demo-images.mjs  Génère les visuels de démonstration (Playwright + sharp)
├── public/
│   ├── demo/                     Visuels des projets de démo (utilisés sans Supabase)
│   ├── images/                   Photo « À propos » et image de projet par défaut
│   ├── icon.svg, apple-icon.png  Favicon et icône iOS
└── src/
    ├── middleware.ts             Langues (next-intl) + protection de /admin (Supabase Auth)
    ├── i18n/                     routing.ts (fr, en, ht) · request.ts · navigation.ts
    ├── messages/                 fr.json · en.json · ht.json (textes par défaut)
    ├── app/
    │   ├── globals.css           Thèmes animés (variables CSS), Lenis, curseur, mouvement réduit
    │   ├── fonts.ts + fonts/     Space Grotesk, Inter, Instrument Serif (auto-hébergées)
    │   ├── sitemap.ts, robots.ts
    │   ├── api/og/route.tsx      Image Open Graph générée (1200×630)
    │   ├── [locale]/
    │   │   ├── layout.tsx        Métadonnées, JSON-LD, providers, header, footer, WhatsApp
    │   │   ├── page.tsx          Accueil : toutes les sections
    │   │   ├── projects/[slug]/  Page détail projet (SSG + ISR, métadonnées dynamiques)
    │   │   ├── not-found.tsx     404 localisée
    │   │   └── [...rest]/        Capture des URL inconnues → 404 localisée
    │   └── admin/
    │       ├── layout.tsx        Mise en page admin (toasts, confirmations)
    │       ├── login/            Connexion email + mot de passe
    │       ├── logout/route.ts
    │       └── (dash)/           Tableau de bord, projets, technos, services,
    │                             témoignages, messages, traductions, paramètres
    ├── components/
    │   ├── providers/            AppShell, SmoothScroll (Lenis), TransitionProvider (rideau +
    │   │                         image partagée), Preloader, Cursor, ThemeController, VisitTracker
    │   ├── layout/               Header, Footer, Logo, LanguageSwitcher, WhatsAppFloat, RollLink…
    │   ├── sections/             Un composant par section : Hero (+ HeroCanvas 3D), Marquee, About,
    │   │                         Projects, Stack, Services, Process, Testimonials, Contact (+ ContactForm)
    │   ├── project/              ProjectHero, ProjectBody (infos + galerie), NextProject
    │   ├── ui/                   SplitText, AnimatedHeading, MagneticButton, RevealImage, Parallax,
    │   │                         TransitionLink, SectionLabel, Icons
    │   └── admin/                ui (boutons, champs…), Modal, ConfirmProvider, LocalizedField,
    │                             ImageUpload, GalleryField, SortableList, *Manager, ProjectForm
    ├── hooks/                    useMagnetic, useTilt, useMediaQuery (reduced motion, pointeur fin),
    │                             useDeferredGSAP (animations installées après l'intro)
    └── lib/
        ├── data.ts               Lecture des données publiques (Supabase, repli démo)
        ├── fallback.ts           Contenu de démonstration (uniquement sans Supabase)
        ├── actions/              Server actions : contact, visites, revalidation après édition
        ├── supabase/             Clients navigateur / serveur / public + helper middleware
        ├── validations.ts        Schéma Zod du formulaire de contact
        ├── admin-schemas.ts      Schémas Zod des formulaires admin
        ├── icons.tsx             Icônes Simple Icons / Lucide résolues côté serveur
        ├── seo.ts, nav.ts, store.ts, storage.ts, gsap.ts, types.ts, utils.ts
```

---

## 2. Installation locale

Prérequis : **Node.js 20+** (testé avec Node 22) et npm.

```bash
npm install
cp .env.example .env.local     # puis renseignez les valeurs (voir §3)
npm run dev                    # http://localhost:3000
```

> **Sans Supabase**, le site public fonctionne en **mode démo** : 4 projets d'exemple, la stack et les services par défaut.
> Les témoignages restent vides (seuls de vrais avis s'affichent) et le formulaire de contact
> propose de continuer sur WhatsApp. L'admin affiche un message de configuration.

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production |
| `npm run lint` | ESLint |
| `npm run typecheck` | Vérification TypeScript |
| `npm run format` | Prettier |
| `node scripts/generate-demo-images.mjs` | Regénère les visuels de démo (nécessite Playwright) |

---

## 3. Configurer Supabase

1. Créez un projet sur [supabase.com](https://supabase.com) (région la plus proche : `us-east-1`).
2. **SQL Editor → New query** : collez tout le contenu de [`supabase/schema.sql`](supabase/schema.sql) puis **Run**.
   Le script crée les tables, les politiques RLS, le bucket public `media` et les données initiales
   (technologies, services, paramètres). Il peut être relancé sans risque.
3. **Authentication → Providers → Email** : laissez Email activé et **désactivez « Allow new users to sign up »**
   (personne d'autre ne doit pouvoir créer de compte).
4. **Authentication → Users → Add user** : créez votre compte (email + mot de passe, cochez *Auto Confirm User*).
5. Donnez-lui les droits d'administration (SQL Editor) :

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'gaaratech01@gmail.com'
   on conflict do nothing;
   ```

6. **Project Settings → API** : copiez l'URL et la clé `anon` dans `.env.local` :

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

7. Redémarrez `npm run dev`, puis connectez-vous sur `/admin`.

### Sécurité (RLS)

| Table | Public (anon) | Admin |
| --- | --- | --- |
| `projects`, `project_images`, `project_technologies` | lecture des projets **publiés** | tout |
| `technologies`, `site_settings`, `translations` | lecture | tout |
| `services`, `testimonials` | lecture des lignes **publiées** | tout |
| `messages` | **insertion uniquement** (statut forcé à `new`) | lecture, mise à jour, suppression |
| `page_views` | insertion (compteur anonyme) | lecture |
| Storage `media` | lecture | envoi, remplacement, suppression |

« Admin » = utilisateur connecté présent dans `admin_users` (fonction `is_admin()`).
La clé `service_role` n'est **jamais** utilisée par l'application.

---

## 4. Déployer sur Vercel

1. Poussez le dépôt sur GitHub.
2. Sur [vercel.com](https://vercel.com) : **Add New → Project**, importez le dépôt (framework détecté : Next.js).
3. **Environment Variables** (Production, Preview, Development) :
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` = l'URL finale, **sans slash final** (ex. `https://gaaratech.com`)
4. **Deploy**.
5. Domaine personnalisé : **Settings → Domains**, ajoutez votre domaine puis mettez à jour `NEXT_PUBLIC_SITE_URL` et redéployez.
6. Dans Supabase, **Authentication → URL Configuration** : mettez l'URL du site dans *Site URL*.
7. Vérifiez : `https://votre-domaine/sitemap.xml`, `/robots.txt`, puis soumettez le sitemap dans Google Search Console.

Les pages publiques sont générées statiquement et **régénérées automatiquement** (ISR, 5 min).
Chaque enregistrement dans l'admin déclenche en plus une régénération immédiate (`revalidatePath`).

---

## 5. Utiliser l'admin

`/admin` (non indexé, protégé par le middleware **et** par la RLS) :

- **Tableau de bord** : projets (publiés), messages non lus, visites (total, 7 j, 30 j), derniers messages.
- **Projets** : création / modification / suppression, réordonnancement par glisser-déposer, statut publié/brouillon,
  mise en avant, technologies liées, image principale + galerie (upload Supabase Storage, glisser-déposer, texte alternatif),
  slug généré automatiquement, **aperçu en direct** dans les trois langues.
- **Langages & technos** : nom, catégorie, niveau (0–100), icône [Simple Icons](https://simpleicons.org) (ex. `nextdotjs`) ou icône envoyée.
- **Services** : titre, description, prix « à partir de » (vide = « Sur devis »), devise, icône, publié.
- **Témoignages** : uniquement de vrais avis ; nom, entreprise, photo, texte trilingue, note, publié.
- **Messages** : filtres par statut (nouveau, en cours, traité), ouverture = passage « en cours »,
  bouton **Répondre sur WhatsApp** (message pré-rempli dans la langue du client).
- **Traductions** : **tous** les textes du site, par langue (onglets FR / EN / HT), avec recherche.
  Un champ vide = texte par défaut. `*mot*` met un mot en valeur (italique bleu).
- **Paramètres du site** : titre et sous-titre du hero, manifeste et photo « À propos », email, WhatsApp, réseaux sociaux,
  disponibilité, SEO (titre, description, image de partage) avec aperçu Google.

Toutes les actions affichent une notification de succès ou d'erreur ; chaque suppression demande une confirmation.

---

## 6. Architecture et choix techniques

- **Contenu traduisible** : les champs des projets, services, témoignages et paramètres sont des JSONB `{ fr, en, ht }`
  (onglets par langue dans l'admin, repli automatique sur le français). La table `translations` surcharge les textes
  d'interface de `src/messages/*.json`, fusionnés à la volée dans `src/i18n/request.ts`.
- **Langues** : français à la racine (`/`), anglais sous `/en`, créole sous `/ht`. Pas de redirection automatique
  selon le navigateur : aucune latence pour les visiteurs venant de WhatsApp, et le sélecteur garde la page courante.
- **Données publiques** lues côté serveur avec un client Supabase anonyme (compatible rendu statique) ;
  l'admin utilise le client navigateur lié à la session, la RLS faisant foi.
- **Icônes** : Simple Icons et Lucide sont résolues **côté serveur** ; seul le tracé SVG utile est envoyé au navigateur.
- **Polices auto-hébergées** (`next/font/local`) : aucune requête vers Google, aucun décalage de mise en page.
- **Formulaire de contact** : validation Zod côté client **et** serveur (server action), champ piège anti-robots,
  enregistrement dans `messages`, puis proposition de poursuivre sur WhatsApp avec un récapitulatif.
- **Visites** : un enregistrement anonyme par session de navigation (sans cookie, robots exclus).

---

## 7. Animations : où se trouve quoi

| Effet | Fichier |
| --- | --- |
| Préchargeur 0 → 100 % (synchronisé avec le chargement réel) + ouverture en rideau | `providers/Preloader.tsx` |
| Hero : timeline d'entrée, titre lettre par lettre, sortie au scroll | `sections/Hero.tsx` |
| Fond 3D : grille de particules en vague (shader GLSL), ondulation autour du curseur | `sections/HeroCanvas.tsx` |
| Texte lettre par lettre / mot par mot | `ui/SplitText.tsx`, `ui/AnimatedHeading.tsx` |
| Bandeau infini dont la vitesse, la direction et l'inclinaison suivent le scroll | `sections/Marquee.tsx` |
| Manifeste : mots qui s'éclairent au scroll ; photo révélée en clip-path | `sections/About.tsx`, `ui/RevealImage.tsx` |
| Projets : défilement horizontal épinglé (desktop), révélations, tilt 3D, halo, curseur « Voir » | `sections/Projects.tsx`, `hooks/useTilt.ts` |
| Transition d'image partagée carte → page projet, « Projet suivant » | `providers/TransitionProvider.tsx`, `project/NextProject.tsx` |
| Rideau animé avec logo entre les pages (Framer Motion) | `providers/TransitionProvider.tsx`, `ui/TransitionLink.tsx` |
| Barres de niveau + compteurs au scroll | `sections/Stack.tsx` |
| Balayage de couleur au survol des services | `sections/Services.tsx` |
| Ligne qui se dessine entre les 4 étapes | `sections/Process.tsx` |
| Carrousel à glissement (drag + ressort) | `sections/Testimonials.tsx` |
| Changement de couleur de fond au scroll (`data-theme`) | `providers/ThemeController.tsx` |
| Parallaxe | `ui/Parallax.tsx`, `ui/RevealImage.tsx` |
| Curseur point + anneau, texte au survol | `providers/Cursor.tsx` |
| Boutons magnétiques avec remplissage depuis le point d'entrée | `ui/MagneticButton.tsx`, `hooks/useMagnetic.ts` |
| Smooth scroll | `providers/SmoothScroll.tsx` |

---

## 8. Qualité, performance et accessibilité

- **prefers-reduced-motion** : Lenis et le curseur personnalisé sont désactivés, les animations GSAP sont remplacées
  par leur état final, le fond 3D ne tourne plus en continu (rendu à la demande), les transitions CSS sont neutralisées.
- **Mobile d'abord** : liste verticale des projets sur mobile, menu plein écran, cibles tactiles larges,
  aucun débordement horizontal (vérifié à 390 px), bouton WhatsApp flottant sur toutes les pages publiques.
- **Performance** :
  - Three.js chargé dynamiquement après l'intro, en pause hors écran, densité réduite sur mobile.
  - Animations de scroll installées après l'intro, pendant un temps libre du navigateur (`useDeferredGSAP`).
  - Framer Motion, React Hook Form et Zod chargés à la demande (transition, formulaire, témoignages).
  - `next/image` (AVIF/WebP), polices auto-hébergées, pages statiques + ISR.
  - Le JS initial de l'accueil est passé de ~330 Ko à **~196 Ko gzip** pendant l'optimisation.
- **Lighthouse** (build de production, mesuré localement) :
  - Desktop : **Performance 100 · Accessibilité 96 · Bonnes pratiques 100 · SEO 92**.
  - Mobile (simulation Moto G / 4G lente) : Performance **80–86** selon les passages, Accessibilité 96,
    Bonnes pratiques 100. En throttling réel (CPU ×4, 4G lente), le LCP mesuré est de **~1,2 s** et le CLS de **0** ;
    l'écart vient de l'estimation « lantern » de Lighthouse, qui compte tout le JS chargé avant le LCP.
  - Le score SEO local (92) est pénalisé uniquement par la balise canonical qui pointe vers `NEXT_PUBLIC_SITE_URL` :
    il est résolu en production une fois l'URL définitive configurée.
- **SEO** : métadonnées par langue et par projet, `hreflang`, Open Graph et Twitter, image OG générée, JSON-LD,
  `sitemap.xml` multilingue, `robots.txt` (admin exclu).
