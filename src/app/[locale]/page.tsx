import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { getProjects, getServices, getSettings, getTechnologies, getTestimonials } from "@/lib/data";
import { getSimpleIcon, LucideIcon } from "@/lib/icons";
import { Hero } from "@/components/sections/Hero";
import { Marquee } from "@/components/sections/Marquee";
import { About } from "@/components/sections/About";
import { Projects } from "@/components/sections/Projects";
import { Stack } from "@/components/sections/Stack";
import { Services } from "@/components/sections/Services";
import { Process } from "@/components/sections/Process";
import { TestimonialsLazy as Testimonials } from "@/components/sections/TestimonialsLazy";
import { Contact } from "@/components/sections/Contact";

export const revalidate = 300;

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, ta, settings, projects, technologies, services, testimonials] = await Promise.all([
    getTranslations("hero"),
    getTranslations("about"),
    getSettings(locale),
    getProjects(locale),
    getTechnologies(),
    getServices(locale),
    getTestimonials(locale),
  ]);
  const tm = await getTranslations("marquee");

  return (
    <>
      <Hero
        title={settings.heroTitle || t("title")}
        subtitle={settings.heroSubtitle || t("subtitle")}
        whatsapp={settings.whatsapp}
        available={settings.available}
      />
      <Marquee items={services.map((s) => s.title)} label={tm("label")} />
      <About manifesto={settings.aboutText || ta("manifesto")} photo={settings.photo} />
      <Projects projects={projects} />
      <Stack items={technologies.map((tech) => ({ ...tech, svgPath: getSimpleIcon(tech.icon)?.path ?? null }))} />
      <Services items={services.map((s) => ({ ...s, iconNode: <LucideIcon name={s.icon ?? undefined} /> }))} />
      <Process />
      {/* Section rendue (et son JS chargé) uniquement s'il existe de vrais avis publiés */}
      {testimonials.length > 0 && <Testimonials items={testimonials} />}
      <Contact whatsapp={settings.whatsapp} email={settings.email} />
    </>
  );
}
