import { authEnabled, currentViewer } from '@/lib/session';
import { redirect, notFound } from 'next/navigation';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { isAdmin, ownCompany } from './company-store.mjs';

type SQLValue = string | number | bigint | null;
type Statement = { get(...args: SQLValue[]): any; all(...args: SQLValue[]): any[]; run(...args: SQLValue[]): {changes: number|bigint;lastInsertRowid: number|bigint} };
type Database = {prepare(sql:string): Statement; exec(sql:string):void; close():void};
export type Company = {id:number; nombre:string; provincia:string; descripcion:string; contacto_publico:string; tema:string};
export type RequestRow = {id:number;nombre:string;correo:string;provincia:string;descripcion:string;tour:string;estado:string;creada_en:number;decision_motivo:string|null;decision_en:number|null;responsable:string|null;activa?:number};
export function companiesEnabled() {
  if(!authEnabled() || !existsSync(resolve('data','touristmo.sqlite'))) return false;
  const sqlite=process.getBuiltinModule?.('node:sqlite') as {DatabaseSync:new(path:string,options:{readOnly:boolean})=>Database}|undefined;
  if(!sqlite) return false;
  const db=new sqlite.DatabaseSync(resolve('data','touristmo.sqlite'),{readOnly:true});
  try{return Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='empresas'").get());}finally{db.close();}
}
export function companyDb() {
  if(!companiesEnabled()) throw new Error('Módulo de empresas no habilitado.');
  const sqlite=process.getBuiltinModule?.('node:sqlite') as {DatabaseSync:new(path:string,options:{timeout:number})=>Database}|undefined;
  if(!sqlite) throw new Error('Se requiere Node.js 24 o superior.');
  const db=new sqlite.DatabaseSync(resolve('data','touristmo.sqlite'),{timeout:5000});
  db.exec('PRAGMA foreign_keys=ON');
  return db;
}
export async function requireAdmin() {
  if(!companiesEnabled()) notFound();
  const viewer=await currentViewer();
  if(!viewer) redirect('/login');
  const db=companyDb();
  try { if(!isAdmin(db,viewer.id)) notFound(); } finally { db.close(); }
  return viewer;
}
export async function requireCompany() {
  if(!companiesEnabled()) notFound();
  const viewer=await currentViewer();
  if(!viewer) redirect('/login');
  const db=companyDb();
  try { const company=ownCompany(db,viewer.id) as Company|null; if(!company) notFound(); return {viewer,company}; } finally {db.close();}
}
