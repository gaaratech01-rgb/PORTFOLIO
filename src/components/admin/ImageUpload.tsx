"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { uploadImage } from "@/lib/admin-client";
import { cn } from "@/lib/utils";

interface Props {
  value: string | null | undefined;
  onChange: (url: string | null) => void;
  folder: string;
  label?: string;
  aspect?: string;
  className?: string;
}

/** Upload d'une image unique vers Supabase Storage, avec glisser-déposer et aperçu. */
export function ImageUpload({ value, onChange, folder, label = "Choisir une image", aspect = "aspect-video", className }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);

  const handle = async (file?: File | null) => {
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadImage(file, folder);
      onChange(url);
      toast.success("Image envoyée");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Échec de l'envoi");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className={className}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          handle(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "group relative overflow-hidden rounded-xl bg-slate-100 ring-1 ring-inset ring-slate-200 transition",
          aspect,
          drag && "ring-2 ring-brand",
        )}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-slate-500 hover:text-brand"
          >
            <ImagePlus className="h-7 w-7" />
            {label}
            <span className="text-xs text-slate-400">ou glissez-déposez ici</span>
          </button>
        )}
        {value && (
          <div className="absolute inset-x-2 bottom-2 flex justify-end gap-2 opacity-100 transition md:opacity-0 md:group-hover:opacity-100">
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-medium text-night shadow"
            >
              <Upload className="h-3.5 w-3.5" /> Remplacer
            </button>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-medium text-red-600 shadow"
            >
              <Trash2 className="h-3.5 w-3.5" /> Retirer
            </button>
          </div>
        )}
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70">
            <Loader2 className="h-6 w-6 animate-spin text-brand" />
          </div>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => handle(e.target.files?.[0])} />
    </div>
  );
}
