"use client";

import { useId, useState } from "react";
import { locales, localeLabels, type Locale } from "@/i18n/routing";
import type { Localized } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FieldError, Input, Label, Textarea } from "./ui";

interface Props {
  label: string;
  value: Localized | undefined;
  onChange: (value: Localized) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

/** Champ traduisible : un onglet par langue (FR / EN / HT), avec indicateur de remplissage. */
export function LocalizedField({ label, value, onChange, multiline, rows = 4, placeholder, error, hint, required }: Props) {
  const [active, setActive] = useState<Locale>("fr");
  const id = useId();
  const v = value ?? {};

  return (
    <div>
      <div className="mb-1.5 flex items-end justify-between gap-3">
        <Label htmlFor={`${id}-${active}`} hint={hint}>
          {label}
          {required && <span className="text-red-500"> *</span>}
        </Label>
        <div role="tablist" aria-label={`Langue — ${label}`} className="flex rounded-lg bg-slate-100 p-0.5">
          {locales.map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={active === l}
              onClick={() => setActive(l)}
              className={cn(
                "relative rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                active === l ? "bg-white text-night shadow-sm" : "text-slate-500 hover:text-night",
              )}
            >
              {localeLabels[l].short}
              <span
                className={cn("absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full", v[l]?.trim() ? "bg-emerald-500" : "bg-slate-300")}
                aria-hidden
              />
            </button>
          ))}
        </div>
      </div>
      {multiline ? (
        <Textarea
          id={`${id}-${active}`}
          rows={rows}
          lang={active}
          value={v[active] ?? ""}
          placeholder={active === "fr" ? placeholder : v.fr || placeholder}
          onChange={(e) => onChange({ ...v, [active]: e.target.value })}
          aria-invalid={!!error && active === "fr"}
        />
      ) : (
        <Input
          id={`${id}-${active}`}
          lang={active}
          value={v[active] ?? ""}
          placeholder={active === "fr" ? placeholder : v.fr || placeholder}
          onChange={(e) => onChange({ ...v, [active]: e.target.value })}
          aria-invalid={!!error && active === "fr"}
        />
      )}
      <FieldError message={error} />
      {active !== "fr" && !v[active]?.trim() && (
        <p className="mt-1 text-xs text-slate-400">Vide : le texte français sera affiché pour cette langue.</p>
      )}
    </div>
  );
}
