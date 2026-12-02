import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { completeActivation, listRequests, ownCompany, reviewRequest, submitInterest } from "../lib/company-store.mjs";
import { highlightPlan, listOwnPlans, listPlanReviews, listPublishedPlans, PlanError, reviewPlan, savePlan } from "../lib/plan-store.mjs";

const fields = {
  titulo: "Recorrido por la montaña",
  descripcion: "Recorre este sendero con un guía local.",
  provincia: "Coclé",
  ubicacion: "El Valle de Antón",
  tipo: "Aventura",
  itinerario: "Ascenso a la cima y regreso por el sendero principal.",
  precio: "35,50",
};

function setup(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  for (const schema of ["account", "company", "plan"]) {
    db.exec(readFileSync(new URL(`../scripts/${schema}-schema.sql`, import.meta.url), "utf8"));
  }
  db.exec(`
    INSERT INTO usuarios (id, correo, nombre, password_hash) VALUES (1, 'admin@example.test', 'Administración', 'fixture');
    INSERT INTO administradores (usuario_id) VALUES (1);
  `);

  function activateCompany(name, email) {
    submitInterest(db, { nombre: name, correo: email, provincia: "Coclé", descripcion: "Operador de rutas locales." });
    const request = listRequests(db, 1).find(({ correo }) => correo === email);
    const token = reviewRequest(db, 1, request.id, "aprobada", "Datos verificados.");
    return completeActivation(db, token, email, "fixture");
  }

  return {
    db,
    owner: activateCompany("Empresa A", "a@example.test"),
    other: activateCompany("Empresa B", "b@example.test"),
  };
}

test("solo la empresa propietaria gestiona el plan y solo un administrador puede publicarlo", (t) => {
  const { db, owner, other } = setup(t);
  const { id } = savePlan(db, owner, null, null, fields, false);
  const draft = listOwnPlans(db, owner)[0];

  assert.equal(draft.estado, "borrador");
  assert.deepEqual(listOwnPlans(db, other), []);
  assert.deepEqual(listPlanReviews(db, 1), []);
  assert.deepEqual(listPublishedPlans(db), []);
  assert.throws(() => highlightPlan(db, owner, id, true), PlanError);
  assert.throws(() => savePlan(db, other, id, draft.id, fields, true), PlanError);
  assert.throws(() => savePlan(db, owner, id, draft.id, { ...fields, precio: "35.555" }, true), PlanError);

  const update = savePlan(db, owner, id, draft.id, fields, false);
  assert.equal(update.estado, "borrador");
  assert.throws(() => savePlan(db, owner, id, draft.id, fields, true), /Recarga/);
  const freshDraft = listOwnPlans(db, owner)[0];
  savePlan(db, owner, id, freshDraft.id, fields, true);
  const [pending] = listPlanReviews(db, 1);
  assert.equal(pending.estado, "pendiente");
  assert.deepEqual(listPublishedPlans(db), []);
  assert.throws(() => savePlan(db, owner, id, pending.id, fields, true), /ya está en revisión/);
  assert.throws(() => listPlanReviews(db, owner), PlanError);
  assert.throws(() => reviewPlan(db, other, pending.id, "aprobada", "Motivo válido"), PlanError);
  assert.throws(() => reviewPlan(db, 1, pending.id, "aprobada", ""), PlanError);

  reviewPlan(db, 1, pending.id, "aprobada", "Datos verificados.", 1000);
  const [approved] = listPlanReviews(db, 1);
  assert.equal(approved.decision_por, 1);
  assert.equal(approved.responsable_correo, "admin@example.test");
  assert.equal(approved.decision_motivo, "Datos verificados.");
  assert.equal(approved.decision_en, 1000);
  assert.throws(() => reviewPlan(db, 1, pending.id, "rechazada", "Decisión duplicada."), PlanError);

  const companyId = ownCompany(db, owner).id;
  assert.deepEqual(listPublishedPlans(db, ownCompany(db, other).id), []);
  assert.equal(listPublishedPlans(db, companyId)[0].precio_centavos, 3550);
  assert.throws(() => highlightPlan(db, other, id, true), PlanError);
  highlightPlan(db, owner, id, true);
  assert.equal(listPublishedPlans(db, companyId)[0].destacado, 1);
  highlightPlan(db, owner, id, false);
  assert.equal(listPublishedPlans(db, companyId)[0].destacado, 0);
});

test("las revisiones conservan la ficha aprobada y la misma URL hasta una nueva aprobación", (t) => {
  const { db, owner } = setup(t);
  const { id } = savePlan(db, owner, null, null, fields, true);
  const first = listOwnPlans(db, owner)[0];
  reviewPlan(db, 1, first.id, "aprobada", "Versión inicial.", 1000);
  const [initial] = listPublishedPlans(db);

  const edit = { ...fields, precio: "", ubicacion: "Altos del María", provincia: "Panamá Oeste", itinerario: "Recorrido de dos horas por el bosque." };
  const result = savePlan(db, owner, id, first.id, edit, false);
  assert.equal(result.estado, "pendiente");
  assert.deepEqual(listPublishedPlans(db), [initial]);

  const pending = listOwnPlans(db, owner)[0];
  reviewPlan(db, 1, pending.id, "rechazada", "Confirma el punto de encuentro.", 2000);
  assert.deepEqual(listPublishedPlans(db), [initial]);

  savePlan(db, owner, id, pending.id, edit, true);
  const resubmitted = listOwnPlans(db, owner)[0];
  reviewPlan(db, 1, resubmitted.id, "aprobada", "Ubicación confirmada.", 3000);
  const [published] = listPublishedPlans(db);
  assert.equal(published.id, id);
  assert.equal(published.ubicacion, edit.ubicacion);
  assert.equal(published.itinerario, edit.itinerario);
  assert.equal(published.precio_centavos, null);
  assert.equal(listPlanReviews(db, 1).length, 3);
  db.prepare("UPDATE empresas SET activa = 0 WHERE id = ?").run(published.empresa_id);
  assert.deepEqual(listPublishedPlans(db), []);
});
