"use client";

import { useEffect, useState } from "react";
import { Controller, useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarCheck,
  Camera,
  ChartColumn,
  Code,
  Eye,
  EyeOff,
  Gauge,
  Globe,
  GraduationCap,
  Languages,
  LayoutDashboard,
  Mail,
  Megaphone,
  Palette,
  PenTool,
  Pencil,
  Plus,
  Rocket,
  Search,
  Server,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Store,
  Trash2,
  Utensils,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { serviceSchema, type ServiceFormValues } from "@/lib/admin-schemas";
import { db, errorMessage, persistOrder, publish } from "@/lib/admin-api";
import type { ServiceRow } from "@/lib/types";
import { cn, formatPrice, tr } from "@/lib/utils";
import { useConfirm } from "./ConfirmProvider";
import { Modal } from "./Modal";
import { SortableList } from "./SortableList";
import { LocalizedField } from "./LocalizedField";
import { Badge, Button, EmptyState, Field, Input, LoadingBlock, PageHeader, Switch } from "./ui";

/** Icônes proposées (rendues côté serveur sur le site public par leur nom). */
export const serviceIcons: Record<string, LucideIcon> = {
  Globe,
  ShoppingBag,
  Rocket,
  LayoutDashboard,
  Sparkles,
  ShieldCheck,
  Smartphone,
  Palette,
  Search,
  PenTool,
  Code,
  Server,
  Megaphone,
  Camera,
  ChartColumn,
  Wrench,
  Zap,
  Store,
  Mail,
  Gauge,
  Languages,
  CalendarCheck,
  GraduationCap,
  Utensils,
};

const Icon = ({ name, className }: { name?: string | null; className?: string }) => {
  const C = (name && serviceIcons[name]) || Sparkles;
  return <C className={className} />;
};

export function ServicesManager() {
  const confirm = useConfirm();
  const [rows, setRows] = useState<ServiceRow[] | null>(null);
  const [editing, setEditing] = useState<ServiceRow | "new" | null>(null);
  const form = useForm<ServiceFormValues>({ resolver: zodResolver(serviceSchema) as Resolver<ServiceFormValues> });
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
    const { data, error } = await db().from("services").select("*").order("sort_order");
    if (error) toast.error(errorMessage(error));
    setRows((data as ServiceRow[]) ?? []);
  };
  useEffect(() => {
    load();
  }, []);

  const open = (row: ServiceRow | "new") => {
    setEditing(row);
    reset(
      row === "new"
        ? {
            title: { fr: "", en: "", ht: "" },
            description: { fr: "", en: "", ht: "" },
            price_from: null,
            currency: "USD",
            icon: "Globe",
            published: true,
          }
        : {
            title: { fr: "", en: "", ht: "", ...row.title },
            description: { fr: "", en: "", ht: "", ...row.description },
            price_from: row.price_from,
            currency: row.currency,
            icon: row.icon ?? "Globe",
            published: row.published,
          },
    );
  };

  const onSubmit = async (values: ServiceFormValues) => {
    const payload = { ...values, currency: values.currency.toUpperCase() };
    const supabase = db();
    const { error } =
      editing === "new"
        ? await supabase.from("services").insert({ ...payload, sort_order: (rows?.length ?? 0) + 1 })
        : await supabase
            .from("services")
            .update(payload)
            .eq("id", (editing as ServiceRow).id);
    if (error) return toast.error(errorMessage(error));
    toast.success(editing === "new" ? "Service ajouté" : "Service mis à jour");
    setEditing(null);
    load();
    publish();
  };

  const togglePublished = async (row: ServiceRow) => {
    const { error } = await db().from("services").update({ published: !row.published }).eq("id", row.id);
    if (error) return toast.error(errorMessage(error));
    setRows((r) => r?.map((x) => (x.id === row.id ? { ...x, published: !x.published } : x)) ?? null);
    toast.success(row.published ? "Service masqué" : "Service publié");
    publish();
  };

  const remove = async (row: ServiceRow) => {
    if (!(await confirm({ title: `Supprimer « ${tr(row.title, "fr")} » ?` }))) return;
    const { error } = await db().from("services").delete().eq("id", row.id);
    if (error) return toast.error(errorMessage(error));
    setRows((r) => r?.filter((x) => x.id !== row.id) ?? null);
    toast.success("Service supprimé");
    publish();
  };

  const reorder = async (next: ServiceRow[]) => {
    const prev = rows;
    setRows(next);
    try {
      await persistOrder(
        "services",
        next.map((r) => r.id),
      );
    } catch (e) {
      setRows(prev);
      toast.error(errorMessage(e));
    }
  };

  const price = (p: number | null | undefined, currency: string) =>
    p === null || p === undefined || Number.isNaN(Number(p))
      ? "Sur devis"
      : `À partir de ${formatPrice(Number(p), currency || "USD", "fr")}`;

  return (
    <>
      <PageHeader
        title="Services"
        description="Liste des services (et bandeau défilant) affichés sur la page d'accueil."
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
          title="Aucun service"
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
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-brand">
                <Icon name={row.icon} className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate font-medium text-night">{tr(row.title, "fr")}</p>
                  {!row.published && <Badge>Masqué</Badge>}
                </div>
                <p className="truncate text-xs text-slate-500">
                  {price(row.price_from, row.currency)} · {tr(row.description, "fr")}
                </p>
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
        title={editing === "new" ? "Nouveau service" : "Modifier le service"}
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
          {/* Aperçu en direct de la ligne */}
          <div className="group relative overflow-hidden rounded-xl bg-brand p-4 text-white">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Icon name={v.icon} className="h-5 w-5" />
                <p className="font-display text-xl font-bold">{tr(v.title, "fr") || "Titre du service"}</p>
              </div>
              <p className="text-right text-sm font-semibold">{price(v.price_from as number | null, v.currency)}</p>
            </div>
            <p className="mt-2 text-sm text-white/80">{tr(v.description, "fr") || "Description…"}</p>
          </div>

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
              />
            )}
          />
          <Controller
            control={control}
            name="description"
            render={({ field }) => <LocalizedField label="Description" multiline rows={3} value={field.value} onChange={field.onChange} />}
          />
          <div className="grid grid-cols-2 gap-4">
            <Field label="Prix « à partir de »" htmlFor="s-price" hint="vide = sur devis" error={errors.price_from?.message}>
              <Input id="s-price" type="number" min={0} step="1" inputMode="decimal" {...register("price_from")} />
            </Field>
            <Field label="Devise" htmlFor="s-cur" error={errors.currency?.message}>
              <Input id="s-cur" maxLength={3} className="uppercase" {...register("currency")} />
            </Field>
          </div>
          <Controller
            control={control}
            name="icon"
            render={({ field }) => (
              <div>
                <p className="mb-1.5 text-sm font-medium">Icône</p>
                <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
                  {Object.entries(serviceIcons).map(([name, C]) => (
                    <button
                      key={name}
                      type="button"
                      title={name}
                      aria-label={name}
                      aria-pressed={field.value === name}
                      onClick={() => field.onChange(name)}
                      className={cn(
                        "flex aspect-square items-center justify-center rounded-lg ring-1 transition",
                        field.value === name
                          ? "bg-brand text-white ring-brand"
                          : "bg-white text-slate-600 ring-slate-200 hover:ring-slate-400",
                      )}
                    >
                      <C className="h-5 w-5" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          />
          <Controller
            control={control}
            name="published"
            render={({ field }) => (
              <Switch id="s-pub" checked={field.value} onChange={field.onChange} label="Publié" description="Visible sur le site" />
            )}
          />
        </form>
      </Modal>
    </>
  );
}
