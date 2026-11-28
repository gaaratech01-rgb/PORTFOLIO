import type { Metadata } from "next";
import { Suspense } from "react";
import { isDbConfigured } from "@/lib/db";
import { LoginForm } from "@/components/admin/LoginForm";
import { LogoMark } from "@/components/layout/Logo";

export const metadata: Metadata = { title: "Connexion" };

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-night p-4">
      <div
        aria-hidden
        className="absolute -top-1/3 left-1/2 h-[80vmax] w-[80vmax] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.35),transparent_60%)]"
      />
      <div className="relative w-full max-w-sm rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-8 flex items-center gap-3">
          <LogoMark className="h-10 w-10" />
          <div>
            <p className="font-display text-lg font-bold text-night">
              Gaara<span className="text-brand">Tech</span>
            </p>
            <p className="text-xs text-slate-500">Espace administrateur</p>
          </div>
        </div>
        {isDbConfigured && process.env.AUTH_SECRET ? (
          <Suspense>
            <LoginForm />
          </Suspense>
        ) : (
          <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
            La base de données n&apos;est pas configurée. Renseignez <code>DATABASE_URL</code> et <code>AUTH_SECRET</code> dans{" "}
            <code>.env</code> (voir le README), puis redémarrez le serveur.
          </div>
        )}
      </div>
    </div>
  );
}
