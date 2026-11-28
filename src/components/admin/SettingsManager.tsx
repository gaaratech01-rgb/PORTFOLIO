"use client";

import { useEffect, useState } from "react";
import { Controller, useFieldArray, useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { settingsSchema, type SettingsFormValues } from "@/lib/admin-schemas";
import { db, errorMessage, publish } from "@/lib/admin-api";
import { locales, localeLabels, type Locale } from "@/i18n/routing";
import type { SiteSettingsRow } from "@/lib/types";
import { cn, parseEmphasis, tr } from "@/lib/utils";
import fr from "@/messages/fr.json";
import en from "@/messages/en.json";
import ht from "@/messages/ht.json";
import { LocalizedField } from "./LocalizedField";
import { ImageUpload } from "./ImageUpload";
import { Button, Card, Field, Input, LoadingBlock, PageHeader, Select, Switch } from "./ui";

const L = { fr: "", en: "", ht: "" };
const defaults = { fr, en, ht };
const platforms = ["instagram", "facebook", "tiktok", "linkedin", "github", "x", "youtube", "behance", "dribbble"];

function HeroPreview({ title, subtitle, available, locale }: { title: string; subtitle: string; available: boolean; locale: Locale }) {
  return (
    <div className="relative overflow-hidden rounded-xl bg-night p-6 text-paper">
      <div
        aria-hidden
        className="absolute left-1/2 top-full h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.5),transparent_70%)]"
      />
      <p className="relative flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-paper/60">
        <span className={cn("h-1.5 w-1.5 rounded-full", available ? "bg-emerald-400" : "bg-amber-400")} />
        {available ? defaults[locale].nav.available : defaults[locale].nav.unavailable}
      </p>
      <p className="relative mt-4 font-display text-3xl font-bold leading-[0.95] tracking-tight">
        {parseEmphasis(title).map((s, i) => (
          <span key={i} className={s.em ? "font-serif font-normal italic text-brand-light" : undefined}>
            {s.text}
          </span>
        ))}
      </p>
      <p className="relative mt-3 text-sm text-paper/70">{subtitle}</p>
    </div>
  );
}

export function SettingsManager() {
  const [loading, setLoading] = useState(true);
  const [previewLocale, setPreviewLocale] = useState<Locale>("fr");
  const form = useForm<SettingsFormValues>({ resolver: zodResolver(settingsSchema) as Resolver<SettingsFormValues> });
  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = form;
  const socials = useFieldArray({ control, name: "socials" });
  const v = watch();

  useEffect(() => {
    (async () => {
      const { data, error } = await db().from("site_settings").select("*").eq("id", 1).maybeSingle();
      if (error) toast.error(errorMessage(error));
      const s = (data ?? {}) as Partial<SiteSettingsRow>;
      reset({
        hero_title: { ...L, ...s.hero_title },
        hero_subtitle: { ...L, ...s.hero_subtitle },
        about_text: { ...L, ...s.about_text },
        photo_url: s.photo_url ?? null,
        email: s.email ?? "gaaratech01@gmail.com",
        whatsapp: s.whatsapp ?? "50948143753",
        socials: s.socials ?? [],
        available: s.available ?? true,
        seo_title: { ...L, ...s.seo_title },
        seo_description: { ...L, ...s.seo_description },
        og_image_url: s.og_image_url ?? null,
      });
      setLoading(false);
    })();
  }, [reset]);

  const onSubmit = async (values: SettingsFormValues) => {
    const { error } = await db()
      .from("site_settings")
      .upsert({ id: 1, ...values, whatsapp: values.whatsapp.replace(/\D/g, "") });
    if (error) return toast.error(errorMessage(error));
    await publish();
    reset(values);
    toast.success("Paramètres enregistrés");
  };

  if (loading) return <LoadingBlock />;

  return (
    <form onSubmit={handleSubmit(onSubmit, () => toast.error("Vérifiez les champs en rouge."))} noValidate>
      <PageHeader
        title="Paramètres du site"
        description="Les champs vides utilisent les textes par défaut (voir Traductions)."
        actions={
          <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
            <Save className="h-4 w-4" /> Enregistrer
          </Button>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card title="Hero">
            <div className="space-y-5">
              <Controller
                control={control}
                name="hero_title"
                render={({ field }) => (
                  <LocalizedField
                    label="Titre"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder={fr.hero.title}
                    hint="*mot* = italique bleu"
                  />
                )}
              />
              <Controller
                control={control}
                name="hero_subtitle"
                render={({ field }) => (
                  <LocalizedField
                    label="Sous-titre"
                    multiline
                    rows={2}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder={fr.hero.subtitle}
                  />
                )}
              />
              <Controller
                control={control}
                name="available"
                render={({ field }) => (
                  <Switch
                    id="available"
                    checked={field.value}
                    onChange={field.onChange}
                    label="Disponible pour nouveaux projets"
                    description="Badge affiché dans l'en-tête et le hero"
                  />
                )}
              />
            </div>
          </Card>

          <Card title="À propos">
            <div className="grid gap-5 md:grid-cols-[1fr_200px]">
              <Controller
                control={control}
                name="about_text"
                render={({ field }) => (
                  <LocalizedField
                    label="Manifeste"
                    multiline
                    rows={7}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder={fr.about.manifesto}
                  />
                )}
              />
              <div>
                <p className="mb-1.5 text-sm font-medium">Photo</p>
                <Controller
                  control={control}
                  name="photo_url"
                  render={({ field }) => <ImageUpload value={field.value} onChange={field.onChange} folder="site" aspect="aspect-[4/5]" />}
                />
              </div>
            </div>
          </Card>

          <Card title="Contact & réseaux sociaux">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Email" htmlFor="email" error={errors.email?.message}>
                <Input id="email" type="email" {...register("email")} aria-invalid={!!errors.email} />
              </Field>
              <Field label="WhatsApp" htmlFor="whatsapp" hint="indicatif inclus, ex. 50948143753" error={errors.whatsapp?.message}>
                <Input id="whatsapp" inputMode="tel" {...register("whatsapp")} aria-invalid={!!errors.whatsapp} />
              </Field>
            </div>
            <div className="mt-6 space-y-2">
              <p className="text-sm font-medium">Réseaux sociaux</p>
              {socials.fields.map((f, i) => (
                <div key={f.id} className="flex gap-2">
                  <Select aria-label="Réseau" className="w-40" {...register(`socials.${i}.platform`)}>
                    {platforms.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </Select>
                  <div className="flex-1">
                    <Input
                      aria-label="URL"
                      placeholder="https://…"
                      {...register(`socials.${i}.url`)}
                      aria-invalid={!!errors.socials?.[i]?.url}
                    />
                    {errors.socials?.[i]?.url && <p className="mt-1 text-xs text-red-600">{errors.socials[i]?.url?.message}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => socials.remove(i)}
                    className="rounded-lg px-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Retirer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <Button type="button" variant="secondary" size="sm" onClick={() => socials.append({ platform: "instagram", url: "" })}>
                <Plus className="h-4 w-4" /> Ajouter un réseau
              </Button>
            </div>
          </Card>

          <Card title="SEO">
            <div className="space-y-5">
              <Controller
                control={control}
                name="seo_title"
                render={({ field }) => (
                  <LocalizedField
                    label="Titre SEO"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder={fr.meta.title}
                    hint={`${tr(field.value, "fr").length}/60`}
                  />
                )}
              />
              <Controller
                control={control}
                name="seo_description"
                render={({ field }) => (
                  <LocalizedField
                    label="Description SEO"
                    multiline
                    rows={3}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder={fr.meta.description}
                    hint={`${tr(field.value, "fr").length}/160`}
                  />
                )}
              />
              <div>
                <p className="mb-1.5 text-sm font-medium">Image de partage (1200 × 630)</p>
                <Controller
                  control={control}
                  name="og_image_url"
                  render={({ field }) => (
                    <ImageUpload
                      value={field.value}
                      onChange={field.onChange}
                      folder="site"
                      aspect="aspect-[1200/630]"
                      label="Choisir l'image Open Graph"
                    />
                  )}
                />
                <p className="mt-1.5 text-xs text-slate-500">
                  Sans image, une vignette aux couleurs de GaaraTech est générée automatiquement.
                </p>
              </div>
            </div>
          </Card>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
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
            <HeroPreview
              title={tr(v.hero_title, previewLocale) || defaults[previewLocale].hero.title}
              subtitle={tr(v.hero_subtitle, previewLocale) || defaults[previewLocale].hero.subtitle}
              available={v.available}
              locale={previewLocale}
            />
            <div className="mt-4 rounded-lg bg-white p-3 ring-1 ring-slate-200">
              <p className="text-[11px] text-slate-500">Aperçu Google</p>
              <p className="mt-1 truncate text-sm text-[#1a0dab]">{tr(v.seo_title, previewLocale) || defaults[previewLocale].meta.title}</p>
              <p className="line-clamp-2 text-xs text-slate-600">
                {tr(v.seo_description, previewLocale) || defaults[previewLocale].meta.description}
              </p>
            </div>
          </Card>
        </aside>
      </div>
    </form>
  );
}
