// Crée (ou réinitialise) un compte administrateur.
// Usage : npm run admin:create -- contact@devgaara.tech
//         (le mot de passe est demandé de façon masquée, 10 caractères minimum)
import { randomUUID } from "node:crypto";
import readline from "node:readline";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL manquant (fichier .env)");
  process.exit(1);
}

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) rl._writeToOutput = (s) => rl.output.write(s.includes(question) ? s : "*");
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer.trim());
    });
  });
}

const email = (process.argv[2] || (await ask("Email admin : "))).toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Email invalide");
  process.exit(1);
}
// ADMIN_PASSWORD permet un usage non interactif (CI) ; sinon saisie masquée
const password = process.env.ADMIN_PASSWORD || (await ask("Mot de passe (10 caractères min.) : ", { hidden: true }));
if (password.length < 10) {
  console.error("Mot de passe trop court (10 caractères minimum)");
  process.exit(1);
}

const hash = await bcrypt.hash(password, 12);
const conn = await mysql.createConnection({ uri: process.env.DATABASE_URL });
await conn.execute(
  "INSERT INTO admin_users (id, email, password_hash) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)",
  [randomUUID(), email, hash],
);
await conn.end();
console.log(`✓ Compte administrateur prêt : ${email}`);
