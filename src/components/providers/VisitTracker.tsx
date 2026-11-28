"use client";

import { useEffect } from "react";
import { useLocale } from "next-intl";
import { trackVisit } from "@/lib/actions/public";

export function VisitTracker() {
  const locale = useLocale();
  useEffect(() => {
    try {
      if (sessionStorage.getItem("gt-visit")) return;
      sessionStorage.setItem("gt-visit", "1");
    } catch {
      return;
    }
    const id = window.setTimeout(() => trackVisit(window.location.pathname, locale).catch(() => {}), 2500);
    return () => window.clearTimeout(id);
  }, [locale]);
  return null;
}
