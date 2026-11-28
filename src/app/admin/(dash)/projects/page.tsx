import type { Metadata } from "next";
import { ProjectsManager } from "@/components/admin/ProjectsManager";

export const metadata: Metadata = { title: "Projets" };

export default function Page() {
  return <ProjectsManager />;
}
