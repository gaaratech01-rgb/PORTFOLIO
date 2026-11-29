# GaaraTech — Portfolio

Portfolio de **GaaraTech**, développeur web freelance basé en Haïti.
Site public immersif (FR / EN / Kreyòl) et tableau de bord `/admin` pour tout gérer sans toucher au code.
En production sur **https://devgaara.tech** (VPS : Nginx + Node.js + MariaDB).

**Stack :** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · GSAP + ScrollTrigger · Framer Motion · Lenis · React Three Fiber · MariaDB (mysql2) · sessions signées (jose + bcrypt) · Nodemailer (SMTP Hostinger) · Zod + React Hook Form · next-intl

---

## Sommaire

1. [Arborescence](#1-arborescence)
2. [Installation locale](#2-installation-locale)
3. [Base de données MariaDB](#3-base-de-données-mariadb)
4. [Déployer sur le VPS (devgaara.tech)](#4-déployer-sur-le-vps-devgaaratech)
5. [Utiliser l'admin](#5-utiliser-ladmin)
6. [Architecture et choix techniques](#6-architecture-et-choix-techniques)
7. [Animations : où se trouve quoi](#7-animations--où-se-trouve-quoi)
8. [Qualité, performance et accessibilité](#8-qualité-performance-et-accessibilité)

---

## 1. Arborescence

```
.
├── .env.example                  Variables d'environnement (à copier en .env, jamais commité)
├── next.config.ts                Plugin next-intl, images, en-têtes de sécurité
├── tailwind.config.ts            Couleurs de marque, polices, tailles « giant / huge / big »
├── database/
│   └── schema.sql                Schéma MariaDB complet + données initiales (idempotent)
├── deploy/
│   ├── setup-vps.sh              Installation complète du VPS (Node, MariaDB, Nginx, HTTPS, pare-feu)
│   ├── update.sh                 Mise à jour du site après un push
│   ├── backup-db.sh              Sauvegarde quotidienne base + images
│   ├── devgaara.service          Service systemd de l'application
│   └── nginx/                    devgaara.tech.conf (HTTPS), .http.conf (amorçage), réglages TLS
├── scripts/
│   ├── db-migrate.mjs            Applique database/schema.sql (npm run db:migrate)
│   ├── create-admin.mjs          Crée / réinitialise un admin (npm run admin:create)
│   └── generate-demo-images.mjs  Génère les visuels de démonstration (Playwright + sharp)
├── public/
│   ├── demo/                     Visuels des projets de démo (utilisés sans base de données)
│   ├── images/                   Photo « À propos » et image de projet par défaut
│   ├── icon.svg, apple-icon.png  Favicon et icône iOS
└── src/
    ├── middleware.ts             Langues (next-intl) + protection de /admin (cookie de session signé)
    ├── i18n/                     routing.ts (fr, en, ht) · request.ts · navigation.ts
    ├── messages/                 fr.json · en.json · ht.json (textes par défaut)
    ├── app/
    │   ├── globals.css           Thèmes animés (variables CSS), Lenis, curseur, mouvement réduit
    │   ├── fonts.ts + fonts/     Space Grotesk, Inter, Instrument Serif (auto-hébergées)
    │   ├── sitemap.ts, robots.ts
    │   ├── api/og/route.tsx      Image Open Graph générée (1200×630)
    │   ├── uploads/[...path]/    Sert les images envoyées (repli ; Nginx les sert en direct)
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
        ├── db.ts                 Pool MariaDB (mysql2), transactions, normalisation JSON/booléens
        ├── auth.ts, session.ts   Session admin (JWT HS256 en cookie httpOnly) + vérification en base
        ├── mailer.ts             Envoi d'emails (SMTP Hostinger) : notification des nouveaux messages
        ├── uploads.ts            Enregistrement / suppression des images sur le disque du VPS
        ├── data.ts               Lecture des données publiques (MariaDB, repli démo)
        ├── fallback.ts           Contenu de démonstration (uniquement sans base configurée)
        ├── actions/              Server actions : public.ts (contact, visites), admin.ts (tout l'admin)
        ├── admin-client.ts       Appels des actions admin côté navigateur + envoi d'images
        ├── validations.ts        Schéma Zod du formulaire de contact
        ├── admin-schemas.ts      Schémas Zod des formulaires admin
        ├── icons.tsx             Icônes Simple Icons / Lucide résolues côté serveur
        ├── seo.ts, nav.ts, store.ts, gsap.ts, types.ts, utils.ts
```

---

## 2. Installation locale

Prérequis : **Node.js 20.6+** (testé avec Node 22), npm, et MariaDB 10.6+ (ou MySQL 8) pour l'admin.

```bash
npm install
cp .env.example .env           # renseignez DATABASE_URL, AUTH_SECRET… (voir §3)
npm run db:migrate             # crée les tables et les données initiales
npm run admin:create -- vous@exemple.com
npm run dev                    # http://localhost:3000  —  admin : /admin
```

> **Sans base de données** (`DATABASE_URL` vide), le site public fonctionne en **mode démo** : 4 projets fictifs,
> la stack et les services par défaut. Les témoignages restent vides (seuls de vrais avis s'affichent) et l'admin
> affiche un message de configuration.

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production |
| `npm run db:migrate` | Applique `database/schema.sql` (idempotent) |
| `npm run admin:create -- email` | Crée un admin ou réinitialise son mot de passe (saisie masquée) |
| `npm run lint` / `npm run typecheck` / `npm run format` | Qualité du code |
| `node scripts/generate-demo-images.mjs` | Regénère les visuels de démo (nécessite Playwright) |

---

## 3. Base de données MariaDB

- Schéma : [`database/schema.sql`](database/schema.sql) — tables `projects`, `project_images`, `technologies`,
  `project_technologies`, `services`, `testimonials`, `messages`, `site_settings`, `translations`, plus
  `admin_users` (mots de passe en bcrypt) et `page_views` (compteur de visites anonyme).
- Les champs traduisibles sont des colonnes `JSON` `{ "fr": "", "en": "", "ht": "" }`.
- Le script est **idempotent** : `npm run db:migrate` peut être relancé à chaque mise à jour.

### Sécurité (remplace les politiques RLS de Supabase)

| Donnée | Public | Admin |
| --- | --- | --- |
| Projets, images, technologies liées | lecture des projets **publiés** (requêtes serveur filtrées) | tout |
| Technologies, paramètres, traductions | lecture | tout |
| Services, témoignages | lecture des lignes **publiées** | tout |
| Messages | **insertion uniquement** via le formulaire (validation Zod, champ piège, 5 envois/h par IP) | lecture, statut, suppression |
| Visites | insertion anonyme | lecture |
| Images (`/uploads`) | lecture | envoi (8 Mo max, types image vérifiés), suppression |

- Toutes les écritures passent par des **server actions** (`src/lib/actions/admin.ts`) qui vérifient la session
  admin **et** l'existence du compte en base, puis valident les données avec Zod. Aucune requête SQL n'est
  construite à partir de saisies : requêtes préparées, noms de tables et de colonnes en liste blanche.
- `/admin` est protégé deux fois : par le middleware (cookie signé) et par chaque page/action.
- L'application se connecte avec un **utilisateur MariaDB dédié** (`devgaara`), jamais avec `root`.

---

## 4. Déployer sur le VPS (devgaara.tech)

### Avant de commencer

1. **DNS** (hPanel Hostinger → Domaines → devgaara.tech → DNS) : enregistrements **A** `@` et `www` vers l'IP du VPS
   (et **AAAA** si le VPS a une IPv6). Attendez la propagation (`ping devgaara.tech`).
2. **Boîte mail** `contact@devgaara.tech` créée dans hPanel (Emails) : son mot de passe sert au SMTP.
3. Le code doit être sur la branche `main` du dépôt (fusionnez la pull request), ou lancez le script avec
   `BRANCH=nom-de-branche`. Dépôt privé : `REPO_URL=https://<jeton-lecture-seule>@github.com/gaaratech01-rgb/portfolio.git`.

### Installation (une seule fois)

```bash
ssh root@IP_DU_VPS
curl -fsSL https://raw.githubusercontent.com/gaaratech01-rgb/portfolio/main/deploy/setup-vps.sh -o setup-vps.sh
bash setup-vps.sh
```

Le script installe et configure tout :

| Étape | Détail |
| --- | --- |
| Paquets | Node.js 22, MariaDB, Nginx, Certbot, UFW |
| Utilisateur système | `devgaara` (sans shell) ; code dans `/var/www/devgaara/app`, images dans `/var/www/devgaara/uploads` |
| MariaDB | base `devgaara` + utilisateur `devgaara` avec **mot de passe aléatoire** écrit dans `.env` (chmod 600) |
| `.env` | `AUTH_SECRET` aléatoire, SMTP Hostinger (`smtp.hostinger.com:465`) — le mot de passe de la boîte mail est **demandé** (saisie masquée) |
| Application | `npm ci`, `db:migrate`, `build`, service **systemd** `devgaara` (redémarrage automatique, écoute sur `localhost:3000` uniquement) |
| Nginx | HTTP → HTTPS, `www.devgaara.tech` → `devgaara.tech`, HTTP/2, gzip, HSTS, cache long des fichiers statiques, `/uploads/` servi directement |
| HTTPS | certificat Let's Encrypt pour `devgaara.tech` + `www.devgaara.tech` (email `contact@devgaara.tech`), renouvellement automatique + rechargement de Nginx |
| Pare-feu | UFW : seuls SSH, 80 et 443 sont ouverts |
| Sauvegardes | chaque nuit à 03:15 dans `/var/backups/devgaara` (base + images, 14 jours) |
| Admin | création du premier compte (email + mot de passe masqué) |

### Mises à jour

```bash
ssh root@IP_DU_VPS
bash /var/www/devgaara/app/deploy/update.sh
```

### Commandes utiles

```bash
systemctl status devgaara            # état de l'application
journalctl -u devgaara -f            # logs de l'application
tail -f /var/log/nginx/devgaara.error.log
nano /var/www/devgaara/app/.env && systemctl restart devgaara   # changer un réglage (ex. mot de passe SMTP)
cd /var/www/devgaara/app && runuser -u devgaara -- npm run admin:create -- contact@devgaara.tech   # nouveau mot de passe admin
certbot renew --dry-run              # tester le renouvellement HTTPS
```

### Sécurité du serveur (recommandé)

- Remplacez le mot de passe `root` du VPS par un mot de passe long et unique, ajoutez une **clé SSH**,
  puis désactivez la connexion SSH par mot de passe (`PasswordAuthentication no` dans `/etc/ssh/sshd_config`).
- Ne mettez jamais `.env` dans Git (déjà exclu par `.gitignore`).

---

## 5. Utiliser l'admin

`https://devgaara.tech/admin` (non indexé, protégé par le middleware **et** par chaque action serveur) :

- **Tableau de bord** : projets (publiés), messages non lus, visites (total, 7 j, 30 j), derniers messages.
- **Projets** : création / modification / suppression, réordonnancement par glisser-déposer, statut publié/brouillon,
  mise en avant, technologies liées, image principale + galerie (envoi sur le VPS, glisser-déposer, texte alternatif),
  slug généré automatiquement, **aperçu en direct** dans les trois langues.
- **Langages & technos** : nom, catégorie, niveau (0–100), icône [Simple Icons](https://simpleicons.org) (ex. `nextdotjs`) ou icône envoyée.
- **Services** : titre, description, prix « à partir de » (vide = « Sur devis »), devise, icône, publié.
- **Témoignages** : uniquement de vrais avis ; nom, entreprise, photo, texte trilingue, note, publié.
- **Messages** : filtres par statut (nouveau, en cours, traité), ouverture = passage « en cours »,
  bouton **Répondre sur WhatsApp** (message pré-rempli dans la langue du client).
  Chaque nouveau message déclenche aussi un **email** à `CONTACT_EMAIL` via le SMTP Hostinger.
- **Traductions** : **tous** les textes du site, par langue (onglets FR / EN / HT), avec recherche.
  Un champ vide = texte par défaut. `*mot*` met un mot en valeur (italique bleu).
- **Paramètres du site** : titre et sous-titre du hero, manifeste et photo « À propos », email, WhatsApp, réseaux sociaux,
  disponibilité, SEO (titre, description, image de partage) avec aperçu Google.

Toutes les actions affichent une notification de succès ou d'erreur ; chaque suppression demande une confirmation.

---

## 6. Architecture et choix techniques

- **Contenu traduisible** : les champs des projets, services, témoignages et paramètres sont du JSON `{ fr, en, ht }`
  (onglets par langue dans l'admin, repli automatique sur le français). La table `translations` surcharge les textes
  d'interface de `src/messages/*.json`, fusionnés à la volée dans `src/i18n/request.ts`.
- **Langues** : français à la racine (`/`), anglais sous `/en`, créole sous `/ht`. À la **première visite**, la langue
  est choisie automatiquement (`src/lib/locale-detect.ts`) :
  1. téléphone réglé en créole → Kreyòl ;
  2. **pays** du visiteur (géolocalisation IP locale, base DB-IP mise à jour chaque mois par `deploy/update-geoip.sh`) :
     Haïti et pays francophones → français, États-Unis et pays anglophones → anglais ;
  3. sinon la langue du navigateur, sinon le français.
  Le choix fait avec le sélecteur de langue est mémorisé un an et toujours prioritaire. Les robots (Google…) et les
  aperçus de liens (WhatsApp…) ne sont jamais redirigés : la version française reste indexée à la racine.
- **Données publiques** lues côté serveur (pool `mysql2`), pages statiques régénérées (ISR, 5 min) et
  **immédiatement** après chaque enregistrement dans l'admin (`revalidatePath`).
- **Authentification** : mot de passe bcrypt (coût 12), session JWT HS256 signée avec `AUTH_SECRET` dans un cookie
  `httpOnly`, `Secure`, `SameSite=Lax` (7 jours), temps de réponse constant en cas d'échec.
- **Images** : enregistrées dans `UPLOAD_DIR` (hors du dossier de build, donc conservées entre les déploiements),
  servies par Nginx (`/uploads/`), optimisées par `next/image` (AVIF/WebP).
- **Formulaire de contact** : validation Zod côté client **et** serveur, champ piège anti-robots, limite de débit,
  enregistrement dans `messages`, email de notification (Nodemailer), puis proposition de poursuivre sur WhatsApp.
- **Icônes** : Simple Icons et Lucide résolues **côté serveur** ; seul le tracé SVG utile est envoyé au navigateur.
- **Polices auto-hébergées** (`next/font/local`) : aucune requête vers Google, aucun décalage de mise en page.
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
- **Mobile d'abord / iPhone** : `viewport-fit=cover` et marges *safe-area* (encoche, Dynamic Island, barre d'accueil,
  paysage), champs en 16 px (pas de zoom automatique de Safari), cibles tactiles de 44 px, pas de surbrillance au toucher,
  liste verticale des projets, stack en deux colonnes, menu plein écran défilable en paysage, aucun débordement
  horizontal (vérifié sur iPhone SE, 13, 15 Pro Max et en paysage), bouton WhatsApp flottant sur toutes les pages.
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
  - Le score SEO local (92) est pénalisé uniquement par la balise canonical qui pointe vers `NEXT_PUBLIC_SITE_URL`
    (`https://devgaara.tech`) : elle est correcte une fois le site servi sur ce domaine.
- **SEO** : métadonnées par langue et par projet, `hreflang`, Open Graph et Twitter, image OG générée, JSON-LD,
  `sitemap.xml` multilingue, `robots.txt` (admin exclu).
