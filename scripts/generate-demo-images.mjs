// Génère les visuels de démonstration (public/demo, public/images) avec Playwright + sharp.
// Usage : node scripts/generate-demo-images.mjs
import { createRequire } from "node:module";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import path from "node:path";

// Playwright peut être installé globalement : createRequire respecte NODE_PATH
const { chromium } = createRequire(import.meta.url)("playwright");

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
mkdirSync(path.join(root, "public/demo"), { recursive: true });
mkdirSync(path.join(root, "public/images"), { recursive: true });

const projects = [
  {
    slug: "kafe-lakay",
    name: "Kafe Lakay",
    bg: ["#3b2416", "#c08552"],
    accent: "#e9b872",
    ink: "#fff7ec",
    headline: "Le café haïtien, du grain à la tasse.",
    kicker: "Torréfié à Thiotte",
    shapes: "coffee",
  },
  {
    slug: "atlas-immobilier",
    name: "Atlas",
    bg: ["#0f2a2a", "#5f9e8f"],
    accent: "#d9f2e6",
    ink: "#f4fbf8",
    headline: "Trouvez la maison qui vous ressemble.",
    kicker: "Pétion-Ville · Kenscoff",
    shapes: "house",
  },
  {
    slug: "lumen-beaute",
    name: "Lumen",
    bg: ["#5b2340", "#f2a7b6"],
    accent: "#ffe3ea",
    ink: "#fff5f7",
    headline: "La lumière naturelle de votre peau.",
    kicker: "Soins 100 % naturels",
    shapes: "drop",
  },
  {
    slug: "nova-academy",
    name: "Nova Academy",
    bg: ["#1b1446", "#7b61ff"],
    accent: "#c6bbff",
    ink: "#f5f3ff",
    headline: "Apprenez les métiers de demain.",
    kicker: "Inscriptions ouvertes",
    shapes: "grid",
  },
];

const shape = (kind, accent) => {
  if (kind === "coffee")
    return `<div style="position:absolute;right:8%;top:18%;width:38%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#8a5a3b,#2a170d 70%);box-shadow:0 40px 80px rgba(0,0,0,.45)"><div style="position:absolute;inset:18%;border-radius:50%;background:radial-gradient(circle at 40% 35%,#6b3e22,#1c0f07)"></div></div>`;
  if (kind === "house")
    return `<div style="position:absolute;right:6%;top:14%;width:42%;height:70%;border-radius:24px;background:linear-gradient(160deg,#9fd3c4,#2d5f57);overflow:hidden"><div style="position:absolute;left:14%;bottom:0;width:72%;height:58%;background:#f4fbf8;clip-path:polygon(0 35%,50% 0,100% 35%,100% 100%,0 100%)"></div><div style="position:absolute;left:42%;bottom:0;width:16%;height:26%;background:#2d5f57;border-radius:6px 6px 0 0"></div></div>`;
  if (kind === "drop")
    return `<div style="position:absolute;right:12%;top:16%;width:30%;height:68%;border-radius:50% 50% 46% 46%/60% 60% 40% 40%;background:linear-gradient(170deg,#fff,${accent} 40%,#e27d96);box-shadow:0 40px 90px rgba(91,35,64,.5)"></div>`;
  return `<div style="position:absolute;right:6%;top:16%;width:42%;height:66%;display:grid;grid-template-columns:repeat(3,1fr);gap:14px">${Array.from({ length: 9 }, (_, i) => `<div style="border-radius:16px;background:${i % 4 === 0 ? accent : "rgba(255,255,255,.12)"}"></div>`).join("")}</div>`;
};

const site = (p, variant = 0) => `
<div style="position:relative;height:100%;background:linear-gradient(135deg,${p.bg[0]},${p.bg[1]});color:${p.ink};font-family:'Segoe UI',Helvetica,Arial,sans-serif;overflow:hidden">
  <div style="display:flex;justify-content:space-between;align-items:center;padding:28px 48px;font-size:15px">
    <b style="font-size:22px;letter-spacing:-.5px">${p.name}</b>
    <div style="display:flex;gap:28px;opacity:.8"><span>Accueil</span><span>Offres</span><span>À propos</span><span>Contact</span></div>
    <span style="padding:10px 18px;border-radius:999px;background:${p.accent};color:${p.bg[0]};font-weight:600">Commencer</span>
  </div>
  ${
    variant === 0
      ? `
  <div style="position:absolute;left:48px;top:30%;width:46%">
    <div style="font-size:15px;letter-spacing:3px;text-transform:uppercase;opacity:.7">${p.kicker}</div>
    <div style="font-size:64px;font-weight:800;line-height:1.02;letter-spacing:-2.5px;margin-top:18px">${p.headline}</div>
    <div style="display:flex;gap:14px;margin-top:34px"><span style="padding:16px 26px;border-radius:999px;background:${p.ink};color:${p.bg[0]};font-weight:700">Découvrir</span><span style="padding:16px 26px;border-radius:999px;border:1.5px solid ${p.ink}">WhatsApp</span></div>
  </div>${shape(p.shapes, p.accent)}`
      : variant === 1
        ? `
  <div style="padding:20px 48px;display:grid;grid-template-columns:repeat(3,1fr);gap:24px">
    ${[0, 1, 2].map((i) => `<div style="border-radius:22px;background:rgba(255,255,255,.1);padding:22px;height:420px;display:flex;flex-direction:column;justify-content:flex-end;position:relative;overflow:hidden"><div style="position:absolute;inset:0 0 40% 0;background:linear-gradient(${120 + i * 40}deg,${p.accent},transparent)"></div><b style="font-size:24px;position:relative">${["Signature", "Classique", "Premium"][i]}</b><span style="opacity:.75;position:relative;margin-top:6px">À partir de ${[25, 40, 65][i]} $</span></div>`).join("")}
  </div>
  <div style="padding:10px 48px;font-size:46px;font-weight:800;letter-spacing:-1.5px">Nos meilleures offres</div>`
        : `
  <div style="display:flex;gap:40px;padding:30px 48px;align-items:center">
    <div style="flex:1"><div style="font-size:52px;font-weight:800;letter-spacing:-2px;line-height:1.05">Pensé pour mobile, rapide partout.</div><div style="margin-top:20px;opacity:.75;font-size:20px;line-height:1.5">Chargement en moins d'une seconde, commande en trois clics.</div></div>
    ${[0, 1].map((i) => `<div style="width:230px;height:470px;border-radius:38px;background:${p.bg[0]};border:8px solid rgba(255,255,255,.85);overflow:hidden;position:relative;transform:translateY(${i * 40}px)"><div style="position:absolute;inset:0;background:linear-gradient(180deg,${p.bg[1]},${p.bg[0]})"></div><div style="position:absolute;left:18px;right:18px;top:70px;font-weight:800;font-size:24px;line-height:1.1">${p.headline}</div><div style="position:absolute;left:18px;right:18px;bottom:30px;height:46px;border-radius:999px;background:${p.accent}"></div></div>`).join("")}
  </div>`
  }
</div>`;

const frame = (
  p,
  variant,
) => `<!doctype html><html><body style="margin:0;width:1600px;height:1200px;background:radial-gradient(circle at 20% 0%,${p.bg[1]}66,transparent 55%),#0B1F3A;display:flex;align-items:center;justify-content:center">
  <div style="width:1360px;height:900px;border-radius:22px;overflow:hidden;box-shadow:0 60px 120px rgba(0,0,0,.55);background:#111;display:flex;flex-direction:column">
    <div style="height:44px;background:#1c2333;display:flex;align-items:center;gap:8px;padding:0 18px"><i style="width:12px;height:12px;border-radius:50%;background:#ff5f57"></i><i style="width:12px;height:12px;border-radius:50%;background:#febc2e"></i><i style="width:12px;height:12px;border-radius:50%;background:#28c840"></i><span style="margin-left:24px;padding:6px 120px;border-radius:8px;background:#0f1522;color:#8a94a8;font:13px sans-serif">${p.slug}.ht</span></div>
    <div style="flex:1">${site(p, variant)}</div>
  </div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
const out = async (file, html, w = 1600, h = 1200) => {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(html);
  const buf = await page.screenshot({ type: "png" });
  await sharp(buf).webp({ quality: 82 }).toFile(path.join(root, file));
  console.log("✓", file);
};

for (const p of projects) {
  await out(`public/demo/${p.slug}-cover.webp`, frame(p, 0));
  await out(
    `public/demo/${p.slug}-1.webp`,
    `<!doctype html><html><body style="margin:0;width:1600px;height:1000px">${site(p, 0)}</body></html>`,
    1600,
    1000,
  );
  await out(`public/demo/${p.slug}-2.webp`, frame(p, 1), 1200, 1500);
  await out(`public/demo/${p.slug}-3.webp`, frame(p, 2), 1200, 1500);
}

// Placeholder projet & visuel « À propos » de repli
await out(
  "public/images/project-placeholder.webp",
  `<!doctype html><html><body style="margin:0;width:1600px;height:1200px;background:radial-gradient(circle at 30% 20%,#2563EB,#0B1F3A 60%);display:flex;align-items:center;justify-content:center"><svg width="260" viewBox="0 0 48 48"><path d="M17.5 15.5 9.5 24l8 8.5M30.5 15.5 38.5 24l-8 8.5" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M27.2 12.5 20.8 35.5" stroke="#60A5FA" stroke-width="2.4" stroke-linecap="round"/></svg></body></html>`,
);
await out(
  "public/images/about-fallback.webp",
  `<!doctype html><html><body style="margin:0;width:1000px;height:1250px;background:#0B1F3A;overflow:hidden;position:relative;font-family:Helvetica,Arial,sans-serif">
  <div style="position:absolute;inset:-20%;background:conic-gradient(from 200deg at 60% 40%,#0B1F3A,#2563EB,#60A5FA,#0B1F3A 70%);filter:blur(60px);opacity:.9"></div>
  ${Array.from({ length: 22 }, (_, i) => `<div style="position:absolute;left:-10%;right:-10%;top:${i * 6}%;height:1px;background:rgba(248,250,252,${0.05 + (i % 5) * 0.02});transform:rotate(-8deg)"></div>`).join("")}
  <div style="position:absolute;left:70px;bottom:80px;color:#F8FAFC"><div style="font-size:220px;font-weight:800;letter-spacing:-12px;line-height:.8">GT</div><div style="font-size:26px;letter-spacing:6px;opacity:.7;margin-top:24px">PORT-AU-PRINCE · HAÏTI</div></div>
</body></html>`,
  1000,
  1250,
);

// Icône Apple (180×180)
await page.setViewportSize({ width: 180, height: 180 });
await page.setContent(
  `<!doctype html><html><body style="margin:0;background:#2563EB"><svg width="180" height="180" viewBox="0 0 48 48"><rect width="48" height="48" fill="#2563EB"/><path d="M17.5 15.5 9.5 24l8 8.5M30.5 15.5 38.5 24l-8 8.5" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M27.2 12.5 20.8 35.5" fill="none" stroke="#0B1F3A" stroke-width="3.6" stroke-linecap="round"/></svg></body></html>`,
);
await page.screenshot({ path: path.join(root, "public/apple-icon.png") });
console.log("✓ public/apple-icon.png");

await browser.close();
