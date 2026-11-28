import type { Metadata } from "next";
import { SettingsManager } from "@/components/admin/SettingsManager";

export const metadata: Metadata = { title: "Paramètres du site" };

export default function Page() {
  return <SettingsManager />;
}
