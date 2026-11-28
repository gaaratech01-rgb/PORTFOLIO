"use client";

import type { Result } from "./actions/admin";
import { uploadImage as uploadAction } from "./actions/admin";

/** Déballe le résultat d'une server action admin : renvoie les données ou lève une erreur lisible. */
export async function call<T>(promise: Promise<Result<T>>): Promise<T> {
  const res = await promise;
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

export function errorMessage(e: unknown) {
  return e instanceof Error ? e.message : "Une erreur est survenue";
}

const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/svg+xml"];

/** Envoie une image sur le VPS (dossier uploads) et renvoie son URL publique (/uploads/…). */
export async function uploadImage(file: File, folder: string): Promise<string> {
  if (!ACCEPTED.includes(file.type)) throw new Error("Format non pris en charge (JPG, PNG, WebP, AVIF, GIF, SVG)");
  if (file.size > 8 * 1024 * 1024) throw new Error("Image trop lourde (8 Mo maximum)");
  const form = new FormData();
  form.append("file", file);
  form.append("folder", folder);
  return call(uploadAction(form));
}
