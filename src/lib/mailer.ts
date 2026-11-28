import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

/** SMTP Hostinger : smtp.hostinger.com, port 465 (SSL). */
export const isMailConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD);

let transporter: Transporter | null = null;

function getTransporter() {
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
  return transporter;
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendMail({
  to,
  subject,
  text,
  html,
  replyTo,
}: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}) {
  if (!isMailConfigured) return false;
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM || `GaaraTech <${process.env.SMTP_USER}>`,
    to,
    subject,
    text,
    html,
    replyTo,
  });
  return true;
}

/** Notification envoyée à GaaraTech à chaque nouveau message du formulaire. */
export async function notifyNewMessage(m: {
  name: string;
  phone: string;
  projectType: string;
  budget: string;
  message: string;
  locale: string;
}) {
  const to = process.env.CONTACT_EMAIL || process.env.SMTP_USER;
  if (!to) return false;
  const digits = m.phone.replace(/\D/g, "");
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  const lines = [
    `Nom : ${m.name}`,
    `Téléphone : ${m.phone}`,
    `Type de projet : ${m.projectType}`,
    `Budget : ${m.budget}`,
    `Langue : ${m.locale}`,
    "",
    m.message,
  ];
  return sendMail({
    to,
    subject: `Nouveau message de ${m.name} — devgaara.tech`,
    text: `${lines.join("\n")}\n\nRépondre sur WhatsApp : https://wa.me/${digits}\nAdmin : ${siteUrl}/admin/messages`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:560px">
      <h2 style="color:#0B1F3A">Nouveau message de ${escape(m.name)}</h2>
      <p><strong>Téléphone :</strong> ${escape(m.phone)}<br><strong>Type :</strong> ${escape(m.projectType)}<br>
      <strong>Budget :</strong> ${escape(m.budget)}<br><strong>Langue :</strong> ${escape(m.locale)}</p>
      <p style="white-space:pre-wrap;background:#F8FAFC;padding:16px;border-radius:12px">${escape(m.message)}</p>
      <p><a href="https://wa.me/${digits}" style="background:#25D366;color:#06132A;padding:10px 16px;border-radius:999px;text-decoration:none;font-weight:600">Répondre sur WhatsApp</a>
      &nbsp; <a href="${siteUrl}/admin/messages">Ouvrir dans l'admin</a></p></div>`,
  });
}
