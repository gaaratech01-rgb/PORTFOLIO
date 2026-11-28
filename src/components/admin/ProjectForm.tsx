"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ExternalLink, Save } from "lucide-react";
import { toast } from "sonner";
import { projectSchema, type ProjectFormValues } from "@/lib/admin-schemas";
import { db, errorMessage, publish } from "@/lib/admin-api";
import { locales, localeLabels, type Locale } from "@/i18n/routing";
import type { TechnologyRow } from "@/lib/types";
import { techCategories } from "@/lib/types";
import { cn, slugify, tr } from "@/lib/utils";
import { LocalizedField } from "./LocalizedField";
import { ImageUpload } from "./ImageUpload";
import { GalleryField } from "./GalleryField";
import { Button, Card, Field, Input, LoadingBlock, PageHeader, Select, Switch } from "./ui";

const empty: ProjectFormValues = {
  title: { fr: "", en: "", ht: "" },
  slug: "",
  client: "",
  year: new Date().getFullYear(),
  category: { fr: "", en: "", ht: "" },
  excerpt: { fr: "", en: "", ht: "" },
  description: { fr: "", en: "", ht: "" },
  cover_url: null,
  site_url: "",
  featured: false,
  status: "draft",
  technology_ids: [],
  images: [],
};

const categoryLabel = { language: "Langages", framework: "Frameworks", tool: "Outils", design: "Design" };

function Preview({ values, locale }: { values: ProjectFormValues; locale: Locale }) {
  const title = tr(values.title, locale) || "Titre du projet";
  return (
    <div className="overflow-hidden rounded-2xl bg-night p-4 text-paper">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-night-800">
        {values.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={values.cover_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">Image principale</div>
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          {values.featured && <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-medium uppercase">À la une</span>}
          {tr(values.category, locale) && (
            <span className="rounded-full bg-night/60 px-2 py-0.5 text-[10px] uppercase backdrop-blur">{tr(values.category, locale)}</span>
          )}
        </div>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-xl font-bold tracking-tight">{title}</p>
          <p className="mt-1 line-clamp-2 text-sm text-paper/60">{tr(values.excerpt, locale) || "Description courte…"}</p>
        </div>
        <span className="shrink-0 text-xs text-paper/50">{values.year}</span>
      </div>
    </div>
  );
}

export function ProjectForm({ id }: { id?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(Boolean(id));
  const [techs, setTechs] = useState<TechnologyRow[]>([]);
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [previewLocale, setPreviewLocale] = useState<Locale>("fr");

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema) as Resolver<ProjectFormValues>,
    defaultValues: empty,
  });
  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = form;
  const values = watch();

  useEffect(() => {
    (async () => {
      const { data: t } = await db().from("technologies").select("*").order("sort_order");
      setTechs((t as TechnologyRow[]) ?? []);
      if (!id) return;
      const { data, error } = await db()
        .from("projects")
        .select("*, project_images(url, alt, sort_order), project_technologies(technology_id)")
        .eq("id", id)
        .maybeSingle();
      if (error || !data) {
        toast.error(error ? errorMessage(error) : "Projet introuvable");
        router.replace("/admin/projects");
        return;
      }
      reset({
        ...empty,
        ...data,
        client: data.client ?? "",
        site_url: data.site_url ?? "",
        title: { ...empty.title, ...data.title },
        category: { ...empty.category, ...data.category },
        excerpt: { ...empty.excerpt, ...data.excerpt },
        description: { ...empty.description, ...data.description },
        technology_ids: (data.project_technologies ?? []).map((pt: { technology_id: string }) => pt.technology_id),
        images: [...(data.project_images ?? [])]
          .sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order)
          .map((i: { url: string; alt: string | null }) => ({ url: i.url, alt: i.alt })),
      });
      setLoading(false);
    })();
  }, [id, reset, router]);

  // Slug généré automatiquement depuis le titre français tant qu'il n'a pas été modifié à la main
  const frTitle = values.title?.fr;
  useEffect(() => {
    if (!slugTouched) setValue("slug", slugify(frTitle ?? ""), { shouldValidate: false });
  }, [frTitle, slugTouched, setValue]);

  // Alerte avant de quitter avec des modifications non enregistrées
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const groupedTechs = useMemo(
    () => techCategories.map((c) => ({ c, items: techs.filter((t) => t.category === c) })).filter((g) => g.items.length),
    [techs],
  );

  const onSubmit = async (v: ProjectFormValues) => {
    const supabase = db();
    const row = {
      title: v.title,
      slug: v.slug,
      client: v.client || null,
      year: v.year ?? null,
      category: v.category,
      excerpt: v.excerpt,
      description: v.description,
      cover_url: v.cover_url ?? null,
      site_url: v.site_url || null,
      featured: v.featured,
      status: v.status,
    };
    try {
      let projectId = id;
      if (projectId) {
        const { error } = await supabase.from("projects").update(row).eq("id", projectId);
        if (error) throw error;
      } else {
        const { data: last } = await supabase
          .from("projects")
          .select("sort_order")
          .order("sort_order", { ascending: false })
          .limit(1)
          .maybeSingle();
        const { data, error } = await supabase
          .from("projects")
          .insert({ ...row, sort_order: (last?.sort_order ?? 0) + 1 })
          .select("id")
          .single();
        if (error) throw error;
        projectId = data.id;
      }

      // Synchronise technologies et galerie
      const delT = await supabase.from("project_technologies").delete().eq("project_id", projectId);
      if (delT.error) throw delT.error;
      if (v.technology_ids.length) {
        const { error } = await supabase
          .from("project_technologies")
          .insert(v.technology_ids.map((technology_id) => ({ project_id: projectId, technology_id })));
        if (error) throw error;
      }
      const delI = await supabase.from("project_images").delete().eq("project_id", projectId);
      if (delI.error) throw delI.error;
      if (v.images.length) {
        const { error } = await supabase
          .from("project_images")
          .insert(v.images.map((img, i) => ({ project_id: projectId, url: img.url, alt: img.alt || null, sort_order: i })));
        if (error) throw error;
      }

      await publish();
      toast.success(id ? "Projet enregistré" : "Projet créé");
      reset(v);
      if (!id) router.replace(`/admin/projects/${projectId}`);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  if (loading) return <LoadingBlock />;

  return (
    <form onSubmit={handleSubmit(onSubmit, () => toast.error("Vérifiez les champs en rouge."))} noValidate>
      <PageHeader
        title={id ? "Modifier le projet" : "Nouveau projet"}
        description={id ? `/${values.slug}` : "Renseignez le contenu dans les trois langues."}
        actions={
          <>
            <Link href="/admin/projects">
              <Button type="button" variant="secondary">
                <ArrowLeft className="h-4 w-4" /> Retour
              </Button>
            </Link>
            {id && values.status === "published" && (
              <a href={`/projects/${values.slug}`} target="_blank" rel="noopener noreferrer">
                <Button type="button" variant="secondary">
                  <ExternalLink className="h-4 w-4" /> Voir
                </Button>
              </a>
            )}
            <Button type="submit" loading={isSubmitting}>
              <Save className="h-4 w-4" /> Enregistrer
            </Button>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card title="Contenu">
            <div className="space-y-5">
              <Controller
                control={control}
                name="title"
                render={({ field }) => (
                  <LocalizedField
                    label="Titre"
                    required
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.title?.fr?.message ?? errors.title?.message}
                    placeholder="Kafe Lakay"
                  />
                )}
              />
              <Field label="Slug (URL)" htmlFor="slug" hint={`/projects/${values.slug || "…"}`} error={errors.slug?.message}>
                <Input id="slug" {...register("slug", { onChange: () => setSlugTouched(true) })} aria-invalid={!!errors.slug} />
              </Field>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <LocalizedField label="Catégorie" value={field.value} onChange={field.onChange} placeholder="Boutique en ligne" />
                )}
              />
              <Controller
                control={control}
                name="excerpt"
                render={({ field }) => (
                  <LocalizedField
                    label="Description courte"
                    multiline
                    rows={2}
                    value={field.value}
                    onChange={field.onChange}
                    hint="Affichée sur la carte"
                  />
                )}
              />
              <Controller
                control={control}
                name="description"
                render={({ field }) => (
                  <LocalizedField
                    label="Description longue"
                    multiline
                    rows={8}
                    value={field.value}
                    onChange={field.onChange}
                    hint="Sautez une ligne pour un nouveau paragraphe"
                  />
                )}
              />
            </div>
          </Card>

          <Card title="Informations">
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="Client" htmlFor="client">
                <Input id="client" {...register("client")} />
              </Field>
              <Field label="Année" htmlFor="year" error={errors.year?.message}>
                <Input id="year" type="number" inputMode="numeric" {...register("year")} />
              </Field>
              <Field label="Lien du site" htmlFor="site_url" error={errors.site_url?.message}>
                <Input id="site_url" type="url" placeholder="https://…" {...register("site_url")} aria-invalid={!!errors.site_url} />
              </Field>
            </div>
          </Card>

          <Card title="Images">
            <div className="space-y-6">
              <div>
                <p className="mb-2 text-sm font-medium text-night">Image principale</p>
                <Controller
                  control={control}
                  name="cover_url"
                  render={({ field }) => (
                    <ImageUpload value={field.value} onChange={field.onChange} folder="projects" aspect="aspect-[16/9]" />
                  )}
                />
              </div>
              <div>
                <p className="mb-2 text-sm font-medium text-night">Galerie</p>
                <Controller
                  control={control}
                  name="images"
                  render={({ field }) => <GalleryField value={field.value} onChange={field.onChange} folder="projects/gallery" />}
                />
              </div>
            </div>
          </Card>

          <Card title="Technologies">
            {groupedTechs.length === 0 ? (
              <p className="text-sm text-slate-500">
                Ajoutez d&apos;abord des technologies dans{" "}
                <Link className="text-brand underline" href="/admin/technologies">
                  Langages & technos
                </Link>
                .
              </p>
            ) : (
              <Controller
                control={control}
                name="technology_ids"
                render={({ field }) => (
                  <div className="space-y-4">
                    {groupedTechs.map(({ c, items }) => (
                      <div key={c}>
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{categoryLabel[c]}</p>
                        <div className="flex flex-wrap gap-2">
                          {items.map((t) => {
                            const on = field.value.includes(t.id);
                            return (
                              <button
                                key={t.id}
                                type="button"
                                aria-pressed={on}
                                onClick={() => field.onChange(on ? field.value.filter((x) => x !== t.id) : [...field.value, t.id])}
                                className={cn(
                                  "rounded-full px-3 py-1.5 text-sm ring-1 transition",
                                  on ? "bg-brand text-white ring-brand" : "bg-white text-night ring-slate-200 hover:ring-slate-400",
                                )}
                              >
                                {t.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              />
            )}
          </Card>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
          <Card title="Publication">
            <div className="space-y-3">
              <Field label="Statut" htmlFor="status">
                <Select id="status" {...register("status")}>
                  <option value="draft">Brouillon (invisible)</option>
                  <option value="published">Publié</option>
                </Select>
              </Field>
              <Controller
                control={control}
                name="featured"
                render={({ field }) => (
                  <Switch
                    id="featured"
                    checked={field.value}
                    onChange={field.onChange}
                    label="Mettre en avant"
                    description="Badge « À la une » sur la carte"
                  />
                )}
              />
            </div>
          </Card>
          <Card
            title="Aperçu en direct"
            actions={
              <div className="flex rounded-lg bg-slate-100 p-0.5">
                {locales.map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setPreviewLocale(l)}
                    className={cn(
                      "rounded-md px-2 py-0.5 text-xs font-semibold",
                      previewLocale === l ? "bg-white shadow-sm" : "text-slate-500",
                    )}
                  >
                    {localeLabels[l].short}
                  </button>
                ))}
              </div>
            }
          >
            <Preview values={values} locale={previewLocale} />
          </Card>
        </aside>
      </div>
    </form>
  );
}
