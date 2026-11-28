import "server-only";
import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";

/** Base configurée ? (sinon le site public tourne en mode démo) */
export const isDbConfigured = Boolean(process.env.DATABASE_URL);

const globalForDb = globalThis as unknown as { __gtPool?: Pool };

export function getPool(): Pool {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL n'est pas défini");
  globalForDb.__gtPool ??= mysql.createPool({
    uri: process.env.DATABASE_URL,
    connectionLimit: 10,
    waitForConnections: true,
    timezone: "Z",
    charset: "utf8mb4",
    decimalNumbers: true,
  });
  return globalForDb.__gtPool;
}

export async function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [rows] = await getPool().query<RowDataPacket[]>(sql, params);
  return rows as T[];
}

export async function execute(sql: string, params: unknown[] = []): Promise<ResultSetHeader> {
  const [result] = await getPool().execute<ResultSetHeader>(sql, params as never[]);
  return result;
}

/** Exécute plusieurs requêtes dans une transaction. */
export async function transaction<T>(fn: (conn: mysql.PoolConnection) => Promise<T>): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

/* ── Normalisation : JSON → objets, TINYINT → booléens, DATETIME → ISO ── */
const JSON_COLUMNS = new Set([
  "title",
  "category",
  "excerpt",
  "description",
  "content",
  "hero_title",
  "hero_subtitle",
  "about_text",
  "seo_title",
  "seo_description",
  "socials",
]);
const BOOL_COLUMNS = new Set(["featured", "published", "available"]);

export function normalize<T>(row: Record<string, unknown>): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    // Seules les valeurs JSON ({…} / […]) sont décodées : `category` est du JSON dans
    // `projects` mais une simple valeur (ENUM) dans `technologies`.
    if (JSON_COLUMNS.has(k) && !(typeof v === "string" && !/^\s*[[{]/.test(v))) {
      if (typeof v === "string") {
        try {
          out[k] = JSON.parse(v);
        } catch {
          out[k] = k === "socials" ? [] : {};
        }
      } else out[k] = v ?? (k === "socials" ? [] : {});
    } else if (BOOL_COLUMNS.has(k)) out[k] = Boolean(v);
    else if (v instanceof Date) out[k] = v.toISOString();
    else out[k] = v;
  }
  return out as T;
}

export const normalizeAll = <T>(rows: Record<string, unknown>[]) => rows.map((r) => normalize<T>(r));

/** Sérialise les objets JS pour les colonnes JSON. */
export const toDb = (v: unknown) => (v !== null && typeof v === "object" ? JSON.stringify(v) : v);
