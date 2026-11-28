import type { Metadata } from "next";
import { ProjectForm } from "@/components/admin/ProjectForm";

export const metadata: Metadata = { title: "Nouveau projet" };

export default function Page() {
  return <ProjectForm />;
}
