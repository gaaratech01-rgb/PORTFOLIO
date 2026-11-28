import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { isDbConfigured } from "@/lib/db";
import { countUnread } from "@/lib/actions/admin";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  if (!isDbConfigured) redirect("/admin/login");
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const unread = await countUnread();

  return (
    <AdminShell email={admin.email} unread={unread}>
      {children}
    </AdminShell>
  );
}
