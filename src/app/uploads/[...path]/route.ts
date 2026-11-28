import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { MIME_EXT, resolveUpload } from "@/lib/uploads";

const TYPES = Object.fromEntries(Object.entries(MIME_EXT).map(([mime, ext]) => [ext, mime]));
TYPES.jpeg = "image/jpeg";

/**
 * Sert les images envoyées depuis l'admin. En production, Nginx les sert directement
 * (location /uploads/) ; cette route sert de repli et alimente l'optimiseur next/image.
 */
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await params;
  const file = resolveUpload(`/uploads/${parts.map(encodeURIComponent).join("/")}`);
  if (!file) return new Response("Not found", { status: 404 });
  try {
    const info = await stat(file);
    if (!info.isFile()) return new Response("Not found", { status: 404 });
    const ext = path.extname(file).slice(1).toLowerCase();
    return new Response(new Uint8Array(await readFile(file)), {
      headers: {
        "Content-Type": TYPES[ext] ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        ...(ext === "svg" ? { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox" } : {}),
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
