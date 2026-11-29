import { getTranslations } from "next-intl/server";
import { getSimpleIcon } from "@/lib/icons";
import { formatWhatsapp, whatsappLink } from "@/lib/utils";
import type { SettingsView } from "@/lib/types";
import { TransitionLink } from "@/components/ui/TransitionLink";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { ArrowIcon, WhatsAppIcon } from "@/components/ui/Icons";
import { SplitText } from "@/components/ui/SplitText";
import { LogoMark } from "./Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { BackToTop } from "./BackToTop";
import { RollText } from "./RollLink";
import type { NavItem } from "./Header";

const socialSlug: Record<string, string> = {
  instagram: "instagram",
  facebook: "facebook",
  tiktok: "tiktok",
  github: "github",
  x: "x",
  twitter: "x",
  youtube: "youtube",
  behance: "behance",
  dribbble: "dribbble",
  linkedin: "linkedin",
};

export async function Footer({ settings, items }: { settings: SettingsView; items: NavItem[] }) {
  const t = await getTranslations("footer");
  const tn = await getTranslations("nav");
  const tw = await getTranslations("whatsapp");
  const year = new Date().getFullYear();

  return (
    <footer
      data-theme="dark"
      className="relative overflow-hidden border-t border-theme-fg/10 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-20 md:pb-10 md:pt-32"
    >
      <div className="container-x">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-4 font-display text-sm uppercase tracking-[0.25em] text-theme-muted">{t("cta")}</p>
            <a
              href={`mailto:${settings.email}`}
              className="group inline-flex items-center gap-4 break-all font-display text-[clamp(1.6rem,5.2vw,4.5rem)] font-bold leading-none tracking-tight"
              data-cursor="hover"
            >
              <span className="bg-gradient-to-r from-brand-light to-brand-light bg-[length:0%_2px] bg-left-bottom bg-no-repeat pb-2 transition-[background-size] duration-700 ease-expo group-hover:bg-[length:100%_2px]">
                {settings.email}
              </span>
              <ArrowIcon className="hidden h-10 w-10 shrink-0 text-brand-light transition-transform duration-500 ease-expo group-hover:rotate-45 md:block" />
            </a>
          </div>
          <MagneticButton
            href={whatsappLink(settings.whatsapp, tw("prefill"))}
            external
            variant="whatsapp"
            icon={<WhatsAppIcon className="h-5 w-5" />}
          >
            {formatWhatsapp(settings.whatsapp)}
          </MagneticButton>
        </div>

        <div className="mt-20 grid grid-cols-2 gap-10 border-t border-theme-fg/10 pt-12 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-3">
              <LogoMark className="h-11 w-11" />
              <span className="font-display text-xl font-bold">
                Gaara<span className="text-brand-light">Tech</span>
              </span>
            </div>
            <SplitText as="p" text={t("tagline")} split="words" mask={false} className="mt-5 max-w-xs text-lg text-theme-fg/70" />
          </div>

          <nav aria-label={t("navigation")}>
            <p className="mb-5 font-display text-xs uppercase tracking-[0.25em] text-theme-muted">{t("navigation")}</p>
            <ul className="space-y-3">
              {items.map((item) => (
                <li key={item.key}>
                  <TransitionLink href={item.href} className="group text-theme-fg/80 hover:text-theme-fg">
                    <RollText>{tn(item.key)}</RollText>
                  </TransitionLink>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="mb-5 font-display text-xs uppercase tracking-[0.25em] text-theme-muted">{t("social")}</p>
            <ul className="space-y-3">
              <li>
                <a
                  href={whatsappLink(settings.whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2.5 text-theme-fg/80 hover:text-theme-fg"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  <RollText>WhatsApp</RollText>
                </a>
              </li>
              {settings.socials.map((social) => {
                const icon = getSimpleIcon(socialSlug[social.platform.toLowerCase()] ?? social.platform);
                return (
                  <li key={social.url}>
                    <a
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-2.5 capitalize text-theme-fg/80 hover:text-theme-fg"
                    >
                      {icon && (
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
                          <path d={icon.path} />
                        </svg>
                      )}
                      <RollText>{social.platform}</RollText>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <p className="mb-5 font-display text-xs uppercase tracking-[0.25em] text-theme-muted">{t("language")}</p>
            <LanguageSwitcher long className="flex-wrap" />
          </div>
        </div>

        <p
          aria-hidden
          className="pointer-events-none mt-16 select-none whitespace-nowrap text-center font-display text-[clamp(4rem,19.5vw,22rem)] font-bold leading-[0.8] tracking-[-0.06em] text-theme-fg/[0.06]"
        >
          GaaraTech
        </p>

        <div className="mt-8 flex flex-col-reverse items-start justify-between gap-6 border-t border-theme-fg/10 pt-6 text-sm text-theme-fg/60 md:flex-row md:items-center">
          <p>
            © {year} GaaraTech. {t("rights")} <span className="hidden md:inline">— {t("madeIn")} 🇭🇹</span>
          </p>
          <div className="flex items-center gap-6">
            {/* Attribution requise par la licence CC BY 4.0 de la base de géolocalisation (langue par pays) */}
            <a
              href="https://db-ip.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-theme-fg/40 transition-colors hover:text-theme-fg/70"
            >
              IP Geolocation by DB-IP
            </a>
            <BackToTop label={t("backToTop")} />
          </div>
        </div>
      </div>
    </footer>
  );
}
