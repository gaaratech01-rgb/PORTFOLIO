"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { uploadImage } from "@/lib/admin-client";
import { SortableList } from "./SortableList";

type Img = { url: string; alt?: string | null };

/** Galerie : envoi multiple, réordonnancement par glisser-déposer, texte alternatif. */
export function GalleryField({ value, onChange, folder }: { value: Img[]; onChange: (v: Img[]) => void; folder: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);

  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files);
    setBusy(list.length);
    const uploaded: Img[] = [];
    for (const file of list) {
      try {
        uploaded.push({ url: await uploadImage(file, folder), alt: "" });
      } catch (e) {
        toast.error(`${file.name} : ${e instanceof Error ? e.message : "échec"}`);
      }
      setBusy((b) => b - 1);
    }
    if (uploaded.length) {
      onChange([...value, ...uploaded]);
      toast.success(`${uploaded.length} image(s) ajoutée(s)`);
    }
    if (input.current) input.current.value = "";
  };

  return (
    <div>
      <SortableList
        grid
        items={value.map((img) => ({ ...img, id: img.url }))}
        onReorder={(items) => onChange(items.map(({ url, alt }) => ({ url, alt })))}
        className="grid grid-cols-2 gap-3 sm:grid-cols-3"
        renderItem={(img, handle) => (
          <div className="overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
            <div className="relative aspect-[4/3] bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt="" className="h-full w-full object-cover" />
              <div className="absolute left-1 top-1 rounded-md bg-white/90">{handle}</div>
              <button
                type="button"
                onClick={() => onChange(value.filter((v) => v.url !== img.url))}
                className="absolute right-1 top-1 rounded-md bg-white/90 p-1.5 text-red-600 hover:bg-white"
                aria-label="Retirer l'image"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <input
              value={img.alt ?? ""}
              onChange={(e) => onChange(value.map((v) => (v.url === img.url ? { ...v, alt: e.target.value } : v)))}
              placeholder="Texte alternatif"
              className="w-full border-0 border-t border-slate-100 px-2 py-1.5 text-xs focus:ring-1 focus:ring-brand"
              aria-label="Texte alternatif de l'image"
            />
          </div>
        )}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy > 0}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white py-6 text-sm text-slate-500 hover:border-brand hover:text-brand disabled:opacity-60"
      >
        {busy > 0 ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
        {busy > 0 ? `Envoi de ${busy} image(s)…` : "Ajouter des images à la galerie"}
      </button>
      <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(e) => add(e.target.files)} />
    </div>
  );
}
