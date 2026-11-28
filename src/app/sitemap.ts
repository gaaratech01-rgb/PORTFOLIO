import type { MetadataRoute } from "next";
import { locales } from "@/i18n/routing";
import { getProjectSlugs } from "@/lib/data";
import { localizedUrl } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await getProjectSlugs();
  const languages = (path: string) => Object.fromEntries(locales.map((l) => [l, localizedUrl(l, path)]));

  const home = locales.map((locale) => ({
    url: localizedUrl(locale, "/"),
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 1,
    alternates: { languages: languages("/") },
  }));

  const projects = slugs.flatMap(({ slug, updatedAt }) =>
    locales.map((locale) => ({
      url: localizedUrl(locale, `/projects/${slug}`),
      lastModified: new Date(updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.8,
      alternates: { languages: languages(`/projects/${slug}`) },
    })),
  );

  return [...home, ...projects];
}
