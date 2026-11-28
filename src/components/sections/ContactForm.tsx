"use client";

import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/i18n/routing";
import { budgets, contactSchema, projectTypes, type ContactInput } from "@/lib/validations";
import { submitContact } from "@/lib/actions/public";
import { appStore, useAppStore } from "@/lib/store";
import { cn, whatsappLink } from "@/lib/utils";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { ArrowRight, WhatsAppIcon } from "@/components/ui/Icons";

function Field({ label, error, children, htmlFor }: { label: string; error?: string; children: React.ReactNode; htmlFor: string }) {
  return (
    <div className="group relative">
      <label
        htmlFor={htmlFor}
        className="mb-2 block font-display text-xs uppercase tracking-[0.2em] text-theme-muted transition-colors group-focus-within:text-brand-light"
      >
        {label}
      </label>
      {children}
      <AnimatePresence>
        {error && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-2 text-sm text-red-400"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

const inputClass =
  "w-full border-0 border-b border-theme-fg/20 bg-transparent px-0 py-3 text-lg text-theme-fg placeholder:text-theme-fg/30 transition-colors focus:border-brand-light focus:outline-none focus:ring-0 aria-[invalid=true]:border-red-400";

function Chips<T extends string>({
  name,
  options,
  value,
  onChange,
  labelFor,
  invalid,
  legend,
  error,
}: {
  name: string;
  options: readonly T[];
  value?: T;
  onChange: (v: T) => void;
  labelFor: (v: T) => string;
  invalid: boolean;
  legend: string;
  error?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-3 font-display text-xs uppercase tracking-[0.2em] text-theme-muted">{legend}</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-invalid={invalid}>
        {options.map((opt) => (
          <label
            key={opt}
            className={cn(
              "cursor-pointer rounded-full px-4 py-2.5 text-sm ring-1 transition-all duration-300 focus-within:ring-2 focus-within:ring-brand-light",
              value === opt ? "bg-brand text-white ring-brand" : "ring-theme-fg/20 hover:ring-theme-fg/50",
            )}
          >
            <input type="radio" name={name} value={opt} checked={value === opt} onChange={() => onChange(opt)} className="sr-only" />
            {labelFor(opt)}
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/** Formulaire (React Hook Form + Zod), chargé à la demande quand la section Contact approche. */
export default function ContactForm({ whatsapp }: { whatsapp: string }) {
  const t = useTranslations("contact");
  const tw = useTranslations("whatsapp");
  const locale = useLocale() as Locale;
  const id = useId();
  const prefill = useAppStore((s) => s.contactPrefill);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [summary, setSummary] = useState("");

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", phone: "", message: "", website: "" },
    mode: "onTouched",
  });

  // Pré-remplissage depuis la section Services
  useEffect(() => {
    if (!prefill) return;
    const current = getValues("message");
    if (!current) setValue("message", `${prefill} — `, { shouldDirty: true });
    appStore.set({ contactPrefill: "" });
  }, [prefill, getValues, setValue]);

  const err = (key?: string) => (key ? t(`errors.${key}` as "errors.name") : undefined);

  const onSubmit = async (data: ContactInput) => {
    const res = await submitContact(data, locale);
    const text = `${tw("prefill")}\n\n${data.name} — ${t(`form.types.${data.projectType}`)} — ${t(`form.budgets.${data.budget}`)}\n${data.message}`;
    setSummary(text);
    setStatus(res.ok ? "success" : "error");
    if (res.ok) reset();
  };

  const projectType = watch("projectType");
  const budget = watch("budget");

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {status === "success" ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="glass rounded-[28px] p-8 md:p-12"
            role="status"
          >
            <motion.svg viewBox="0 0 52 52" className="h-16 w-16 text-brand-light" aria-hidden>
              <motion.circle
                cx="26"
                cy="26"
                r="24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9 }}
              />
              <motion.path
                d="M15 27l7 7 15-15"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.5, delay: 0.7 }}
              />
            </motion.svg>
            <p className="mt-8 font-display text-2xl font-semibold md:text-3xl">{t("form.success")}</p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <MagneticButton
                href={whatsappLink(whatsapp, summary)}
                external
                variant="whatsapp"
                size="md"
                icon={<WhatsAppIcon className="h-4 w-4" />}
              >
                {t("form.successWhatsapp")}
              </MagneticButton>
              <MagneticButton variant="ghost" size="md" onClick={() => setStatus("idle")}>
                {t("form.again")}
              </MagneticButton>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -20 }}
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-10"
          >
            <div className="grid gap-10 md:grid-cols-2">
              <Field label={t("form.name")} error={err(errors.name?.message)} htmlFor={`${id}-name`}>
                <input
                  id={`${id}-name`}
                  autoComplete="name"
                  placeholder={t("form.namePlaceholder")}
                  aria-invalid={!!errors.name}
                  className={inputClass}
                  {...register("name")}
                />
              </Field>
              <Field label={t("form.phone")} error={err(errors.phone?.message)} htmlFor={`${id}-phone`}>
                <input
                  id={`${id}-phone`}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder={t("form.phonePlaceholder")}
                  aria-invalid={!!errors.phone}
                  className={inputClass}
                  {...register("phone")}
                />
              </Field>
            </div>

            <Chips
              name="projectType"
              legend={t("form.type")}
              options={projectTypes}
              value={projectType}
              onChange={(v) => setValue("projectType", v, { shouldValidate: true })}
              labelFor={(v) => t(`form.types.${v}`)}
              invalid={!!errors.projectType}
              error={err(errors.projectType?.message)}
            />
            <Chips
              name="budget"
              legend={t("form.budget")}
              options={budgets}
              value={budget}
              onChange={(v) => setValue("budget", v, { shouldValidate: true })}
              labelFor={(v) => t(`form.budgets.${v}`)}
              invalid={!!errors.budget}
              error={err(errors.budget?.message)}
            />

            <Field label={t("form.message")} error={err(errors.message?.message)} htmlFor={`${id}-message`}>
              <textarea
                id={`${id}-message`}
                rows={4}
                placeholder={t("form.messagePlaceholder")}
                aria-invalid={!!errors.message}
                className={cn(inputClass, "resize-none")}
                data-lenis-prevent
                {...register("message")}
              />
            </Field>

            {/* Champ piège anti-robots */}
            <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label htmlFor={`${id}-website`}>Website</label>
              <input id={`${id}-website`} tabIndex={-1} autoComplete="off" {...register("website")} />
            </div>

            {status === "error" && (
              <p role="alert" className="rounded-2xl bg-red-500/10 p-4 text-red-300 ring-1 ring-red-400/30">
                {t("form.error")}{" "}
                <a
                  href={whatsappLink(whatsapp, summary)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4"
                >
                  WhatsApp
                </a>
              </p>
            )}

            <MagneticButton type="submit" disabled={isSubmitting} icon={<ArrowRight className="h-5 w-5" />} className="w-full sm:w-auto">
              {isSubmitting ? t("form.sending") : t("form.submit")}
            </MagneticButton>
          </motion.form>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
