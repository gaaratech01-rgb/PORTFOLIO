import type { Metadata } from "next";
import { TechnologiesManager } from "@/components/admin/TechnologiesManager";

export const metadata: Metadata = { title: "Langages & technologies" };

export default function Page() {
  return <TechnologiesManager />;
}
