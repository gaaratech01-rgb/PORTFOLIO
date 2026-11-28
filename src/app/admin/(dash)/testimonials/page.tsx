import type { Metadata } from "next";
import { TestimonialsManager } from "@/components/admin/TestimonialsManager";

export const metadata: Metadata = { title: "Témoignages" };

export default function Page() {
  return <TestimonialsManager />;
}
