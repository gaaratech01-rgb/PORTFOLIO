import { Fragment, createElement, type ElementType } from "react";
import { cn, parseEmphasis, stripEmphasis } from "@/lib/utils";

interface Props {
  text: string;
  as?: ElementType;
  className?: string;
  /** "chars" : lettre par lettre ; "words" : mot par mot */
  split?: "chars" | "words";
  /** Classe des mots mis en valeur (*mot*) */
  emClassName?: string;
  /** Masque par mot (overflow hidden) pour les révélations verticales */
  mask?: boolean;
  id?: string;
}

/**
 * Découpe un texte en mots / lettres animables (data-word / data-char),
 * accessible : le texte complet reste lu par les lecteurs d'écran.
 * Compatible Server Component (aucun état).
 */
export function SplitText({
  text,
  as = "span",
  className,
  split = "chars",
  emClassName = "font-serif italic font-normal tracking-normal text-brand-light",
  mask = true,
  id,
}: Props) {
  const segments = parseEmphasis(text);
  let wordIndex = 0;
  let charIndex = 0;

  const content = segments.map((segment, si) => {
    const words = segment.text.split(/(\s+)/);
    return (
      <span key={si} className={cn(segment.em && emClassName)}>
        {words.map((word, wi) => {
          if (!word) return null;
          if (/^\s+$/.test(word)) return <Fragment key={wi}> </Fragment>;
          const w = wordIndex++;
          return (
            <span
              key={wi}
              className={cn(
                "inline-block whitespace-nowrap align-top",
                mask && "overflow-hidden pb-[0.12em] -mb-[0.12em] px-[0.04em] -mx-[0.04em]",
              )}
            >
              {split === "words" ? (
                <span data-word style={{ ["--i" as string]: w }} className="inline-block will-change-transform">
                  {word}
                </span>
              ) : (
                Array.from(word).map((ch, ci) => (
                  <span key={ci} data-char style={{ ["--i" as string]: charIndex++ }} className="inline-block will-change-transform">
                    {ch}
                  </span>
                ))
              )}
            </span>
          );
        })}
      </span>
    );
  });

  return createElement(
    as,
    { className, id },
    <span className="sr-only">{stripEmphasis(text)}</span>,
    <span aria-hidden className="contents">
      {content}
    </span>,
  );
}
