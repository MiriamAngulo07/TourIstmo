'use client';
import { startTransition as startDecisionTransition } from "react";
import { useActionState } from 'react';
import Link from 'next/link';
import { lookupActivation, activate, decide, reissue, saveProfile, sendInterest, type FormResult } from '@/app/empresas/actions';
import type { Company } from '@/lib/companies';
// Keep this display list in sync with the server validation list.
const provinces=['Bocas del Toro','Chiriquí','Coclé','Colón','Darién','Herrera','Los Santos','Panamá','Panamá Oeste','Veraguas','Guna Yala','Ngäbe-Buglé','Emberá-Wounaan','Naso Tjër Di','Madungandí','Wargandí'];
const input='mt-1 w-full rounded-xl border border-border bg-white px-3 py-3 text-navy focus:outline-orange';
const button='rounded-full bg-navy px-5 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50';
const card='space-y-5 rounded-2xl border border-border bg-white p-6 shadow-sm';
function Status({state}:{state:FormResult}){return state.message?<div role={state.ok?'status':'alert'} className={`rounded-xl p-3 text-sm ${state.ok?'bg-green/15 text-navy':'bg-red-50 text-red-800'}`}>{state.message}{state.token&&<><label className="mt-3 block font-semibold">Código de un solo uso (24 horas)<input className={input} value={state.token} readOnly onFocus={e=>e.currentTarget.select()}/></label><p className="mt-2">Cópialo ahora y compártelo solo con el contacto verificado. No se guarda en texto claro. Después, recarga la bandeja para actualizar su estado.</p><Link href="/empresas/activar" className="mt-2 inline-block underline">Página de activación</Link></>}</div>:null;}
export function InterestForm(){const [state,action,pending]=useActionState(sendInterest,{});return <form action={action} className={card}>
<label className="block font-semibold">Nombre comercial<input className={input} name="nombre" required minLength={2} maxLength={100}/></label>
<label className="block font-semibold">Correo de contacto<input className={input} name="correo" type="email" required maxLength={254}/></label>
<label className="block font-semibold">Provincia o comarca<select className={input} name="provincia" required defaultValue=""><option value="" disabled>Selecciona una opción</option>{provinces.map(p=><option key={p}>{p}</option>)}</select></label>
<label className="block font-semibold">Descripción de los servicios<textarea className={input} name="descripcion" required minLength={10} maxLength={2000} rows={4}/></label>
<label className="block font-semibold">Tour que te gustaría ofrecer (opcional)<textarea className={input} name="tour" maxLength={2000} rows={3}/></label>
<p className="text-sm text-muted">El correo se usa para gestionar la solicitud; no se publica automáticamente.</p><Status state={state}/><button disabled={pending||state.ok} className={button}>{pending?'Enviando…':'Enviar solicitud'}</button></form>;}
export function DecisionForm({id}:{id:number}) {
  const [state, action, pending] = useActionState(decide, {});

  return (
    <form
      action={action}
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();

        if (pending || state.ok) return;

        const submitter = (event.nativeEvent as SubmitEvent).submitter;

        if (!(submitter instanceof HTMLButtonElement)) return;

        const decision = submitter.value;

        if (decision !== "aprobada" && decision !== "rechazada") return;

        const data = new FormData(event.currentTarget);
        data.set("decision", decision);

        startDecisionTransition(() => {
          action(data);
        });
      }}
    >
      <input type="hidden" name="id" value={id}/>

      <label className="block font-semibold">
        Motivo de la decisión
        <textarea
          className={input}
          name="motivo"
          required
          minLength={3}
          maxLength={500}
          rows={2}
        />
      </label>

      <Status state={state}/>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          value="aprobada"
          disabled={pending || state.ok}
          className={button}
        >
          {pending ? "Procesando..." : "Aprobar"}
        </button>

        <button
          type="submit"
          value="rechazada"
          disabled={pending || state.ok}
          className="rounded-full border border-red-400 px-5 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
        >
          {pending ? "Procesando..." : "Rechazar"}
        </button>
      </div>
    </form>
  );
}

export function RenewForm({id}:{id:number}){const [state,action,pending]=useActionState(reissue,{});return <form action={action} className="space-y-3"><input type="hidden" name="id" value={id}/><Status state={state}/><button disabled={pending} className={button}>Emitir nuevo código</button></form>;}
export function ActivationForm() {
  const [verified, verifyAction, verifying] =
    useActionState(lookupActivation, {});

  const [state, action, pending] =
    useActionState(activate, {});

  if (!verified.ok || !verified.activationCode) {
    return (
      <form action={verifyAction} className={card}>
        <p className="text-sm font-semibold text-muted">
          Paso 1 de 2
        </p>

        <label className="block font-semibold">
          Codigo de activacion
          <input
            className={input}
            name="token"
            required
            minLength={64}
            maxLength={64}
            autoComplete="off"
            spellCheck={false}
            placeholder="Introduce el codigo recibido"
          />
        </label>

        <Status state={verified}/>

        <button className={button} disabled={verifying}>
          {verifying ? "Verificando..." : "Verificar codigo"}
        </button>
      </form>
    );
  }

  return (
    <form action={action} className={card}>
      <p className="text-sm font-semibold text-muted">
        Paso 2 de 2
      </p>

      <div className="rounded-xl bg-green/15 p-3 text-sm font-semibold">
        Codigo verificado correctamente.
      </div>

      <input
        type="hidden"
        name="token"
        value={verified.activationCode}
      />

      <label className="block font-semibold">
        Correo registrado
        <input
          className={input + " bg-gray-100 cursor-not-allowed"}
          name="correo"
          type="email"
          value={verified.correo ?? ""}
          readOnly
          autoComplete="username"
        />
      </label>

      <p className="text-sm text-muted">
        Este correo corresponde a tu solicitud aprobada.
      </p>

      <label className="block font-semibold">
        Nueva contraseña
        <input
          className={input}
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
        />
      </label>

      <label className="block font-semibold">
        Confirma tu contraseña
        <input
          className={input}
          name="confirmacion"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
        />
      </label>

      <Status state={state}/>

      {state.ok ? (
        <Link className={button} href="/login">
          Iniciar sesión
        </Link>
      ) : (
        <button className={button} disabled={pending}>
          {pending ? "Activando..." : "Activar cuenta"}
        </button>
      )}
    </form>
  );
}

export function ProfileForm({company}:{company:Company}){const [state,action,pending]=useActionState(saveProfile,{});return <form action={action} className={card}><label className="block font-semibold">Descripción de la empresa<textarea className={input} name="descripcion" defaultValue={company.descripcion} required minLength={10} maxLength={2000} rows={5}/></label><label className="block font-semibold">Correo público (opcional)<input className={input} type="email" name="contacto_publico" defaultValue={company.contacto_publico} maxLength={254}/></label><fieldset><legend className="mb-3 font-semibold">Apariencia de la página</legend><div className="grid gap-3 sm:grid-cols-3">{[{id:'mar',label:'Mar',bg:'bg-teal'},{id:'bosque',label:'Bosque',bg:'bg-[#42684D]'},{id:'atardecer',label:'Atardecer',bg:'bg-[#A54E27]'}].map(t=><label key={t.id} className="rounded-xl border border-border p-3"><span className={`mb-3 block h-12 rounded-lg ${t.bg}`}/><input type="radio" name="tema" value={t.id} defaultChecked={company.tema===t.id} required/> {t.label}</label>)}</div></fieldset><Status state={state}/><button className={button} disabled={pending}>{pending?'Guardando…':'Guardar perfil'}</button></form>;}
