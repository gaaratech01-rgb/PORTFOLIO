"use client";

import { getBrowserSupabase } from "./supabase/client";
import { MEDIA_BUCKET } from "./supabase/env";

const MAX_SIZE = 8 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/svg+xml"];

/** Envoie une image dans Supabase Storage (bucket public « media ») et renvoie son URL publique. */
export async function uploadImage(file: File, folder: string): Promise<string> {
  if (!ACCEPTED.includes(file.type)) throw new Error("Format non pris en charge (JPG, PNG, WebP, AVIF, GIF, SVG)");
  if (file.size > MAX_SIZE) throw new Error("Image trop lourde (8 Mo maximum)");
  const supabase = getBrowserSupabase();
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, file, { cacheControl: "31536000", upsert: false, contentType: file.type });
  if (error) throw error;
  return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Supprime un fichier du bucket à partir de son URL publique (silencieux si externe). */
export async function removeImage(url: string | null | undefined) {
  if (!url) return;
  const marker = `/storage/v1/object/public/${MEDIA_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return;
  await getBrowserSupabase()
    .storage.from(MEDIA_BUCKET)
    .remove([url.slice(idx + marker.length)]);
}
