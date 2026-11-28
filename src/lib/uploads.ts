import "server-only";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

/** Dossier des images envoyées depuis l'admin (hors du dossier de build). */
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"));
export const UPLOAD_URL_PREFIX = "/uploads/";

export const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};
export const MAX_UPLOAD = 8 * 1024 * 1024;

const FOLDERS = new Set(["projects", "projects/gallery", "icons", "testimonials", "site"]);

export async function saveUpload(file: File, folder: string): Promise<string> {
  const ext = MIME_EXT[file.type];
  if (!ext) throw new Error("Format non pris en charge (JPG, PNG, WebP, AVIF, GIF, SVG)");
  if (file.size > MAX_UPLOAD) throw new Error("Image trop lourde (8 Mo maximum)");
  const safeFolder = FOLDERS.has(folder) ? folder : "misc";
  const dir = path.join(UPLOAD_DIR, safeFolder);
  await mkdir(dir, { recursive: true });
  const name = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return `${UPLOAD_URL_PREFIX}${safeFolder}/${name}`;
}

/** Résout une URL /uploads/… vers un chemin disque, en refusant toute sortie du dossier. */
export function resolveUpload(url: string): string | null {
  if (!url.startsWith(UPLOAD_URL_PREFIX)) return null;
  const full = path.resolve(UPLOAD_DIR, decodeURIComponent(url.slice(UPLOAD_URL_PREFIX.length)));
  return full.startsWith(UPLOAD_DIR + path.sep) ? full : null;
}

export async function deleteUpload(url: string | null | undefined) {
  const file = url ? resolveUpload(url) : null;
  if (file) await unlink(file).catch(() => {});
}
