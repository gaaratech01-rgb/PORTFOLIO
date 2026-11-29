"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { WhatsAppIcon } from "@/components/ui/Icons";
import { cn, whatsappLink } from "@/lib/utils";
import { useAppStore } from "@/lib/store";

/** Bouton WhatsApp flottant, présent sur toutes les pages publiques. */
export function WhatsAppFloat({ number }: { number: string }) {
  const t = useTranslations("whatsapp");
  const introDone = useAppStore((s) => s.introDone);
  const menuOpen = useAppStore((s) => s.menuOpen);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!introDone) return;
    const id = window.setTimeout(() => setShown(true), 1600);
    return () => window.clearTimeout(id);
  }, [introDone]);

  return (
    <a
      href={whatsappLink(number, t("prefill"))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("float")}
      data-cursor="hover"
      className={cn(
        "group fixed bottom-[max(1.25rem,calc(env(safe-area-inset-bottom)+0.5rem))] right-[max(1.25rem,env(safe-area-inset-right))] z-[800] flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-night-950 shadow-[0_10px_40px_-10px_rgba(37,211,102,0.8)] transition-all duration-700 ease-expo md:bottom-8 md:right-8 md:h-16 md:w-16",
        shown && !menuOpen ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none translate-y-6 scale-75 opacity-0",
      )}
    >
      <span aria-hidden className="absolute inset-0 rounded-full bg-[#25D366] motion-safe:animate-pulse-ring" />
      <WhatsAppIcon className="relative h-7 w-7 transition-transform duration-500 ease-expo group-hover:rotate-[-12deg] group-hover:scale-110" />
      <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-full bg-night-950 px-4 py-2 font-display text-sm text-paper opacity-0 transition-all duration-500 ease-expo group-hover:opacity-100 md:block md:translate-x-2 md:group-hover:translate-x-0">
        {t("float")}
      </span>
    </a>
  );
}
