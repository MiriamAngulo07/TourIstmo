import { mkdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "../lib/account-password.mjs";

const password = process.env.TOURISTMO_DEMO_PASSWORD;
if (!password || password.length < 12 || password.length > 128) {
  console.error("Define TOURISTMO_DEMO_PASSWORD con 12 a 128 caracteres para las cuentas ficticias.");
  process.exit(1);
}

const admin = { name: "Administración de demostración", email: "admin@touristmo-demo.test" };
const companies = [
  {
    name: "Senderos de Coclé",
    email: "senderos@touristmo-demo.test",
    province: "Coclé",
    description: "Caminatas guiadas por los senderos de El Valle de Antón.",
    theme: "bosque",
    plan: ["Caminata por la India Dormida", "Recorre el sendero con un guía local y disfruta de los miradores del valle.", "El Valle de Antón", "Aventura", "Punto de encuentro en El Valle. Ascenso guiado, pausa en el mirador y regreso.", 3500],
    state: "aprobada",
  },
  {
    name: "Brisas del Caribe",
    email: "brisas@touristmo-demo.test",
    province: "Bocas del Toro",
    description: "Excursiones en kayak con guías locales en el Caribe panameño.",
    theme: "mar",
    plan: ["Kayak entre manglares", "Remada guiada en aguas tranquilas con una pausa para observar aves.", "Isla Colón", "Acuático", "Entrega de equipos, recorrido por los manglares y regreso al muelle.", 4800],
    state: "pendiente",
  },
];

for (const account of [admin, ...companies]) {
  account.hash = await hashPassword(password);
}

const data = new URL("../data/", import.meta.url);
mkdirSync(data, { recursive: true });
const db = new DatabaseSync(new URL("touristmo.sqlite", data), { timeout: 5000 });
const now = Date.now();

function createUser(account) {
  return Number(db.prepare("INSERT INTO usuarios (correo, nombre, password_hash) VALUES (?, ?, ?)")
    .run(account.email, account.name, account.hash).lastInsertRowid);
}

function seedAdmin() {
  const existing = db.prepare(`
    SELECT u.id, a.usuario_id AS admin_id FROM usuarios u
    LEFT JOIN administradores a ON a.usuario_id = u.id WHERE u.correo = ?
  `).get(admin.email);
  if (existing) {
    if (!existing.admin_id) throw new Error("El correo de administración de la demo ya pertenece a otra cuenta.");
    return existing.id;
  }
  const id = createUser(admin);
  db.prepare("INSERT INTO administradores (usuario_id) VALUES (?)").run(id);
  return id;
}

function seedCompany(fixture, adminId) {
  const existing = db.prepare("SELECT id, usuario_id, activa FROM empresas WHERE correo = ?").get(fixture.email);
  if (existing) {
    if (!existing.activa || existing.usuario_id == null) throw new Error(`La empresa ${fixture.name} existe sin una cuenta activa.`);
    return;
  }

  const userId = createUser(fixture);
  const request = db.prepare(`
    INSERT INTO solicitudes_empresa (nombre, correo, provincia, descripcion, estado, creada_en, decision_motivo, decision_por, decision_en)
    VALUES (?, ?, ?, ?, 'aprobada', ?, 'Empresa ficticia de demostración.', ?, ?)
  `).run(fixture.name, fixture.email, fixture.province, fixture.description, now, adminId, now);
  const company = db.prepare(`
    INSERT INTO empresas (solicitud_id, usuario_id, nombre, correo, provincia, descripcion, tema, activa)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `).run(request.lastInsertRowid, userId, fixture.name, fixture.email, fixture.province, fixture.description, fixture.theme);
  const approved = fixture.state === "aprobada";
  const plan = db.prepare("INSERT INTO planes_empresa (empresa_id, destacado) VALUES (?, ?)").run(company.lastInsertRowid, Number(approved));
  const [title, description, location, type, itinerary, price] = fixture.plan;
  db.prepare(`
    INSERT INTO versiones_plan (
      plan_id, titulo, descripcion, provincia, ubicacion, tipo, itinerario, precio_centavos, estado,
      actualizada_en, enviada_en, decision_motivo, decision_por, decision_en
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(plan.lastInsertRowid, title, description, fixture.province, location, type, itinerary, price,
    fixture.state, now, now, approved ? "Plan aprobado para la demostración." : null, approved ? adminId : null, approved ? now : null);
}

try {
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const file of ["account-schema.sql", "company-schema.sql", "plan-schema.sql"]) {
      db.exec(readFileSync(new URL(file, import.meta.url), "utf8"));
    }

    const adminId = seedAdmin();
    for (const fixture of companies) seedCompany(fixture, adminId);
    db.prepare(`
      INSERT INTO solicitudes_empresa (nombre, correo, provincia, descripcion, tour, creada_en)
      SELECT 'Rutas del Istmo', correo, 'Panamá Oeste', 'Rutas guiadas para descubrir la historia local.',
             'Recorrido cultural a pie.', ?
      FROM (SELECT 'rutas@touristmo-demo.test' AS correo)
      WHERE NOT EXISTS (SELECT 1 FROM solicitudes_empresa s WHERE s.correo = 'rutas@touristmo-demo.test')
        AND NOT EXISTS (SELECT 1 FROM usuarios u WHERE u.correo = 'rutas@touristmo-demo.test')
    `).run(now);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
} finally {
  db.close();
}

console.log("Datos de demostración listos. Cuentas ficticias:");
for (const account of [admin, ...companies]) console.log(`  ${account.name} · ${account.email}`);
