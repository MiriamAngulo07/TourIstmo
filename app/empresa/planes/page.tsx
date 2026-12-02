import Link from "next/link";
import { CompanyShell } from "@/components/company-ui";
import { HighlightPlanForm, PlanForm } from "@/components/plan-forms";
import { PlanStatusBadge } from "@/components/plan-status";
import { requireCompany } from "@/lib/companies";
import { provinces } from "@/lib/company-store.mjs";
import { activityTypes, listOwnPlans } from "@/lib/plan-store.mjs";
import { withPlanDb, type OwnPlan } from "@/lib/plans";

export const dynamic = "force-dynamic";

const feedback = new Map([
  ["borrador", "Borrador guardado."],
  ["pendiente", "Plan enviado a revisión."],
  ["aprobada", "La versión publicada ya contiene esos datos."],
  ["destacado", "Destacado actualizado."],
]);

export default async function CompanyPlanPage({ searchParams }: { searchParams: Promise<{ resultado?: string }> }) {
  const { viewer, company } = await requireCompany();
  const plans = withPlanDb((db) => listOwnPlans(db, viewer.id) as OwnPlan[]);
  const { resultado } = await searchParams;
  const message = feedback.get(resultado ?? "");

  return (
    <CompanyShell title="Mis planes" description={`Crea y administra los planes de ${company.nombre}.`}>
      <div className="mb-5 flex flex-wrap gap-4 text-sm font-semibold text-teal-text">
        <Link href="/cuenta" className="hover:underline">← Mi cuenta</Link>
        <Link href={`/empresas/${company.id}?tab=planes`} className="hover:underline">Ver mis planes publicados</Link>
      </div>
      {message && <p role="status" className="mb-5 rounded-xl bg-green/15 p-3 text-sm font-semibold text-teal-text">{message}</p>}
      <details className="mb-8 rounded-2xl border border-border bg-white p-5 shadow-sm">
        <summary className="cursor-pointer text-xl font-bold text-navy">Crear un plan</summary>
        <div className="mt-5"><PlanForm provinces={provinces} activities={activityTypes} /></div>
      </details>
      <h2 className="mb-4 text-xl font-bold text-navy">Tus planes</h2>
      {plans.length === 0 && <p className="text-muted">Todavía no has creado un plan.</p>}
      <div className="space-y-4">
        {plans.map((plan) => (
          <article key={plan.plan_id} className="space-y-4 rounded-2xl border border-border bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="mr-auto break-words text-lg font-bold text-navy">{plan.titulo}</h3>
              <PlanStatusBadge status={plan.estado} />
              {Boolean(plan.destacado) && <span className="rounded-full bg-orange/15 px-3 py-1 text-sm font-semibold">Destacado</span>}
            </div>
            <p className="text-sm text-muted">{plan.provincia} · {plan.tipo}</p>
            {plan.estado === "pendiente" && <p className="text-sm text-muted">En revisión por administración.</p>}
            {plan.decision_motivo && <p className="whitespace-pre-wrap break-words text-sm"><strong>Motivo de la decisión</strong> · {plan.decision_motivo}</p>}
            {plan.publicada_id !== null && (
              <div className="flex flex-wrap items-center gap-3">
                <Link href={`/planes/plan-${plan.plan_id}`} className="text-sm font-semibold text-teal-text hover:underline">Ver versión publicada</Link>
                <HighlightPlanForm id={plan.plan_id} highlighted={Boolean(plan.destacado)} />
              </div>
            )}
            {plan.estado !== "pendiente" && (
              <details className="border-t border-border pt-3">
                <summary className="cursor-pointer font-semibold text-teal-text">Editar plan</summary>
                <div className="mt-4">
                  {plan.publicada_id !== null && <p className="mb-4 text-sm text-muted">Los cambios pasan por revisión. Mientras tanto, los visitantes siguen viendo la última versión aprobada.</p>}
                  <PlanForm
                    key={plan.id}
                    plan={{
                      id: plan.id,
                      plan_id: plan.plan_id,
                      publicada_id: plan.publicada_id,
                      titulo: plan.titulo,
                      descripcion: plan.descripcion,
                      provincia: plan.provincia,
                      ubicacion: plan.ubicacion,
                      tipo: plan.tipo,
                      itinerario: plan.itinerario,
                      precio_centavos: plan.precio_centavos,
                    }}
                    provinces={provinces}
                    activities={activityTypes}
                  />
                </div>
              </details>
            )}
          </article>
        ))}
      </div>
    </CompanyShell>
  );
}
