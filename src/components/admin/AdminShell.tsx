"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  FolderKanban,
  Inbox,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Settings,
  Code2,
  BriefcaseBusiness,
  X,
} from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { LogoMark } from "@/components/layout/Logo";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/admin/projects", label: "Projets", icon: FolderKanban },
  { href: "/admin/technologies", label: "Langages & technos", icon: Code2 },
  { href: "/admin/services", label: "Services", icon: BriefcaseBusiness },
  { href: "/admin/testimonials", label: "Témoignages", icon: MessageSquareQuote },
  { href: "/admin/messages", label: "Messages", icon: Inbox, badge: "messages" as const },
  { href: "/admin/translations", label: "Traductions", icon: Languages },
  { href: "/admin/settings", label: "Paramètres du site", icon: Settings },
];

export function AdminShell({ children, email, unread }: { children: ReactNode; email: string; unread: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const logout = async () => {
    await getBrowserSupabase().auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  };

  const nav = (
    <nav className="flex flex-1 flex-col gap-1" aria-label="Administration">
      {links.map(({ href, label, icon: Icon, badge }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white",
            )}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="h-4 w-4" />
            <span className="flex-1">{label}</span>
            {badge === "messages" && unread > 0 && (
              <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-white">{unread}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="space-y-1 border-t border-white/10 pt-4">
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white"
      >
        <ExternalLink className="h-4 w-4" /> Voir le site
      </a>
      <button
        type="button"
        onClick={logout}
        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white"
      >
        <LogOut className="h-4 w-4" /> Déconnexion
      </button>
      <p className="truncate px-3 pt-2 text-xs text-slate-500" title={email}>
        {email}
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:pl-64">
      {/* Barre latérale ordinateur */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-6 bg-night px-4 py-6 lg:flex">
        <Link href="/admin" className="flex items-center gap-2.5 px-2 text-white">
          <LogoMark className="h-8 w-8" />
          <span className="font-display text-lg font-bold">
            Gaara<span className="text-brand-light">Tech</span>
          </span>
          <span className="ml-auto rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-slate-300">Admin</span>
        </Link>
        {nav}
        {footer}
      </aside>

      {/* Barre mobile */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-night px-4 py-3 text-white lg:hidden">
        <Link href="/admin" className="flex items-center gap-2">
          <LogoMark className="h-8 w-8" />
          <span className="font-display font-bold">Admin</span>
        </Link>
        <button type="button" onClick={() => setOpen(true)} aria-label="Ouvrir le menu" className="rounded-lg p-2 hover:bg-white/10">
          <Menu className="h-5 w-5" />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-night/60" onClick={() => setOpen(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col gap-6 bg-night px-4 py-6">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer le menu"
              className="self-end rounded-lg p-2 text-white hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
            {nav}
            {footer}
          </aside>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10">{children}</main>
    </div>
  );
}
