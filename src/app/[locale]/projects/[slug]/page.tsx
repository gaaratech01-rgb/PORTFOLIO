import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { getProjectBySlug, getProjectSlugs } from "@/lib/data";
import { alternates, openGraph } from "@/lib/seo";
import { ProjectHero } from "@/components/project/ProjectHero";
import { ProjectBody } from "@/components/project/ProjectBody";
import { NextProject } from "@/components/project/NextProject";

export const revalidate = 300;
export const dynamicParams = true;

type Params = Promise<{ locale: Locale; slug: string }>;

export async function generateStaticParams() {
  const slugs = await getProjectSlugs();
  return routing.locales.flatMap((locale) => slugs.map(({ slug }) => ({ locale, slug })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const data = await getProjectBySlug(locale, slug);
  if (!data) return {};
  const { project } = data;
  const description = project.excerpt || project.description.slice(0, 160);
  const path = `/projects/${project.slug}`;
  const image = project.cover || `/api/og?locale=${locale}&title=${encodeURIComponent(project.title)}`;
  return {
    title: project.title,
    description,
    alternates: alternates(locale, path),
    openGraph: openGraph(locale, { title: `${project.title} — GaaraTech`, description, image, path, type: "article" }),
    twitter: { card: "summary_large_image", title: project.title, description, images: [image] },
  };
}

export default async function ProjectPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const data = await getProjectBySlug(locale, slug);
  if (!data) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: data.project.title,
    description: data.project.excerpt,
    image: data.project.cover ?? undefined,
    dateCreated: data.project.year ? String(data.project.year) : undefined,
    creator: { "@type": "Organization", name: "GaaraTech" },
    ...(data.project.siteUrl ? { url: data.project.siteUrl } : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProjectHero project={data.project} index={data.index} total={data.total} />
      <ProjectBody project={data.project} />
      {data.next && <NextProject project={data.next} />}
    </>
  );
}
