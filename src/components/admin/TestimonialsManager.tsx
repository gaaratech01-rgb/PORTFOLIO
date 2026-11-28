"use client";

import { useEffect, useState } from "react";
import { Controller, useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { testimonialSchema, type TestimonialFormValues } from "@/lib/admin-schemas";
import { db, errorMessage, persistOrder, publish } from "@/lib/admin-api";
import { removeImage } from "@/lib/storage";
import type { TestimonialRow } from "@/lib/types";
import { cn, tr } from "@/lib/utils";
import { useConfirm } from "./ConfirmProvider";
import { Modal } from "./Modal";
import { SortableList } from "./SortableList";
import { LocalizedField } from "./LocalizedField";
import { ImageUpload } from "./ImageUpload";
import { Badge, Button, EmptyState, Field, Input, LoadingBlock, PageHeader, Switch } from "./ui";

function Stars({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  return (
    <div className="flex gap-1" role={onChange ? "radiogroup" : undefined} aria-label="Note">
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} sur 5`} onClick={() => onChange(n)}>
            <Star className={cn("h-6 w-6", n <= value ? "fill-amber-400 text-amber-400" : "text-slate-300")} />
          </button>
        ) : (
          <Star key={n} className={cn("h-3.5 w-3.5", n <= value ? "fill-amber-400 text-amber-400" : "text-slate-300")} />
        ),
      )}
    </div>
  );
}

export function TestimonialsManager() {
  const confirm = useConfirm();
  const [rows, setRows] = useState<TestimonialRow[] | null>(null);
  const [editing, setEditing] = useState<TestimonialRow | "new" | null>(null);
  const form = useForm<TestimonialFormValues>({ resolver: zodResolver(testimonialSchema) as Resolver<TestimonialFormValues> });
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = form;
  const v = watch();

  const load = async () => {
    const { data, error } = await db().from("testimonials").select("*").order("sort_order").order("created_at", { ascending: false });
    if (error) toast.error(errorMessage(error));
    setRows((data as TestimonialRow[]) ?? []);
  };
  useEffect(() => {
    load();
  }, []);

  const open = (row: TestimonialRow | "new") => {
    setEditing(row);
    reset(
      row === "new"
        ? { client_name: "", company: "", photo_url: null, content: { fr: "", en: "", ht: "" }, rating: 5, published: false }
        : { ...row, company: row.company ?? "", content: { fr: "", en: "", ht: "", ...row.content } },
    );
  };

  const onSubmit = async (values: TestimonialFormValues) => {
    const payload = { ...values, company: values.company || null, photo_url: values.photo_url || null };
    const supabase = db();
    const { error } =
      editing === "new"
        ? await supabase.from("testimonials").insert({ ...payload, sort_order: (rows?.length ?? 0) + 1 })
        : await supabase
            .from("testimonials")
            .update(payload)
            .eq("id", (editing as TestimonialRow).id);
    if (error) return toast.error(errorMessage(error));
    toast.success(editing === "new" ? "Témoignage ajouté" : "Témoignage mis à jour");
    setEditing(null);
    load();
    publish();
  };

  const togglePublished = async (row: TestimonialRow) => {
    const { error } = await db().from("testimonials").update({ published: !row.published }).eq("id", row.id);
    if (error) return toast.error(errorMessage(error));
    setRows((r) => r?.map((x) => (x.id === row.id ? { ...x, published: !x.published } : x)) ?? null);
    toast.success(row.published ? "Témoignage masqué" : "Témoignage publié");
    publish();
  };

  const remove = async (row: TestimonialRow) => {
    if (!(await confirm({ title: `Supprimer l'avis de ${row.client_name} ?` }))) return;
    const { error } = await db().from("testimonials").delete().eq("id", row.id);
    if (error) return toast.error(errorMessage(error));
    removeImage(row.photo_url);
    setRows((r) => r?.filter((x) => x.id !== row.id) ?? null);
    toast.success("Témoignage supprimé");
    publish();
  };

  const reorder = async (next: TestimonialRow[]) => {
    const prev = rows;
    setRows(next);
    try {
      await persistOrder(
        "testimonials",
        next.map((r) => r.id),
      );
    } catch (e) {
      setRows(prev);
      toast.error(errorMessage(e));
    }
  };

  return (
    <>
      <PageHeader
        title="Témoignages"
        description="Uniquement de vrais avis clients. La section est masquée sur le site tant qu'aucun avis n'est publié."
        actions={
          <Button onClick={() => open("new")}>
            <Plus className="h-4 w-4" /> Ajouter un avis
          </Button>
        }
      />
      {!rows ? (
        <LoadingBlock />
      ) : rows.length === 0 ? (
        <EmptyState
          title="Aucun témoignage"
          text="Ajoutez les avis reçus de vos clients (WhatsApp, email…)."
          action={
            <Button onClick={() => open("new")}>
              <Plus className="h-4 w-4" /> Ajouter un avis
            </Button>
          }
        />
      ) : (
        <SortableList
          items={rows}
          onReorder={reorder}
          className="space-y-2"
          renderItem={(row, handle) => (
            <div className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
              {handle}
              {row.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={row.photo_url} alt="" className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand font-bold text-white">
                  {row.client_name.slice(0, 1)}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate font-medium text-night">
                    {row.client_name}
                    {row.company && <span className="text-slate-500"> · {row.company}</span>}
                  </p>
                  <Badge tone={row.published ? "green" : "slate"}>{row.published ? "Publié" : "Non publié"}</Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Stars value={row.rating} />
                  <p className="truncate text-xs text-slate-500">{tr(row.content, "fr")}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => togglePublished(row)}
                className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-night"
                aria-label={row.published ? "Masquer" : "Publier"}
              >
                {row.published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => open(row)}
                className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-brand"
                aria-label="Modifier"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => remove(row)}
                className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                aria-label="Supprimer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}
        />
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        size="lg"
        title={editing === "new" ? "Nouveau témoignage" : "Modifier le témoignage"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Annuler
            </Button>
            <Button loading={isSubmitting} onClick={handleSubmit(onSubmit)}>
              Enregistrer
            </Button>
          </>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <figure className="rounded-xl bg-night p-5 text-paper">
            <Stars value={Number(v.rating) || 5} />
            <blockquote className="mt-3 font-display text-lg leading-snug">“{tr(v.content, "fr") || "Le texte de l'avis…"}”</blockquote>
            <figcaption className="mt-4 text-sm text-paper/70">
              {v.client_name || "Nom du client"}
              {v.company && ` · ${v.company}`}
            </figcaption>
          </figure>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom du client" htmlFor="tm-name" error={errors.client_name?.message}>
              <Input id="tm-name" {...register("client_name")} aria-invalid={!!errors.client_name} />
            </Field>
            <Field label="Entreprise" htmlFor="tm-company">
              <Input id="tm-company" {...register("company")} />
            </Field>
          </div>
          <Controller
            control={control}
            name="content"
            render={({ field }) => (
              <LocalizedField
                label="Avis"
                multiline
                rows={4}
                required
                value={field.value}
                onChange={field.onChange}
                error={errors.content?.fr?.message ?? errors.content?.message}
              />
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-sm font-medium">Note</p>
              <Controller
                control={control}
                name="rating"
                render={({ field }) => <Stars value={Number(field.value)} onChange={field.onChange} />}
              />
            </div>
            <Controller
              control={control}
              name="published"
              render={({ field }) => (
                <Switch id="tm-pub" checked={field.value} onChange={field.onChange} label="Publié" description="Visible sur le site" />
              )}
            />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium">Photo (optionnelle)</p>
            <Controller
              control={control}
              name="photo_url"
              render={({ field }) => (
                <ImageUpload value={field.value} onChange={field.onChange} folder="testimonials" aspect="aspect-[3/1]" />
              )}
            />
          </div>
        </form>
      </Modal>
    </>
  );
}
