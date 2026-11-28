import type { Metadata } from "next";
import Link from "next/link";
import { Eye, FolderKanban, Inbox, MessageSquareQuote } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import { Badge, Card, PageHeader } from "@/components/admin/ui";
import type { MessageRow } from "@/lib/types";

export const metadata: Metadata = { title: "Tableau de bord" };

export default async function Dashboard() {
  const supabase = await createServerSupabase();
  const since = (days: number) => new Date(Date.now() - days * 864e5).toISOString();
  const head = { count: "exact" as const, head: true };

  const [projects, published, unread, visits, visits7, visits30, testimonials, recent] = await Promise.all([
    supabase.from("projects").select("id", head),
    supabase.from("projects").select("id", head).eq("status", "published"),
    supabase.from("messages").select("id", head).eq("status", "new"),
    supabase.from("page_views").select("id", head),
    supabase.from("page_views").select("id", head).gte("created_at", since(7)),
    supabase.from("page_views").select("id", head).gte("created_at", since(30)),
    supabase.from("testimonials").select("id", head).eq("published", true),
    supabase.from("messages").select("*").order("created_at", { ascending: false }).limit(5),
  ]);

  const stats = [
    { label: "Projets", value: projects.count ?? 0, sub: `${published.count ?? 0} publiés`, icon: FolderKanban, href: "/admin/projects" },
    {
      label: "Messages non lus",
      value: unread.count ?? 0,
      sub: "à traiter",
      icon: Inbox,
      href: "/admin/messages",
      highlight: (unread.count ?? 0) > 0,
    },
    { label: "Visites", value: visits.count ?? 0, sub: `${visits7.count ?? 0} sur 7 j · ${visits30.count ?? 0} sur 30 j`, icon: Eye },
    {
      label: "Témoignages publiés",
      value: testimonials.count ?? 0,
      sub: "avis clients",
      icon: MessageSquareQuote,
      href: "/admin/testimonials",
    },
  ];

  return (
    <>
      <PageHeader title="Tableau de bord" description="Vue d'ensemble de votre portfolio." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => {
          const body = (
            <div
              className={`h-full rounded-xl p-5 shadow-sm ring-1 transition ${s.highlight ? "bg-brand text-white ring-brand" : "bg-white ring-slate-200 hover:ring-slate-300"}`}
            >
              <div className="flex items-center justify-between">
                <p className={`text-sm font-medium ${s.highlight ? "text-white/80" : "text-slate-500"}`}>{s.label}</p>
                <s.icon className={`h-5 w-5 ${s.highlight ? "text-white/80" : "text-slate-400"}`} />
              </div>
              <p className="mt-3 font-display text-4xl font-bold tabular-nums">{s.value}</p>
              <p className={`mt-1 text-xs ${s.highlight ? "text-white/80" : "text-slate-500"}`}>{s.sub}</p>
            </div>
          );
          return s.href ? (
            <Link key={s.label} href={s.href}>
              {body}
            </Link>
          ) : (
            <div key={s.label}>{body}</div>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card
          title="Derniers messages"
          className="lg:col-span-2"
          actions={
            <Link href="/admin/messages" className="text-sm font-medium text-brand">
              Tout voir
            </Link>
          }
        >
          {(recent.data as MessageRow[] | null)?.length ? (
            <ul className="divide-y divide-slate-100">
              {(recent.data as MessageRow[]).map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="font-medium text-night">{m.name}</p>
                    <p className="truncate text-sm text-slate-500">{m.message}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge tone={m.status === "new" ? "blue" : m.status === "in_progress" ? "amber" : "green"}>
                      {m.status === "new" ? "Nouveau" : m.status === "in_progress" ? "En cours" : "Traité"}
                    </Badge>
                    <p className="mt-1 text-xs text-slate-400">{new Date(m.created_at).toLocaleDateString("fr-FR")}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Aucun message pour le moment.</p>
          )}
        </Card>
        <Card title="Actions rapides">
          <div className="grid gap-2">
            {[
              ["/admin/projects/new", "Ajouter un projet"],
              ["/admin/testimonials", "Ajouter un témoignage"],
              ["/admin/settings", "Modifier le hero et le SEO"],
              ["/admin/translations", "Traduire les textes du site"],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-night ring-1 ring-slate-200 transition hover:bg-slate-50 hover:ring-slate-300"
              >
                {label} →
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
