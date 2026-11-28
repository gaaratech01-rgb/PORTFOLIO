import { useTranslations } from "next-intl";
import { TransitionLink } from "@/components/ui/TransitionLink";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <section data-theme="dark" className="container-x flex min-h-[100svh] flex-col items-start justify-center py-32">
      <p className="font-display text-[clamp(6rem,25vw,18rem)] font-bold leading-none tracking-[-0.06em] text-brand-light">404</p>
      <h1 className="mt-4 font-display text-4xl font-bold md:text-6xl">{t("title")}</h1>
      <p className="mt-4 max-w-md text-lg text-theme-fg/70">{t("text")}</p>
      <TransitionLink
        href="/"
        className="mt-10 inline-flex h-14 items-center rounded-full bg-brand px-8 font-display font-medium text-white transition-colors hover:bg-brand-dark"
      >
        {t("back")}
      </TransitionLink>
    </section>
  );
}
