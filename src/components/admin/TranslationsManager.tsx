"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Save, Search } from "lucide-react";
import { toast } from "sonner";
import fr from "@/messages/fr.json";
import en from "@/messages/en.json";
import ht from "@/messages/ht.json";
import { locales, localeLabels, type Locale } from "@/i18n/routing";
import type { TranslationRow } from "@/lib/types";
import { db, errorMessage, publish } from "@/lib/admin-api";
import { cn, flatten } from "@/lib/utils";
import { Button, Input, LoadingBlock, PageHeader, Select, Textarea } from "./ui";

const defaults: Record<Locale, Record<string, string>> = { fr: flatten(fr), en: flatten(en), ht: flatten(ht) };
const keys = Object.keys(defaults.fr);
const namespaces = Array.from(new Set(keys.map((k) => k.split(".")[0])));
const nsLabel: Record<string, string> = {
  meta: "SEO par défaut",
  nav: "Navigation",
  preloader: "Préchargeur",
  hero: "Hero",
  marquee: "Bandeau",
  about: "À propos",
  projects: "Projets",
  stack: "Stack",
  services: "Services",
  process: "Méthode",
  testimonials: "Témoignages",
  contact: "Contact",
  footer: "Pied de page",
  whatsapp: "WhatsApp",
  notFound: "Page 404",
};

type Overrides = Record<string, Partial<Record<Locale, string | null>>>;

/**
 * Tous les textes de l'interface publique, modifiables par langue.
 * Les valeurs modifiées sont stockées dans la table `translations` et remplacent les textes par défaut.
 */
export function TranslationsManager() {
  const [locale, setLocale] = useState<Locale>("fr");
  const [ns, setNs] = useState("hero");
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState<Overrides | null>(null);
  const [draft, setDraft] = useState<Overrides>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await db().from("translations").select("key, fr, en, ht");
      if (error) toast.error(errorMessage(error));
      const map: Overrides = {};
      ((data as TranslationRow[]) ?? []).forEach((r) => (map[r.key] = { fr: r.fr, en: r.en, ht: r.ht }));
      setSaved(map);
    })();
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return keys.filter((k) =>
      q
        ? k.toLowerCase().includes(q) || locales.some((l) => (saved?.[k]?.[l] ?? defaults[l][k] ?? "").toLowerCase().includes(q))
        : k.startsWith(`${ns}.`),
    );
  }, [ns, query, saved]);

  const valueOf = (key: string, l: Locale) => {
    if (draft[key] && l in draft[key]) return draft[key][l] ?? "";
    return saved?.[key]?.[l] ?? "";
  };
  const dirtyKeys = Object.keys(draft);

  const save = async () => {
    setSaving(true);
    const rows = dirtyKeys.map((key) => {
      const merged = { ...saved?.[key], ...draft[key] };
      const clean = (v?: string | null) => (v && v.trim() ? v : null);
      return { key, fr: clean(merged.fr), en: clean(merged.en), ht: clean(merged.ht) };
    });
    const toDelete = rows.filter((r) => !r.fr && !r.en && !r.ht).map((r) => r.key);
    const toUpsert = rows.filter((r) => r.fr || r.en || r.ht);
    try {
      if (toUpsert.length) {
        const { error } = await db().from("translations").upsert(toUpsert);
        if (error) throw error;
      }
      if (toDelete.length) {
        const { error } = await db().from("translations").delete().in("key", toDelete);
        if (error) throw error;
      }
      setSaved((s) => {
        const next = { ...s };
        toUpsert.forEach((r) => (next[r.key] = { fr: r.fr, en: r.en, ht: r.ht }));
        toDelete.forEach((k) => delete next[k]);
        return next;
      });
      setDraft({});
      await publish();
      toast.success(`${rows.length} texte(s) enregistré(s)`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (!saved) return <LoadingBlock />;

  return (
    <>
      <PageHeader
        title="Traductions"
        description="Modifiez n'importe quel texte du site en français, anglais et créole. Laissez vide pour garder le texte par défaut. Astuce : *mot* = mot mis en valeur en italique."
        actions={
          <Button onClick={save} loading={saving} disabled={!dirtyKeys.length}>
            <Save className="h-4 w-4" /> Enregistrer {dirtyKeys.length > 0 && `(${dirtyKeys.length})`}
          </Button>
        }
      />

      <div className="sticky top-14 z-20 -mx-4 mb-4 flex flex-col gap-3 bg-slate-50/95 px-4 py-3 backdrop-blur md:flex-row md:items-center lg:top-0">
        <div role="tablist" aria-label="Langue" className="flex rounded-lg bg-white p-1 ring-1 ring-slate-200">
          {locales.map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={locale === l}
              onClick={() => setLocale(l)}
              className={cn(
                "rounded-md px-4 py-1.5 text-sm font-semibold transition",
                locale === l ? "bg-brand text-white" : "text-slate-600 hover:text-night",
              )}
            >
              {localeLabels[l].long}
            </button>
          ))}
        </div>
        <Select
          aria-label="Section"
          value={ns}
          onChange={(e) => {
            setNs(e.target.value);
            setQuery("");
          }}
          className="md:w-56"
        >
          {namespaces.map((n) => (
            <option key={n} value={n}>
              {nsLabel[n] ?? n}
            </option>
          ))}
        </Select>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher dans tous les textes…"
            className="pl-9"
            aria-label="Rechercher"
          />
        </div>
      </div>

      <ul className="space-y-2">
        {visible.map((key) => {
          const def = defaults[locale][key] ?? "";
          const value = valueOf(key, locale);
          const overridden = Boolean(value.trim());
          const long = def.length > 80;
          const set = (v: string) => setDraft((d) => ({ ...d, [key]: { ...d[key], [locale]: v } }));
          return (
            <li
              key={key}
              className={cn(
                "rounded-xl bg-white p-4 shadow-sm ring-1",
                draft[key] ? "ring-amber-300" : overridden ? "ring-brand/30" : "ring-slate-200",
              )}
            >
              <div className="mb-2 flex items-center justify-between gap-3">
                <code className="truncate text-xs text-slate-500">{key}</code>
                <div className="flex items-center gap-2">
                  {overridden && <span className="text-[11px] font-medium text-brand">Personnalisé</span>}
                  {overridden && (
                    <button
                      type="button"
                      onClick={() => set("")}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-night"
                      title="Revenir au texte par défaut"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Défaut
                    </button>
                  )}
                </div>
              </div>
              {long ? (
                <Textarea lang={locale} rows={3} value={value} placeholder={def} onChange={(e) => set(e.target.value)} aria-label={key} />
              ) : (
                <Input lang={locale} value={value} placeholder={def} onChange={(e) => set(e.target.value)} aria-label={key} />
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
