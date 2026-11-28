"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { ProjectRow } from "@/lib/types";
import { db, errorMessage, persistOrder, publish } from "@/lib/admin-api";
import { removeImage } from "@/lib/storage";
import { tr } from "@/lib/utils";
import { useConfirm } from "./ConfirmProvider";
import { SortableList } from "./SortableList";
import { Badge, Button, EmptyState, LoadingBlock, PageHeader } from "./ui";

type Row = Pick<ProjectRow, "id" | "slug" | "title" | "client" | "year" | "category" | "cover_url" | "featured" | "status" | "sort_order">;

export function ProjectsManager() {
  const confirm = useConfirm();
  const [rows, setRows] = useState<Row[] | null>(null);

  const load = async () => {
    const { data, error } = await db()
      .from("projects")
      .select("id, slug, title, client, year, category, cover_url, featured, status, sort_order")
      .order("sort_order")
      .order("created_at", { ascending: false });
    if (error) toast.error(errorMessage(error));
    setRows((data as Row[]) ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const reorder = async (next: Row[]) => {
    const previous = rows;
    setRows(next);
    try {
      await persistOrder(
        "projects",
        next.map((r) => r.id),
      );
      toast.success("Ordre enregistré");
    } catch (e) {
      setRows(previous);
      toast.error(errorMessage(e));
    }
  };

  const toggle = async (row: Row, field: "status" | "featured") => {
    const patch = field === "status" ? { status: row.status === "published" ? "draft" : "published" } : { featured: !row.featured };
    const { error } = await db().from("projects").update(patch).eq("id", row.id);
    if (error) return toast.error(errorMessage(error));
    setRows((r) => r?.map((x) => (x.id === row.id ? ({ ...x, ...patch } as Row) : x)) ?? null);
    toast.success(
      field === "status" ? (patch.status === "published" ? "Projet publié" : "Projet passé en brouillon") : "Mise en avant mise à jour",
    );
    publish();
  };

  const remove = async (row: Row) => {
    const ok = await confirm({
      title: `Supprimer « ${tr(row.title, "fr")} » ?`,
      message: "Le projet, sa galerie et ses liaisons seront définitivement supprimés.",
    });
    if (!ok) return;
    const { data: images } = await db().from("project_images").select("url").eq("project_id", row.id);
    const { error } = await db().from("projects").delete().eq("id", row.id);
    if (error) return toast.error(errorMessage(error));
    await Promise.allSettled([removeImage(row.cover_url), ...(images ?? []).map((i) => removeImage(i.url))]);
    setRows((r) => r?.filter((x) => x.id !== row.id) ?? null);
    toast.success("Projet supprimé");
    publish();
  };

  return (
    <>
      <PageHeader
        title="Projets"
        description="Glissez-déposez pour changer l'ordre d'affichage sur le site."
        actions={
          <Link href="/admin/projects/new">
            <Button>
              <Plus className="h-4 w-4" /> Nouveau projet
            </Button>
          </Link>
        }
      />
      {!rows ? (
        <LoadingBlock />
      ) : rows.length === 0 ? (
        <EmptyState
          title="Aucun projet"
          text="Ajoutez votre premier projet : il apparaîtra dans la section Projets dès sa publication."
          action={
            <Link href="/admin/projects/new">
              <Button>
                <Plus className="h-4 w-4" /> Ajouter un projet
              </Button>
            </Link>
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
              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                {row.cover_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={row.cover_url} alt="" className="h-full w-full object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/projects/${row.id}`} className="truncate font-medium text-night hover:text-brand">
                    {tr(row.title, "fr") || "(sans titre)"}
                  </Link>
                  <Badge tone={row.status === "published" ? "green" : "slate"}>{row.status === "published" ? "Publié" : "Brouillon"}</Badge>
                  {row.featured && <Badge tone="blue">À la une</Badge>}
                </div>
                <p className="truncate text-xs text-slate-500">
                  /{row.slug} {row.client && `· ${row.client}`} {row.year && `· ${row.year}`}{" "}
                  {tr(row.category, "fr") && `· ${tr(row.category, "fr")}`}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => toggle(row, "featured")}
                  className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-amber-500"
                  aria-label="Mettre en avant"
                  title="Mettre en avant"
                >
                  <Star className={row.featured ? "h-4 w-4 fill-amber-400 text-amber-500" : "h-4 w-4"} />
                </button>
                <button
                  type="button"
                  onClick={() => toggle(row, "status")}
                  className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-night"
                  aria-label={row.status === "published" ? "Passer en brouillon" : "Publier"}
                  title={row.status === "published" ? "Passer en brouillon" : "Publier"}
                >
                  {row.status === "published" ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
                <Link
                  href={`/admin/projects/${row.id}`}
                  className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-brand"
                  aria-label="Modifier"
                  title="Modifier"
                >
                  <Pencil className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => remove(row)}
                  className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  aria-label="Supprimer"
                  title="Supprimer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        />
      )}
    </>
  );
}
