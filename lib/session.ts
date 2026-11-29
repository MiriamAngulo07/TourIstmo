import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { resolve } from "node:path";

type Statement = {
  get(...parameters: (string | number)[]): unknown;
  run(...parameters: (string | number)[]): { changes: number | bigint };
};
type Database = { prepare(sql: string): Statement; close(): void };
type SQLiteModule = { DatabaseSync: new (path: string, options: { timeout: number }) => Database };
type Viewer = { id: number; nombre: string; correo: string };

export const authEnabled = () => process.env.TOURISTMO_AUTH === "sqlite";
export const sessionName = "touristmo_session";
export const sessionAge = 8 * 60 * 60;

export function openAccountDatabase() {
  const sqlite = process.getBuiltinModule?.("node:sqlite") as SQLiteModule | undefined;
  if (!sqlite) throw new Error("El inicio de sesión requiere Node.js 24 o superior.");
  return new sqlite.DatabaseSync(resolve("data", "touristmo.sqlite"), { timeout: 5000 });
}

export function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function currentViewer() {
  if (!authEnabled()) return null;
  const token = (await cookies()).get(sessionName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const database = openAccountDatabase();
  try {
    return database.prepare(`
      SELECT u.id, u.nombre, u.correo FROM sesiones s
      JOIN usuarios u ON u.id = s.usuario_id
      WHERE s.token_hash = ? AND s.expira > ?
    `).get(tokenHash(token), Date.now()) as Viewer | undefined ?? null;
  } finally {
    database.close();
  }
}
