import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword, verifyPassword } from '../lib/account-password.mjs';
import * as store from '../lib/company-store.mjs';
const request=(correo='contacto@example.test')=>({nombre:'Senderos de prueba',correo,provincia:'Coclé',descripcion:'Tours guiados por las montañas de Panamá.',tour:'Caminata de prueba'});
function setup(t){const db=new DatabaseSync(':memory:');t.after(()=>db.close());db.exec(readFileSync(new URL('../scripts/account-schema.sql',import.meta.url),'utf8'));db.exec(readFileSync(new URL('../scripts/company-schema.sql',import.meta.url),'utf8'));db.exec("INSERT INTO usuarios(id,correo,nombre,password_hash) VALUES (1,'admin@example.test','Admin','fixture'),(2,'visitante@example.test','Visitante','fixture');INSERT INTO administradores VALUES (1)");return db;}
test('solicitud válida pendiente, rechazo y registro del responsable',t=>{const db=setup(t);store.submitInterest(db,request(),1000);store.submitInterest(db,request(),1001);const rows=store.listRequests(db,1);assert.equal(rows.length,1);assert.equal(rows[0].estado,'pendiente');assert.throws(()=>store.listRequests(db,2),store.CompanyError);assert.throws(()=>store.reviewRequest(db,2,rows[0].id,'aprobada','No autorizado'),store.CompanyError);assert.equal(store.reviewRequest(db,1,rows[0].id,'rechazada','Falta documentación',2000),null);const row=store.listRequests(db,1)[0];assert.equal(row.estado,'rechazada');assert.equal(row.responsable,'Admin');assert.equal(row.decision_en,2000);assert.equal(store.publicCompanies(db).length,0);});
test('aprobación, activación real compatible con login base y token de un uso',async t=>{const db=setup(t);store.submitInterest(db,request());const id=store.listRequests(db,1)[0].id;const token=store.reviewRequest(db,1,id,'aprobada','Datos verificados');assert.match(token,/^[a-f0-9]{64}$/);assert.notEqual(db.prepare('SELECT token_hash FROM activaciones_empresa').get().token_hash,token);assert.equal(store.publicCompanies(db).length,0);assert.throws(()=>store.reviewRequest(db,1,id,'aprobada','Duplicada'),store.CompanyError);const hash=await hashPassword('Example-passphrase-2026!');assert.equal(await verifyPassword('Example-passphrase-2026!',hash),true);assert.throws(()=>store.completeActivation(db,token,'otro@example.test',hash),store.CompanyError);const uid=store.completeActivation(db,token,'contacto@example.test',hash);assert.equal(db.prepare('SELECT password_hash FROM usuarios WHERE id=?').get(uid).password_hash,hash);assert.equal(store.activationTarget(db,token),null);assert.throws(()=>store.completeActivation(db,token,'contacto@example.test',hash),store.CompanyError);assert.equal(store.publicCompanies(db).length,1);const company=store.ownCompany(db,uid);assert.equal(company.nombre,'Senderos de prueba');assert.equal(store.isAdmin(db,uid),false);assert.equal(store.publicCompany(db,company.id).correo,undefined);assert.throws(()=>store.updateProfile(db,2,{descripcion:'Cambios no autorizados',contacto_publico:'',tema:'mar'}),store.CompanyError);store.updateProfile(db,uid,{descripcion:'Nuevo perfil actualizado correctamente.',contacto_publico:'publico@example.test',tema:'bosque'});assert.equal(store.publicCompany(db,company.id).tema,'bosque');assert.equal(store.publicCompany(db,company.id).contacto_publico,'publico@example.test');});
test('renovación revoca código anterior, expiración y datos inválidos',t=>{const db=setup(t);assert.throws(()=>store.submitInterest(db,{...request(),provincia:'Inexistente'}),store.CompanyError);assert.throws(()=>store.submitInterest(db,{...request(),correo:'mal'}),store.CompanyError);store.submitInterest(db,request(),1000);const id=store.listRequests(db,1)[0].id;const old=store.reviewRequest(db,1,id,'aprobada','Verificada',2000);const fresh=store.renewActivation(db,1,id,3000);assert.equal(store.activationTarget(db,old,3001),null);assert.ok(store.activationTarget(db,fresh,3001));assert.equal(store.activationTarget(db,fresh,3000+86400000),null);assert.throws(()=>store.renewActivation(db,2,id),store.CompanyError);});
test('límite de solicitudes y aislamiento entre empresas',t=>{const db=setup(t);for(let i=0;i<30;i++)store.submitInterest(db,request(`test${i}@example.test`),1000);assert.throws(()=>store.submitInterest(db,request('exceso@example.test'),1001),store.CompanyError);const rows=store.listRequests(db,1);const a=rows[0],b=rows[1];const ta=store.reviewRequest(db,1,a.id,'aprobada','Verificada',2000),tb=store.reviewRequest(db,1,b.id,'aprobada','Verificada',2000);const ua=store.completeActivation(db,ta,a.correo,'fixture',3000),ub=store.completeActivation(db,tb,b.correo,'fixture',3000);const before=store.ownCompany(db,ub);store.updateProfile(db,ua,{descripcion:'Solo cambia mi empresa',contacto_publico:'',tema:'atardecer'});assert.deepEqual(store.ownCompany(db,ub),before);});

test('la emisión, renovación y activación registran actor y fecha sin guardar el código', (t) => {
  const db = setup(t);
  store.submitInterest(db, request(), 1_000);
  const { id: requestId } = store.listRequests(db, 1)[0];
  const original = store.reviewRequest(db, 1, requestId, 'aprobada', 'Verificada', 2_000);

  assert.throws(() => store.renewActivation(db, 2, requestId, 2_500), store.CompanyError);
  const renewed = store.renewActivation(db, 1, requestId, 3_000);
  assert.throws(
    () => store.completeActivation(db, original, 'contacto@example.test', 'fixture', 3_500),
    store.CompanyError,
  );
  const userId = store.completeActivation(db, renewed, 'contacto@example.test', 'fixture', 4_000);
  const { id: companyId } = store.ownCompany(db, userId);
  const events = db.prepare('SELECT * FROM eventos_activacion_empresa ORDER BY id').all();
  assert.deepEqual(events.map((event) => ({ ...event })), [
    { id: 1, empresa_id: companyId, actor_id: 1, evento: 'emitido', ocurrido_en: 2_000 },
    { id: 2, empresa_id: companyId, actor_id: 1, evento: 'renovado', ocurrido_en: 3_000 },
    { id: 3, empresa_id: companyId, actor_id: userId, evento: 'activado', ocurrido_en: 4_000 },
  ]);
  assert.equal(db.prepare('SELECT COUNT(*) AS total FROM activaciones_empresa').get().total, 0);
});
