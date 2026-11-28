import "server-only";
import { cookies } from "next/headers";
import { query } from "./db";
import { SESSION_COOKIE, verifySession, type SessionPayload } from "./session";

/** Session admin valide ET compte toujours présent en base, sinon null. */
export async function getAdmin(): Promise<SessionPayload | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);
  if (!session) return null;
  const rows = await query<{ id: string }>("SELECT id FROM admin_users WHERE id = ? LIMIT 1", [session.sub]);
  return rows.length ? session : null;
}

/** À appeler au début de chaque server action d'administration. */
export async function requireAdmin(): Promise<SessionPayload> {
  const admin = await getAdmin();
  if (!admin) throw new Error("Session expirée : reconnectez-vous.");
  return admin;
}
