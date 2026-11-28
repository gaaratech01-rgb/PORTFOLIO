import { ImageResponse } from "next/og";

export const runtime = "edge";

const copy: Record<string, { title: string; sub: string }> = {
  fr: { title: "Je crée des sites qui font vendre.", sub: "Développeur web freelance — Haïti" },
  en: { title: "I build websites that sell.", sub: "Freelance web developer — Haiti" },
  ht: { title: "Mwen kreye sit ki fè vann.", sub: "Devlopè web endepandan — Ayiti" },
};

/** Image de partage Open Graph par défaut (1200×630), utilisée si aucune n'est définie dans l'admin. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lang = copy[searchParams.get("locale") ?? "fr"] ?? copy.fr;
  const title = (searchParams.get("title") ?? lang.title).slice(0, 80);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "radial-gradient(circle at 70% 120%, #2563EB 0%, #0B1F3A 55%, #06132A 100%)",
        color: "#F8FAFC",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 18,
            background: "#2563EB",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 34,
            fontWeight: 700,
          }}
        >
          <span>&lt;</span>
          <span style={{ color: "#0B1F3A" }}>/</span>
          <span>&gt;</span>
        </div>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>
          Gaara<span style={{ color: "#60A5FA" }}>Tech</span>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1, letterSpacing: -3, maxWidth: 1000 }}>{title}</div>
        <div style={{ fontSize: 30, color: "#94A3B8" }}>{lang.sub}</div>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
