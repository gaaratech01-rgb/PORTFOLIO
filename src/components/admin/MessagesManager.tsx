"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import fr from "@/messages/fr.json";
import { deleteRow, listRows, patchRow } from "@/lib/actions/admin";
import { call, errorMessage } from "@/lib/admin-client";
import type { MessageRow, MessageStatus } from "@/lib/types";
import { cn, whatsappLink } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/ui/Icons";
import { useConfirm } from "./ConfirmProvider";
import { Badge, EmptyState, LoadingBlock, PageHeader, Select } from "./ui";

const statusLabel: Record<MessageStatus, string> = { new: "Nouveau", in_progress: "En cours", done: "Traité" };
const statusTone = { new: "blue", in_progress: "amber", done: "green" } as const;
const types = fr.contact.form.types as Record<string, string>;
const budgets = fr.contact.form.budgets as Record<string, string>;
const localeFlag = { fr: "FR", en: "EN", ht: "HT" };

export function MessagesManager() {
  const router = useRouter();
  const confirm = useConfirm();
  const [rows, setRows] = useState<MessageRow[] | null>(null);
  const [filter, setFilter] = useState<MessageStatus | "all">("all");
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setRows(await call(listRows("messages")));
      } catch (e) {
        toast.error(errorMessage(e));
        setRows([]);
      }
    })();
  }, []);

  const counts = useMemo(() => {
    const c = { all: rows?.length ?? 0, new: 0, in_progress: 0, done: 0 };
    rows?.forEach((r) => c[r.status]++);
    return c;
  }, [rows]);

  const setStatus = async (row: MessageRow, status: MessageStatus) => {
    try {
      await call(patchRow("messages", row.id, { status }));
    } catch (e) {
      return toast.error(errorMessage(e));
    }
    setRows((r) => r?.map((x) => (x.id === row.id ? { ...x, status } : x)) ?? null);
    toast.success(`Statut : ${statusLabel[status]}`);
    router.refresh(); // met à jour le compteur de la barre latérale
  };

  const remove = async (row: MessageRow) => {
    if (!(await confirm({ title: `Supprimer le message de ${row.name} ?` }))) return;
    try {
      await call(deleteRow("messages", row.id));
    } catch (e) {
      return toast.error(errorMessage(e));
    }
    setRows((r) => r?.filter((x) => x.id !== row.id) ?? null);
    toast.success("Message supprimé");
    router.refresh();
  };

  const openMessage = (row: MessageRow) => {
    setOpenId(openId === row.id ? null : row.id);
    if (row.status === "new") setStatus(row, "in_progress");
  };

  const reply = (row: MessageRow) => {
    const greet =
      row.locale === "en"
        ? `Hello ${row.name}, thank you for your message to GaaraTech!`
        : row.locale === "ht"
          ? `Bonjou ${row.name}, mèsi pou mesaj ou voye bay GaaraTech !`
          : `Bonjour ${row.name}, merci pour votre message à GaaraTech !`;
    return whatsappLink(row.phone, greet);
  };

  const list = rows?.filter((r) => filter === "all" || r.status === filter) ?? [];

  return (
    <>
      <PageHeader title="Messages" description="Demandes reçues via le formulaire de contact." />
      <div className="mb-4 flex flex-wrap gap-2">
        {(["all", "new", "in_progress", "done"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition",
              filter === f ? "bg-night text-white ring-night" : "bg-white text-slate-600 ring-slate-200 hover:ring-slate-400",
            )}
          >
            {f === "all" ? "Tous" : statusLabel[f]} <span className="ml-1 opacity-60">{counts[f]}</span>
          </button>
        ))}
      </div>

      {!rows ? (
        <LoadingBlock />
      ) : list.length === 0 ? (
        <EmptyState
          title="Aucun message"
          text={filter === "all" ? "Les demandes envoyées depuis le site apparaîtront ici." : "Aucun message avec ce statut."}
        />
      ) : (
        <ul className="space-y-2">
          {list.map((row) => {
            const open = openId === row.id;
            return (
              <li
                key={row.id}
                className={cn(
                  "overflow-hidden rounded-xl bg-white shadow-sm ring-1",
                  row.status === "new" ? "ring-brand/40" : "ring-slate-200",
                )}
              >
                <button
                  type="button"
                  onClick={() => openMessage(row)}
                  aria-expanded={open}
                  className="flex w-full items-start gap-4 p-4 text-left hover:bg-slate-50"
                >
                  <span
                    className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", row.status === "new" ? "bg-brand" : "bg-transparent")}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={cn("text-night", row.status === "new" ? "font-semibold" : "font-medium")}>{row.name}</p>
                      <Badge tone={statusTone[row.status]}>{statusLabel[row.status]}</Badge>
                      <Badge>{types[row.project_type] ?? row.project_type}</Badge>
                      <Badge>{budgets[row.budget] ?? row.budget}</Badge>
                    </div>
                    <p className={cn("mt-1 text-sm text-slate-600", !open && "truncate")}>{row.message}</p>
                  </div>
                  <time className="shrink-0 text-xs text-slate-400" dateTime={row.created_at}>
                    {new Date(row.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}
                  </time>
                </button>
                {open && (
                  <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-sm text-slate-600">
                      <a
                        href={`tel:${row.phone.replace(/[^\d+]/g, "")}`}
                        className="inline-flex items-center gap-1.5 font-medium text-night hover:text-brand"
                      >
                        <Phone className="h-4 w-4" /> {row.phone}
                      </a>
                      <span className="ml-3 text-xs text-slate-400">Langue : {localeFlag[row.locale] ?? row.locale}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        aria-label="Statut"
                        value={row.status}
                        onChange={(e) => setStatus(row, e.target.value as MessageStatus)}
                        className="h-9 w-auto py-1.5"
                      >
                        {Object.entries(statusLabel).map(([k, l]) => (
                          <option key={k} value={k}>
                            {l}
                          </option>
                        ))}
                      </Select>
                      <a
                        href={reply(row)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#25D366] px-3 text-sm font-semibold text-night hover:brightness-95"
                      >
                        <WhatsAppIcon className="h-4 w-4" /> Répondre sur WhatsApp
                      </a>
                      <button
                        type="button"
                        onClick={() => remove(row)}
                        className="inline-flex h-9 items-center rounded-lg px-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
