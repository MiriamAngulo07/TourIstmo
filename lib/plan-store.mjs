import { CompanyError, isAdmin, ownCompany, positiveId, provinces } from './company-store.mjs';

export class PlanError extends Error {}
export const activityTypes = ['Aventura', 'Cultural', 'Exploración', 'Acuático', 'Natural', 'Playa', 'Relajación'];

function validateText(value, min, max, label) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text.length < min || text.length > max) {
    throw new PlanError(`${label}: utiliza entre ${min} y ${max} caracteres.`);
  }
  return text;
}

function validatePlan(input) {
  const provincia = validateText(input.provincia, 1, 40, 'Provincia o comarca');
  const tipo = validateText(input.tipo, 1, 30, 'Tipo de actividad');
  if (!provinces.includes(provincia) || !activityTypes.includes(tipo)) {
    throw new PlanError('Selecciona una provincia o comarca y un tipo de actividad válidos.');
  }

  const price = validateText(input.precio, 0, 9, 'Precio de referencia');
  if (price && !/^\d{1,6}(?:[.,]\d{1,2})?$/.test(price)) {
    throw new PlanError('Escribe un precio entre 0 y 999999.99 con hasta dos decimales.');
  }
  const [dollars, cents = ''] = price.replace(',', '.').split('.');
  return {
    titulo: validateText(input.titulo, 3, 100, 'Título'),
    descripcion: validateText(input.descripcion, 10, 2000, 'Descripción'),
    provincia,
    ubicacion: validateText(input.ubicacion, 0, 200, 'Ubicación'),
    tipo,
    itinerario: validateText(input.itinerario, 0, 2000, 'Itinerario'),
    precio_centavos: price ? Number(dollars) * 100 + Number(cents.padEnd(2, '0')) : null,
  };
}

function transaction(db, operation) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = operation();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    if (error instanceof CompanyError) throw new PlanError(error.message);
    throw error;
  }
}

function requireOwner(db, userId) {
  const company = ownCompany(db, userId);
  if (!company) throw new PlanError('Acceso no autorizado.');
  return company;
}

function requireReviewer(db, userId) {
  if (!isAdmin(db, userId)) throw new PlanError('Acceso no autorizado.');
}

const latestVersion = '(SELECT MAX(id) FROM versiones_plan WHERE plan_id = p.id)';
const approvedVersion = "(SELECT MAX(id) FROM versiones_plan WHERE plan_id = p.id AND estado = 'aprobada')";

export function listOwnPlans(db, userId) {
  const company = requireOwner(db, userId);
  return db.prepare(`
    SELECT v.*, p.destacado, ${approvedVersion} AS publicada_id
    FROM planes_empresa p JOIN versiones_plan v ON v.id = ${latestVersion}
    WHERE p.empresa_id = ?
    ORDER BY v.actualizada_en DESC, p.id DESC
  `).all(company.id);
}

export function savePlan(db, userId, planId, versionId, input, submit, now = Date.now()) {
  const fields = validatePlan(input);
  return transaction(db, () => {
    const company = requireOwner(db, userId);
    let id;
    let current;
    if (planId == null) {
      id = Number(db.prepare('INSERT INTO planes_empresa (empresa_id) VALUES (?)').run(company.id).lastInsertRowid);
    } else {
      id = positiveId(planId);
      current = db.prepare(`
        SELECT v.*, ${approvedVersion} AS publicada_id
        FROM planes_empresa p JOIN versiones_plan v ON v.id = ${latestVersion}
        WHERE p.id = ? AND p.empresa_id = ?
      `).get(id, company.id);
      if (!current) throw new PlanError('El plan no está disponible.');
      if (current.id !== positiveId(versionId)) throw new PlanError('El plan cambió. Recarga la página antes de editarlo.');
      if (current.estado === 'pendiente') throw new PlanError('El plan ya está en revisión.');
      if (current.estado === 'aprobada' && Object.entries(fields).every(([key, value]) => current[key] === value)) {
        return { id, estado: 'aprobada' };
      }
    }

    const pending = submit || Boolean(current?.publicada_id);
    const estado = pending ? 'pendiente' : 'borrador';
    const values = [
      fields.titulo, fields.descripcion, fields.provincia, fields.ubicacion, fields.tipo,
      fields.itinerario, fields.precio_centavos, estado, now, pending ? now : null,
    ];
    if (current?.estado === 'borrador') {
      // Replace the draft using a new version ID so a stale form cannot overwrite the edit.
      db.prepare('DELETE FROM versiones_plan WHERE id = ?').run(current.id);
    }
    db.prepare(`
      INSERT INTO versiones_plan (
        titulo, descripcion, provincia, ubicacion, tipo, itinerario,
        precio_centavos, estado, actualizada_en, enviada_en, plan_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(...values, id);
    return { id, estado };
  });
}

export function highlightPlan(db, userId, planId, highlighted) {
  transaction(db, () => {
    const company = requireOwner(db, userId);
    const result = db.prepare(`
      UPDATE planes_empresa AS p SET destacado = ?
      WHERE p.id = ? AND p.empresa_id = ? AND ${approvedVersion} IS NOT NULL
    `).run(Number(highlighted), positiveId(planId), company.id);
    if (!result.changes) throw new PlanError('Solo puedes destacar tus planes aprobados.');
  });
}

export function listPlanReviews(db, userId) {
  requireReviewer(db, userId);
  return db.prepare(`
    SELECT v.*, e.nombre AS empresa_nombre, e.id AS empresa_id,
           u.nombre AS responsable, u.correo AS responsable_correo
    FROM versiones_plan v JOIN planes_empresa p ON p.id = v.plan_id
    JOIN empresas e ON e.id = p.empresa_id
    LEFT JOIN usuarios u ON u.id = v.decision_por
    WHERE v.estado IN ('aprobada', 'rechazada') OR (v.estado = 'pendiente' AND e.activa = 1)
    ORDER BY v.estado <> 'pendiente', v.enviada_en DESC, v.id DESC
  `).all();
}

export function reviewPlan(db, userId, versionId, decision, reason, now = Date.now()) {
  if (decision !== 'aprobada' && decision !== 'rechazada') throw new PlanError('Decisión inválida.');
  const motive = validateText(reason, 3, 500, 'Motivo');

  return transaction(db, () => {
    requireReviewer(db, userId);
    const id = positiveId(versionId);
    const pending = db.prepare(`
      SELECT 1 FROM versiones_plan v JOIN planes_empresa p ON p.id = v.plan_id
      JOIN empresas e ON e.id = p.empresa_id
      WHERE v.id = ? AND v.estado = 'pendiente' AND e.activa = 1
    `).get(id);
    if (!pending) throw new PlanError('La versión ya se revisó o no está disponible.');
    db.prepare(`
      UPDATE versiones_plan SET estado = ?, decision_motivo = ?, decision_por = ?, decision_en = ?
      WHERE id = ?
    `).run(decision, motive, userId, now, id);
  });
}

/** @param {number | null} [companyId] */
export function listPublishedPlans(db, companyId = null) {
  return db.prepare(`
    SELECT p.id, p.destacado, e.id AS empresa_id, e.nombre AS empresa_nombre,
           v.titulo, v.descripcion, v.provincia, v.ubicacion, v.tipo, v.itinerario, v.precio_centavos
    FROM planes_empresa p
    JOIN empresas e ON e.id = p.empresa_id AND e.activa = 1
    JOIN versiones_plan v ON v.id = ${approvedVersion}
    WHERE (? IS NULL OR p.empresa_id = ?)
    ORDER BY CASE WHEN ? IS NOT NULL THEN p.destacado ELSE 0 END DESC, v.decision_en DESC, p.id DESC
  `).all(companyId, companyId, companyId);
}
