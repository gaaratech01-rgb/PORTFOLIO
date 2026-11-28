"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { formatWhatsapp, whatsappLink } from "@/lib/utils";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { AnimatedHeading } from "@/components/ui/AnimatedHeading";
import { ArrowIcon, WhatsAppIcon } from "@/components/ui/Icons";

function FormSkeleton() {
  return (
    <div aria-hidden className="space-y-10">
      <div className="grid gap-10 md:grid-cols-2">
        <div className="h-[74px] border-b border-theme-fg/20" />
        <div className="h-[74px] border-b border-theme-fg/20" />
      </div>
      <div className="h-24 rounded-2xl bg-theme-fg/[0.03]" />
      <div className="h-24 rounded-2xl bg-theme-fg/[0.03]" />
      <div className="h-32 border-b border-theme-fg/20" />
      <div className="h-14 w-56 rounded-full bg-brand/40 md:h-16" />
    </div>
  );
}

// RHF + Zod ne sont téléchargés qu'à l'approche de la section (allège le chargement initial)
const ContactForm = dynamic(() => import("./ContactForm"), { ssr: false, loading: FormSkeleton });

export function Contact({ whatsapp, email }: { whatsapp: string; email: string }) {
  const t = useTranslations("contact");
  const tw = useTranslations("whatsapp");
  const formZone = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = formZone.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "900px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="contact" data-theme="dark" className="section-y relative overflow-hidden" aria-labelledby="contact-title">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-[15vw] bottom-0 h-[50vw] w-[50vw] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.25),transparent_65%)]"
      />
      <div className="container-x relative">
        <SectionLabel index="07" className="mb-8">
          {t("label")}
        </SectionLabel>
        <div id="contact-title">
          <AnimatedHeading as="h2" text={t("title")} className="font-display text-huge font-bold" />
        </div>

        <div className="mt-16 grid gap-16 lg:mt-24 lg:grid-cols-12">
          <aside className="lg:col-span-4">
            <p className="max-w-sm text-lg text-theme-fg/75">{t("subtitle")}</p>
            <p className="mb-5 mt-12 font-display text-xs uppercase tracking-[0.25em] text-theme-muted">{t("direct")}</p>
            <ul className="space-y-4">
              <li>
                <a
                  href={whatsappLink(whatsapp, tw("prefill"))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-4 rounded-2xl p-5 ring-1 ring-theme-fg/10 transition-colors duration-500 hover:bg-[#25D366] hover:text-night-950 hover:ring-[#25D366]"
                >
                  <span className="flex items-center gap-4">
                    <WhatsAppIcon className="h-7 w-7 text-[#25D366] transition-colors group-hover:text-night-950" />
                    <span>
                      <span className="block text-xs uppercase tracking-[0.2em] opacity-60">{t("whatsapp")}</span>
                      <span className="block font-display text-lg font-semibold">{formatWhatsapp(whatsapp)}</span>
                    </span>
                  </span>
                  <ArrowIcon className="h-5 w-5 transition-transform duration-500 ease-expo group-hover:rotate-45" />
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${email}`}
                  className="group flex items-center justify-between gap-4 rounded-2xl p-5 ring-1 ring-theme-fg/10 transition-colors duration-500 hover:bg-brand hover:ring-brand"
                >
                  <span className="flex min-w-0 items-center gap-4">
                    <svg
                      viewBox="0 0 24 24"
                      className="h-7 w-7 shrink-0 text-brand-light group-hover:text-white"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      aria-hidden
                    >
                      <rect x="3" y="5" width="18" height="14" rx="3" />
                      <path d="m4 7 8 6 8-6" strokeLinecap="round" />
                    </svg>
                    <span className="min-w-0">
                      <span className="block text-xs uppercase tracking-[0.2em] opacity-60">{t("email")}</span>
                      <span className="block truncate font-display text-lg font-semibold">{email}</span>
                    </span>
                  </span>
                  <ArrowIcon className="h-5 w-5 shrink-0 transition-transform duration-500 ease-expo group-hover:rotate-45" />
                </a>
              </li>
            </ul>
          </aside>

          <div ref={formZone} className="lg:col-span-7 lg:col-start-6">
            {near ? <ContactForm whatsapp={whatsapp} /> : <FormSkeleton />}
          </div>
        </div>
      </div>
    </section>
  );
}
