import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { hashPassword, normalizeEmail } from "../lib/account-password.mjs";

const email = normalizeEmail(process.argv[2]);
const name = process.argv[3]?.trim();
const password = process.env.TOURISTMO_ACCOUNT_PASSWORD;
delete process.env.TOURISTMO_ACCOUNT_PASSWORD;
if (!email || !name || name.length > 100 || !password || password.length < 12 || password.length > 128) {
  console.error('Uso: node scripts/create_account.mjs correo "Nombre". Define TOURISTMO_ACCOUNT_PASSWORD con 12 a 128 caracteres.');
  process.exit(1);
}

const database = new DatabaseSync(new URL("../data/touristmo.sqlite", import.meta.url), { timeout: 5000 });
try {
  database.exec(readFileSync(new URL("./account-schema.sql", import.meta.url), "utf8"));
  const hash = await hashPassword(password);
  const result = database.prepare(`
    INSERT INTO usuarios (correo, nombre, password_hash) VALUES (?, ?, ?)
    ON CONFLICT(correo) DO NOTHING
  `).run(email, name, hash);
  if (result.changes === 0) {
    console.error("Ya existe una cuenta con ese correo.");
    process.exitCode = 1;
  } else {
    console.log("Cuenta creada.");
  }
} finally {
  database.close();
}
