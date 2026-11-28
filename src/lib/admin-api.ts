"use client";

import { toast } from "sonner";
import { getBrowserSupabase } from "./supabase/client";
import { revalidateSite } from "./actions/admin";

export const db = () => getBrowserSupabase();

/** Régénère le site public ; une erreur ici n'annule pas l'enregistrement. */
export async function publish() {
  try {
    await revalidateSite();
  } catch {
    toast.warning("Enregistré, mais le site public se mettra à jour d'ici quelques minutes.");
  }
}

/** Enregistre un nouvel ordre (sort_order = position). */
export async function persistOrder(table: string, ids: string[]) {
  const supabase = db();
  const results = await Promise.all(
    ids.map((id, i) =>
      supabase
        .from(table)
        .update({ sort_order: i + 1 })
        .eq("id", id),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw failed.error;
  await publish();
}

export function errorMessage(e: unknown) {
  if (e && typeof e === "object" && "message" in e) {
    const msg = String((e as { message: string }).message);
    if (msg.includes("duplicate key") && msg.includes("slug")) return "Ce slug est déjà utilisé par un autre projet.";
    if (msg.includes("row-level security")) return "Action refusée : votre compte n'est pas administrateur.";
    return msg;
  }
  return "Une erreur est survenue";
}
