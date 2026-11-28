"use client";

import { useEffect, useState } from "react";
import { Controller, useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { technologySchema, type TechnologyFormValues } from "@/lib/admin-schemas";
import { db, errorMessage, persistOrder, publish } from "@/lib/admin-api";
import { removeImage } from "@/lib/storage";
import { techCategories, type TechCategory, type TechnologyRow } from "@/lib/types";
import { useConfirm } from "./ConfirmProvider";
import { Modal } from "./Modal";
import { SortableList } from "./SortableList";
import { ImageUpload } from "./ImageUpload";
import { Badge, Button, EmptyState, Field, Input, LoadingBlock, PageHeader, Select } from "./ui";

const labels: Record<TechCategory, string> = { language: "Langage", framework: "Framework", tool: "Outil", design: "Design" };

function TechIcon({ icon, iconUrl, name }: { icon?: string | null; iconUrl?: string | null; name: string }) {
  const src = iconUrl || (icon ? `https://cdn.simpleicons.org/${encodeURIComponent(icon)}` : null);
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-50 ring-1 ring-slate-200">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-5 w-5 object-contain" onError={(e) => (e.currentTarget.style.display = "none")} />
      ) : (
        <span className="text-xs font-bold text-slate-500">{name.slice(0, 2)}</span>
      )}
    </span>
  );
}

export function TechnologiesManager() {
  const confirm = useConfirm();
  const [rows, setRows] = useState<TechnologyRow[] | null>(null);
  const [editing, setEditing] = useState<TechnologyRow | "new" | null>(null);

  const form = useForm<TechnologyFormValues>({ resolver: zodResolver(technologySchema) as Resolver<TechnologyFormValues> });
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = form;
  const preview = watch();

  const load = async () => {
    const { data, error } = await db().from("technologies").select("*").order("sort_order");
    if (error) toast.error(errorMessage(error));
    setRows((data as TechnologyRow[]) ?? []);
  };
  useEffect(() => {
    load();
  }, []);

  const open = (row: TechnologyRow | "new") => {
    setEditing(row);
    reset(row === "new" ? { name: "", category: "language", icon: "", icon_url: null, level: 80 } : { ...row, icon: row.icon ?? "" });
  };

  const onSubmit = async (v: TechnologyFormValues) => {
    const payload = { ...v, icon: v.icon || null, icon_url: v.icon_url || null };
    const supabase = db();
    const { error } =
      editing === "new"
        ? await supabase.from("technologies").insert({ ...payload, sort_order: (rows?.length ?? 0) + 1 })
        : await supabase
            .from("technologies")
            .update(payload)
            .eq("id", (editing as TechnologyRow).id);
    if (error) return toast.error(errorMessage(error));
    toast.success(editing === "new" ? "Technologie ajoutée" : "Technologie mise à jour");
    setEditing(null);
    load();
    publish();
  };

  const remove = async (row: TechnologyRow) => {
    if (!(await confirm({ title: `Supprimer « ${row.name} » ?`, message: "Elle sera aussi retirée des projets qui l'utilisent." }))) return;
    const { error } = await db().from("technologies").delete().eq("id", row.id);
    if (error) return toast.error(errorMessage(error));
    removeImage(row.icon_url);
    setRows((r) => r?.filter((x) => x.id !== row.id) ?? null);
    toast.success("Technologie supprimée");
    publish();
  };

  const reorder = async (next: TechnologyRow[]) => {
    const prev = rows;
    setRows(next);
    try {
      await persistOrder(
        "technologies",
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
        title="Langages & technologies"
        description="Affichés dans la section Stack, groupés par catégorie, et sélectionnables dans les projets."
        actions={
          <Button onClick={() => open("new")}>
            <Plus className="h-4 w-4" /> Ajouter
          </Button>
        }
      />
      {!rows ? (
        <LoadingBlock />
      ) : rows.length === 0 ? (
        <EmptyState
          title="Aucune technologie"
          action={
            <Button onClick={() => open("new")}>
              <Plus className="h-4 w-4" /> Ajouter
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
              <TechIcon icon={row.icon} iconUrl={row.icon_url} name={row.name} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate font-medium text-night">{row.name}</p>
                  <Badge>{labels[row.category]}</Badge>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 w-full max-w-[200px] overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${row.level}%` }} />
                  </div>
                  <span className="text-xs tabular-nums text-slate-500">{row.level}%</span>
                </div>
              </div>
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
        title={editing === "new" ? "Nouvelle technologie" : "Modifier la technologie"}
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
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="flex items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-slate-200">
            <TechIcon icon={preview.icon} iconUrl={preview.icon_url} name={preview.name || "?"} />
            <div className="flex-1">
              <p className="text-sm font-medium">{preview.name || "Aperçu"}</p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand to-brand-light transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, Number(preview.level) || 0))}%` }}
                />
              </div>
            </div>
          </div>
          <Field label="Nom" htmlFor="t-name" error={errors.name?.message}>
            <Input id="t-name" {...register("name")} aria-invalid={!!errors.name} />
          </Field>
          <Field label="Catégorie" htmlFor="t-cat">
            <Select id="t-cat" {...register("category")}>
              {techCategories.map((c) => (
                <option key={c} value={c}>
                  {labels[c]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={`Niveau : ${preview.level ?? 0} %`} htmlFor="t-level" error={errors.level?.message}>
            <input id="t-level" type="range" min={0} max={100} step={1} className="w-full accent-brand" {...register("level")} />
          </Field>
          <Field label="Nom d'icône (Simple Icons)" htmlFor="t-icon" hint="ex. react, nextdotjs, figma">
            <Input id="t-icon" placeholder="typescript" {...register("icon")} />
          </Field>
          <div>
            <p className="mb-1.5 text-sm font-medium">ou icône personnalisée (prioritaire)</p>
            <Controller
              control={control}
              name="icon_url"
              render={({ field }) => (
                <ImageUpload
                  value={field.value}
                  onChange={field.onChange}
                  folder="icons"
                  aspect="aspect-[3/1]"
                  label="Envoyer une icône (SVG/PNG)"
                />
              )}
            />
          </div>
        </form>
      </Modal>
    </>
  );
}
