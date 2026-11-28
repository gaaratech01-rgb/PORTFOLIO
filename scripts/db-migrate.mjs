// Applique database/schema.sql sur la base de DATABASE_URL (idempotent).
// Usage : npm run db:migrate
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL manquant (fichier .env)");
  process.exit(1);
}
const sql = await readFile(new URL("../database/schema.sql", import.meta.url), "utf8");
const conn = await mysql.createConnection({ uri: process.env.DATABASE_URL, multipleStatements: true, charset: "utf8mb4" });
await conn.query(sql);
const [tables] = await conn.query("SHOW TABLES");
console.log(`✓ Schéma appliqué (${tables.length} tables)`);
await conn.end();
