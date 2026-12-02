import { createHash, randomBytes } from 'node:crypto';
export const provinces = ['Bocas del Toro','Chiriquí','Coclé','Colón','Darién','Herrera','Los Santos','Panamá','Panamá Oeste','Veraguas','Guna Yala','Ngäbe-Buglé','Emberá-Wounaan','Naso Tjër Di','Madungandí','Wargandí'];
export const themes = ['mar','bosque','atardecer'];
const digest = token => createHash('sha256').update(token).digest('hex');
export class CompanyError extends Error {}
const fail = message => { throw new CompanyError(message); };
const str = (value, min, max, field) => {
  const s = typeof value === 'string' ? value.trim() : '';
  if (s.length < min || s.length > max) fail(`${field}: utiliza entre ${min} y ${max} caracteres.`);
  return s;
};
export function email(value) {
  const s = str(value, 3, 254, 'Correo').toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) fail('Correo inválido.');
  return s;
}
export function positiveId(value) {
  if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) fail('Identificador inválido.');
  return Number(value);
}
function tx(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const result = fn(); db.exec('COMMIT'); return result; }
  catch (err) { db.exec('ROLLBACK'); throw err; }
}
export function isAdmin(db, userId) {
  return Boolean(db.prepare('SELECT 1 FROM administradores WHERE usuario_id = ?').get(userId));
}
export function ownCompany(db, userId) {
  return db.prepare('SELECT id,nombre,correo,provincia,descripcion,contacto_publico,tema FROM empresas WHERE usuario_id = ? AND activa = 1').get(userId) ?? null;
}
export function submitInterest(db, input, now = Date.now()) {
  const name = str(input.nombre, 2, 100, 'Nombre comercial');
  const mail = email(input.correo);
  const province = str(input.provincia, 1, 40, 'Provincia');
  if (!provinces.includes(province)) fail('Selecciona una provincia o comarca válida.');
  const description = str(input.descripcion, 10, 2000, 'Descripción');
  const tour = str(input.tour, 0, 2000, 'Tour');
  const limit = db.prepare(`INSERT INTO limite_solicitud_empresa VALUES (1,1,?) ON CONFLICT(id) DO UPDATE SET intentos=CASE WHEN ventana_hasta<=? THEN 1 ELSE intentos+1 END, ventana_hasta=CASE WHEN ventana_hasta<=? THEN excluded.ventana_hasta ELSE ventana_hasta END WHERE ventana_hasta<=? OR intentos<30`).run(now+60000,now,now,now);
  if (!limit.changes) fail('Demasiadas solicitudes. Intenta nuevamente más tarde.');
  if (db.prepare("SELECT 1 FROM solicitudes_empresa WHERE correo=? AND estado IN ('pendiente','aprobada')").get(mail) || db.prepare('SELECT 1 FROM usuarios WHERE correo=?').get(mail)) return;
  db.prepare("INSERT INTO solicitudes_empresa(nombre,correo,provincia,descripcion,tour,creada_en) VALUES (?,?,?,?,?,?) ON CONFLICT DO NOTHING").run(name,mail,province,description,tour,now);
}
export function listRequests(db, adminId) {
  if (!isAdmin(db,adminId)) fail('Acceso no autorizado.');
  return db.prepare(`SELECT s.*,u.nombre AS responsable,e.activa FROM solicitudes_empresa s LEFT JOIN usuarios u ON u.id=s.decision_por LEFT JOIN empresas e ON e.solicitud_id=s.id ORDER BY s.creada_en DESC,s.id DESC`).all();
}
export function reviewRequest(db, adminId, requestId, decision, reason, now=Date.now()) {
  const id=positiveId(requestId);
  if (!['aprobada','rechazada'].includes(decision)) fail('Decisión inválida.');
  const motivo=str(reason,3,500,'Motivo');
  return tx(db,()=>{
    if (!isAdmin(db,adminId)) fail('Acceso no autorizado.');
    const req=db.prepare("SELECT * FROM solicitudes_empresa WHERE id=? AND estado='pendiente'").get(id);
    if (!req) fail('La solicitud ya fue revisada o no existe.');
    if(decision==='aprobada' && db.prepare('SELECT 1 FROM usuarios WHERE correo=?').get(req.correo)) fail('El correo ya tiene una cuenta. Revisa el caso antes de aprobar.');
    db.prepare('UPDATE solicitudes_empresa SET estado=?,decision_motivo=?,decision_por=?,decision_en=? WHERE id=?').run(decision,motivo,adminId,now,id);
    if(decision==='rechazada') return null;
    const result=db.prepare('INSERT INTO empresas(solicitud_id,nombre,correo,provincia,descripcion) VALUES (?,?,?,?,?)').run(id,req.nombre,req.correo,req.provincia,req.descripcion);
    return issueToken(db, Number(result.lastInsertRowid), adminId, 'emitido', now);
  });
}
function recordActivationEvent(db, companyId, actorId, event, now) {
  db.prepare(`
    INSERT INTO eventos_activacion_empresa (empresa_id, actor_id, evento, ocurrido_en)
    VALUES (?, ?, ?, ?)
  `).run(companyId, actorId, event, now);
}
function issueToken(db, companyId, adminId, event, now) {
  const token=randomBytes(32).toString('hex');
  db.prepare('INSERT INTO activaciones_empresa(empresa_id,token_hash,expira) VALUES (?,?,?) ON CONFLICT(empresa_id) DO UPDATE SET token_hash=excluded.token_hash,expira=excluded.expira').run(companyId,digest(token),now+24*60*60*1000);
  recordActivationEvent(db, companyId, adminId, event, now);
  return token;
}
export function renewActivation(db, adminId, requestId, now=Date.now()) {
  return tx(db,()=>{
    if(!isAdmin(db,adminId)) fail('Acceso no autorizado.');
    const company=db.prepare('SELECT id FROM empresas WHERE solicitud_id=? AND activa=0 AND usuario_id IS NULL').get(positiveId(requestId));
    if(!company) fail('La cuenta ya está activa o no existe.');
    return issueToken(db, company.id, adminId, 'renovado', now);
  });
}
export function activationTarget(db, rawToken, now=Date.now()) {
  if(typeof rawToken!=='string'||!/^[a-f0-9]{64}$/.test(rawToken)) return null;
  return db.prepare('SELECT e.id,e.correo FROM activaciones_empresa a JOIN empresas e ON e.id=a.empresa_id WHERE a.token_hash=? AND a.expira>? AND e.activa=0 AND e.usuario_id IS NULL').get(digest(rawToken),now)??null;
}
export function completeActivation(db, token, mail, passwordHash, now=Date.now()) {
  return tx(db,()=>{
    const target=activationTarget(db,token,now);
    if(!target||target.correo!==mail) fail('Código de activación inválido, vencido o utilizado.');
    if(db.prepare('SELECT 1 FROM usuarios WHERE correo=?').get(mail)) fail('No se pudo activar la cuenta. Contacta a administración.');
    const company=db.prepare('SELECT nombre FROM empresas WHERE id=?').get(target.id);
    const user=db.prepare('INSERT INTO usuarios(correo,nombre,password_hash) VALUES (?,?,?)').run(mail,company.nombre,passwordHash);
    db.prepare('UPDATE empresas SET usuario_id=?,activa=1 WHERE id=?').run(user.lastInsertRowid,target.id);
    db.prepare('DELETE FROM activaciones_empresa WHERE empresa_id=?').run(target.id);
    const userId = Number(user.lastInsertRowid);
    recordActivationEvent(db, target.id, userId, 'activado', now);
    return userId;
  });
}
export function updateProfile(db,userId,input) {
  const description=str(input.descripcion,10,2000,'Descripción');
  const contact=str(input.contacto_publico,0,254,'Contacto público');
  if(contact) email(contact);
  const theme=str(input.tema,1,30,'Tema');
  if(!themes.includes(theme)) fail('Tema inválido.');
  const result=db.prepare('UPDATE empresas SET descripcion=?,contacto_publico=?,tema=? WHERE usuario_id=? AND activa=1').run(description,contact,theme,userId);
  if(!result.changes) fail('Acceso no autorizado.');
}
export function publicCompany(db,id) {
  return db.prepare('SELECT id,nombre,provincia,descripcion,contacto_publico,tema FROM empresas WHERE id=? AND activa=1').get(positiveId(id))??null;
}
export function publicCompanies(db) {
  return db.prepare('SELECT id,nombre,provincia,descripcion,tema FROM empresas WHERE activa=1 ORDER BY nombre').all();
}
