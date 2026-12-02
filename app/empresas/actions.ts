'use server';
import { revalidatePath } from 'next/cache';
import { companyDb, companiesEnabled, requireAdmin, requireCompany } from '@/lib/companies';
import { activationTarget, completeActivation, CompanyError, email, renewActivation, reviewRequest, submitInterest, updateProfile } from '@/lib/company-store.mjs';
import { hashPassword } from '@/lib/account-password.mjs';

export type FormResult = {ok?:boolean;message?:string;token?:string};
const failure=(error:unknown):FormResult=>({message:error instanceof CompanyError?error.message:'No se pudo completar la operación. Verifica la configuración o inténtalo nuevamente.'});
const values=(form:FormData)=>({nombre:form.get('nombre'),correo:form.get('correo'),provincia:form.get('provincia'),descripcion:form.get('descripcion'),tour:form.get('tour')});
export async function sendInterest(_prev:FormResult, form:FormData):Promise<FormResult> {
  if(!companiesEnabled()) return {message:'Las solicitudes no están habilitadas.'};
  try {const db=companyDb();try{submitInterest(db,values(form));}finally{db.close();} return {ok:true,message:'Si los datos son elegibles, tu solicitud quedará pendiente de revisión.'};}catch(e){return failure(e);}
}
export async function decide(_prev:FormResult,form:FormData):Promise<FormResult>{
  const admin=await requireAdmin();
  try {const db=companyDb();let token:string|null;try{token=reviewRequest(db,admin.id,form.get('id'),form.get('decision'),form.get('motivo'));}finally{db.close();} return {ok:true,message:token?'Solicitud aprobada. Entrega el código por un canal de contacto verificado.':'Solicitud rechazada. Recarga la bandeja para actualizar el estado.',...(token?{token}:{})};}catch(e){return failure(e);}
}
export async function reissue(_prev:FormResult,form:FormData):Promise<FormResult>{
  const admin=await requireAdmin();
  try {const db=companyDb();let token:string;try{token=renewActivation(db,admin.id,form.get('id'));}finally{db.close();}return {ok:true,message:'Nuevo código emitido. El anterior ya no es válido.',token};}catch(e){return failure(e);}
}

export type ActivationLookupResult = {
  ok?: boolean;
  message?: string;
  correo?: string;
  activationCode?: string;
};

export async function lookupActivation(
  _prev: ActivationLookupResult,
  form: FormData
): Promise<ActivationLookupResult> {
  if (!companiesEnabled()) {
    return {message: 'La activacion no esta habilitada.'};
  }

  const raw = form.get('token');
  const token = typeof raw === 'string' ? raw.trim() : '';

  if (!/^[a-f0-9]{64}$/.test(token)) {
    return {message: 'Codigo invalido, vencido o utilizado.'};
  }

  try {
    const db = companyDb();
    try {
      const target = activationTarget(db, token);

      if (!target) {
        return {message: 'Codigo invalido, vencido o utilizado.'};
      }

      return {
        ok: true,
        correo: target.correo,
        activationCode: token
      };
    } finally {
      db.close();
    }
  } catch {
    return {message: 'No se pudo verificar el codigo.'};
  }
}

export async function activate(_prev:FormResult,form:FormData):Promise<FormResult>{
  if(!companiesEnabled())return {message:'La activación no está habilitada.'};
  try{
    const mail=email(form.get('correo'));const token=form.get('token');const password=form.get('password');
    if(typeof token!=='string'||typeof password!=='string'||password.length<12||password.length>128||password!==form.get('confirmacion'))return {message:'Contraseña de 12 a 128 caracteres; ambas contraseñas deben coincidir.'};
    const db=companyDb();try{const target=activationTarget(db,token.trim());if(!target||target.correo!==mail)return {message:'Código de activación inválido, vencido o utilizado.'};}finally{db.close();}
    const hash=await hashPassword(password);const next=companyDb();try{completeActivation(next,token.trim(),mail,hash);}finally{next.close();}
    return {ok:true,message:'Cuenta activada. Ya puedes iniciar sesión.'};
  }catch(e){return failure(e);}
}
export async function saveProfile(_prev:FormResult,form:FormData):Promise<FormResult>{
  const {viewer,company}=await requireCompany();
  try{const db=companyDb();try{updateProfile(db,viewer.id,{descripcion:form.get('descripcion'),contacto_publico:form.get('contacto_publico'),tema:form.get('tema')});}finally{db.close();}revalidatePath(`/empresas/${company.id}`);return {ok:true,message:'Perfil actualizado.'};}catch(e){return failure(e);}
}
