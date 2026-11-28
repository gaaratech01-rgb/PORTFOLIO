import type { Metadata } from "next";
import { TranslationsManager } from "@/components/admin/TranslationsManager";

export const metadata: Metadata = { title: "Traductions" };

export default function Page() {
  return <TranslationsManager />;
}
