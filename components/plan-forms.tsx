"use client";

import { startTransition, useActionState, useState, type ChangeEvent, type FormEvent } from "react";
import { decidePlan } from "@/app/admin/planes/actions";
import { highlightCompanyPlan, saveCompanyPlan } from "@/app/empresa/planes/actions";
import { buttonClass, inputClass } from "@/components/company-ui";
import type { OwnPlan, PlanFields } from "@/lib/plans";

const secondary = "rounded-full border border-border px-5 py-3 text-sm font-semibold text-navy hover:bg-background disabled:opacity-50";

function submitWithButton(event: FormEvent<HTMLFormElement>, action: (data: FormData) => void) {
  event.preventDefault();
  const submitter = (event.nativeEvent as SubmitEvent).submitter;
  const data = new FormData(event.currentTarget, submitter);
  startTransition(() => action(data));
}

type EditablePlan = PlanFields & Pick<OwnPlan, "id" | "plan_id" | "publicada_id">;

export function PlanForm({ plan, provinces, activities }: { plan?: EditablePlan; provinces: string[]; activities: string[] }) {
  const [result, action, pending] = useActionState(saveCompanyPlan, {});
  const [fields, setFields] = useState({
    titulo: plan?.titulo ?? "",
    descripcion: plan?.descripcion ?? "",
    provincia: plan?.provincia ?? "",
    ubicacion: plan?.ubicacion ?? "",
    tipo: plan?.tipo ?? "",
    itinerario: plan?.itinerario ?? "",
    precio: plan?.precio_centavos == null ? "" : (plan.precio_centavos / 100).toFixed(2),
  });

  function field(name: keyof typeof fields) {
    return {
      name,
      value: fields[name],
      className: inputClass,
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const value = event.currentTarget.value;
        setFields((previous) => ({ ...previous, [name]: value }));
      },
    };
  }

  return (
    <form action={action} onSubmit={(event) => submitWithButton(event, action)} className="space-y-4">
      {plan && <><input type="hidden" name="plan" value={plan.plan_id} /><input type="hidden" name="version" value={plan.id} /></>}
      <label className="block font-semibold">Título <input {...field("titulo")} required minLength={3} maxLength={100} /></label>
      <label className="block font-semibold">Descripción <textarea {...field("descripcion")} rows={3} required minLength={10} maxLength={2000} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block font-semibold">Provincia o comarca
          <select {...field("provincia")} required>
            <option value="">Selecciona una opción</option>
            {provinces.map((province) => <option key={province}>{province}</option>)}
          </select>
        </label>
        <label className="block font-semibold">Tipo de actividad
          <select {...field("tipo")} required>
            <option value="">Selecciona una opción</option>
            {activities.map((activity) => <option key={activity}>{activity}</option>)}
          </select>
        </label>
      </div>
      <label className="block font-semibold">Ubicación específica (opcional) <input {...field("ubicacion")} maxLength={200} /></label>
      <label className="block font-semibold">Itinerario (opcional) <textarea {...field("itinerario")} rows={3} maxLength={2000} /></label>
      <label className="block max-w-xs font-semibold">Precio de referencia en USD (opcional)
        <input {...field("precio")} inputMode="decimal" maxLength={9} pattern={String.raw`[0-9]{1,6}([.,][0-9]{1,2})?`} placeholder="Ej. 35.00" />
      </label>
      <div className="flex flex-wrap gap-2">
        {plan?.publicada_id == null && <button type="submit" disabled={pending} className={secondary}>Guardar borrador</button>}
        <button type="submit" name="intent" value="submit" disabled={pending} className={buttonClass}>Enviar a revisión</button>
      </div>
      {result.message && <p role="alert" className="text-sm text-red-800">{result.message}</p>}
    </form>
  );
}

export function HighlightPlanForm({ id, highlighted }: { id: number; highlighted: boolean }) {
  const [result, action, pending] = useActionState(highlightCompanyPlan, {});
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="plan" value={id} />
      <input type="hidden" name="highlight" value={highlighted ? "0" : "1"} />
      <button type="submit" disabled={pending} className={secondary}>{highlighted ? "Quitar destacado" : "Destacar en mi página"}</button>
      {result.message && <p role="alert" className="text-sm text-red-800">{result.message}</p>}
    </form>
  );
}

export function PlanDecisionForm({ version }: { version: number }) {
  const [result, action, pending] = useActionState(decidePlan, {});
  const [reason, setReason] = useState("");
  return (
    <form action={action} onSubmit={(event) => submitWithButton(event, action)} className="space-y-3">
      <input type="hidden" name="version" value={version} />
      <label className="block font-semibold">Motivo de la decisión
        <textarea name="motivo" className={inputClass} rows={2} minLength={3} maxLength={500} required value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" name="decision" value="aprobada" disabled={pending} className={buttonClass}>Aprobar</button>
        <button type="submit" name="decision" value="rechazada" disabled={pending} className={secondary}>Rechazar</button>
      </div>
      {result.message && <p role="alert" className="text-sm text-red-800">{result.message}</p>}
    </form>
  );
}
