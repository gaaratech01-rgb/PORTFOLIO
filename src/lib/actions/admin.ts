"use server";

import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";

async function assertAdmin() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Non authentifié");
  const { data, error } = await supabase.rpc("is_admin");
  if (error || !data) throw new Error("Accès refusé");
  return supabase;
}

/** Régénère les pages publiques (ISR) après une modification dans l'admin. */
export async function revalidateSite() {
  await assertAdmin();
  revalidatePath("/", "layout");
  return { ok: true };
}
