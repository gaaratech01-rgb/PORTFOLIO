import type { Metadata } from "next";
import { Toaster } from "sonner";
import { fontVariables } from "../fonts";
import { ConfirmProvider } from "@/components/admin/ConfirmProvider";
import "../globals.css";

export const metadata: Metadata = {
  title: { default: "Admin — GaaraTech", template: "%s — Admin GaaraTech" },
  robots: { index: false, follow: false },
  icons: { icon: "/icon.svg" },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      className={fontVariables}
      style={{
        ["--bg" as string]: "248 250 252",
        ["--fg" as string]: "11 31 58",
        ["--muted" as string]: "71 85 105",
        colorScheme: "light",
      }}
    >
      <body className="bg-slate-50 text-night antialiased">
        <ConfirmProvider>{children}</ConfirmProvider>
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
