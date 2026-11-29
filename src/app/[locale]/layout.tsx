import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { getSettings } from "@/lib/data";
import { alternates, openGraph } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";
import { navItems } from "@/lib/nav";
import { fontVariables } from "../fonts";
import { AppShell } from "@/components/providers/AppShell";
import { ThemeController } from "@/components/providers/ThemeController";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { WhatsAppFloat } from "@/components/layout/WhatsAppFloat";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#0B1F3A",
  width: "device-width",
  initialScale: 1,
  // Plein écran sous l'encoche / Dynamic Island ; les marges « safe-area » sont gérées en CSS
  viewportFit: "cover",
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "meta" });
  const settings = await getSettings(locale);
  const title = settings.seoTitle || t("title");
  const description = settings.seoDescription || t("description");
  const ogImage = settings.ogImage || `/api/og?locale=${locale}`;
  return {
    metadataBase: new URL(siteUrl),
    title: { default: title, template: "%s — GaaraTech" },
    description,
    applicationName: "GaaraTech",
    authors: [{ name: "GaaraTech" }],
    alternates: alternates(locale),
    openGraph: openGraph(locale, { title, description, image: ogImage }),
    twitter: { card: "summary_large_image", title, description, images: [ogImage] },
    icons: { icon: "/icon.svg", apple: "/apple-icon.png" },
    formatDetection: { telephone: false },
    appleWebApp: { capable: true, title: "GaaraTech", statusBarStyle: "black-translucent" },
  };
}

// Masque le préchargeur s'il a déjà été vu dans la session (évite tout flash)
const introScript = `try{if(sessionStorage.getItem('gt-intro-seen')==='1')document.documentElement.dataset.intro='seen'}catch(e){}`;

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [messages, settings] = await Promise.all([getMessages(), getSettings(locale)]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: "GaaraTech",
    url: siteUrl,
    email: settings.email,
    telephone: `+${settings.whatsapp}`,
    areaServed: "Worldwide",
    address: { "@type": "PostalAddress", addressCountry: "HT" },
    sameAs: settings.socials.map((s) => s.url),
  };

  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
        <noscript>
          <style>{`.preloader{display:none!important}[data-hero-anim]{opacity:1!important}`}</style>
        </noscript>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>
        <NextIntlClientProvider messages={messages} locale={locale}>
          <AppShell>
            <Header available={settings.available} whatsapp={settings.whatsapp} items={navItems} />
            <main id="main">{children}</main>
            <Footer settings={settings} items={navItems} />
            <ThemeController />
            <WhatsAppFloat number={settings.whatsapp} />
          </AppShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
