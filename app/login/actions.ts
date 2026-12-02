"use server";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { normalizeEmail, verifyPassword } from "@/lib/account-password.mjs";
import { authEnabled, openAccountDatabase, sessionAge, sessionName, tokenHash } from "@/lib/session";

export async function signIn(form: FormData) {
  if (!authEnabled()) redirect("/login");
  const email = normalizeEmail(form.get("email"));
  const password = form.get("password");
  if (!email || typeof password !== "string" || !password || password.length > 128) {
    redirect("/login?error=credenciales");
  }

  const database = openAccountDatabase();
  const jar = await cookies();
  try {
    const now = Date.now();
    const globalAttempt = database.prepare(`
      INSERT INTO limite_ingreso VALUES (1, 1, ?)
      ON CONFLICT(id) DO UPDATE SET
        intentos = CASE WHEN ventana_hasta <= ? THEN 1 ELSE intentos + 1 END,
        ventana_hasta = CASE WHEN ventana_hasta <= ? THEN excluded.ventana_hasta ELSE ventana_hasta END
      WHERE ventana_hasta <= ? OR intentos < 60
    `).run(now + 60_000, now, now, now);
    if (!globalAttempt.changes) redirect("/login?error=limite");

    const account = database.prepare(`
      UPDATE usuarios SET
        intentos = CASE WHEN ventana_hasta <= ? THEN 1 ELSE intentos + 1 END,
        ventana_hasta = CASE WHEN ventana_hasta <= ? THEN ? ELSE ventana_hasta END
      WHERE correo = ? AND (ventana_hasta <= ? OR intentos < 8)
      RETURNING id, password_hash
    `).get(now, now, now + 15 * 60_000, email, now) as { id: number; password_hash: string } | undefined;

    const valid = await verifyPassword(password, account?.password_hash);
    if (!account || !valid) redirect("/login?error=credenciales");

    const token = randomBytes(32).toString("hex");
    const previous = jar.get(sessionName)?.value;
    database.prepare("DELETE FROM sesiones WHERE expira <= ? OR token_hash = ?")
      .run(now, previous ? tokenHash(previous) : "");
    database.prepare("INSERT INTO sesiones VALUES (?, ?, ?)")
      .run(tokenHash(token), account.id, Date.now() + sessionAge * 1000);
    database.prepare("UPDATE usuarios SET intentos = 0, ventana_hasta = 0 WHERE id = ?").run(account.id);
    jar.set(sessionName, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: sessionAge,
    });
  } finally {
    database.close();
  }
  redirect("/cuenta");
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(sessionName)?.value;
  if (authEnabled() && token) {
    const database = openAccountDatabase();
    try {
      database.prepare("DELETE FROM sesiones WHERE token_hash = ?").run(tokenHash(token));
    } finally {
      database.close();
    }
  }
  jar.delete(sessionName);
  redirect("/login");
}
