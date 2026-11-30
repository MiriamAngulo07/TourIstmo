import { mkdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { normalizeEmail } from '../lib/account-password.mjs';
mkdirSync(new URL('../data/',import.meta.url),{recursive:true});
const db=new DatabaseSync(new URL('../data/touristmo.sqlite',import.meta.url));
try {
  db.exec(readFileSync(new URL('./account-schema.sql',import.meta.url),'utf8'));
  db.exec(readFileSync(new URL('./company-schema.sql',import.meta.url),'utf8'));
  db.exec(readFileSync(new URL('./plan-schema.sql',import.meta.url),'utf8'));
  if(process.argv[2]) {
    const correo=normalizeEmail(process.argv[2]);
    const account=correo&&db.prepare('SELECT id FROM usuarios WHERE correo=?').get(correo);
    if(!account) throw new Error('Primero crea la cuenta administrativa con scripts/create_account.mjs.');
    if(db.prepare('SELECT 1 FROM empresas WHERE usuario_id=?').get(account.id)) throw new Error('Una cuenta empresarial no puede convertirse en administradora con este script.');
    db.prepare('INSERT OR IGNORE INTO administradores(usuario_id) VALUES (?)').run(account.id);
    console.log('Permiso administrativo asignado.');
  }
  console.log('Tablas de empresas y planes listas.');
} finally { db.close(); }
