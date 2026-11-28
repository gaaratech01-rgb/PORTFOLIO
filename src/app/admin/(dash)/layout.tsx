import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured) redirect("/admin/login");
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
          <h1 className="font-display text-xl font-bold text-night">Accès refusé</h1>
          <p className="mt-2 text-sm text-slate-600">
            Le compte <strong>{user.email}</strong> n&apos;est pas administrateur. Ajoutez-le à la table{" "}
            <code className="rounded bg-slate-100 px-1">admin_users</code> (voir supabase/schema.sql).
          </p>
          <form action="/admin/logout" method="post" className="mt-6">
            <button className="rounded-lg bg-night px-4 py-2 text-sm font-medium text-white">Se déconnecter</button>
          </form>
        </div>
      </div>
    );
  }

  const { count } = await supabase.from("messages").select("id", { count: "exact", head: true }).eq("status", "new");

  return (
    <AdminShell email={user.email ?? ""} unread={count ?? 0}>
      {children}
    </AdminShell>
  );
}
