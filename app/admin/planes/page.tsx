import Link from "next/link";
import { CompanyShell } from "@/components/company-ui";
import { PlanDecisionForm } from "@/components/plan-forms";
import { PlanStatusBadge } from "@/components/plan-status";
import { requireAdmin } from "@/lib/companies";
import { formatPlanPrice } from "@/lib/plan-display";
import { listPlanReviews } from "@/lib/plan-store.mjs";
import { withPlanDb, type PlanReview } from "@/lib/plans";

export const dynamic = "force-dynamic";

const date = new Intl.DateTimeFormat("es-PA", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Panama" });

function ReviewDetails({ plan }: { plan: PlanReview }) {
  const price = plan.precio_centavos == null ? null : plan.precio_centavos / 100;
  return (
    <div className="space-y-3">
      <p className="whitespace-pre-wrap break-words">{plan.descripcion}</p>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div><dt className="font-semibold">Ubicación</dt><dd className="break-words">{plan.ubicacion ? `${plan.ubicacion}, ${plan.provincia}` : plan.provincia}</dd></div>
        <div><dt className="font-semibold">Actividad</dt><dd>{plan.tipo}</dd></div>
        <div><dt className="font-semibold">Precio de referencia</dt><dd>{formatPlanPrice(price)}</dd></div>
        {plan.enviada_en !== null && <div><dt className="font-semibold">Enviado</dt><dd>{date.format(plan.enviada_en)}</dd></div>}
      </dl>
      {plan.itinerario && <p className="whitespace-pre-wrap break-words"><strong>Itinerario</strong><br />{plan.itinerario}</p>}
    </div>
  );
}

export default async function AdminPlanPage({ searchParams }: { searchParams: Promise<{ resultado?: string }> }) {
  const admin = await requireAdmin();
  const plans = withPlanDb((db) => listPlanReviews(db, admin.id) as PlanReview[]);
  const pending = plans.filter((plan) => plan.estado === "pendiente");
  const reviewed = plans.filter((plan) => plan.estado !== "pendiente");
  const { resultado } = await searchParams;
  const message = resultado === "aprobada" ? "Versión aprobada y publicada." : resultado === "rechazada" ? "Rechazo registrado." : null;

  return (
    <CompanyShell title="Revisión de planes" description="Revisa las propuestas de las empresas y registra tu decisión.">
      <Link href="/cuenta" className="mb-5 inline-block text-sm font-semibold text-teal-text hover:underline">← Mi cuenta</Link>
      {message && <p role="status" className="mb-5 rounded-xl bg-green/15 p-3 text-sm font-semibold text-teal-text">{message}</p>}
      <h2 className="mb-4 text-xl font-bold text-navy">Pendientes ({pending.length})</h2>
      {pending.length === 0 && <p className="text-muted">No hay planes pendientes de revisión.</p>}
      <div className="space-y-4">
        {pending.map((plan) => (
          <article key={plan.id} className="space-y-4 rounded-2xl border border-border bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="break-words text-lg font-bold text-navy">{plan.titulo}</h3>
              <PlanStatusBadge status={plan.estado} />
            </div>
            <p className="text-sm text-muted">{plan.empresa_nombre}</p>
            <ReviewDetails plan={plan} />
            <PlanDecisionForm version={plan.id} />
          </article>
        ))}
      </div>
      <h2 className="mb-4 mt-8 text-xl font-bold text-navy">Historial de decisiones</h2>
      {reviewed.length === 0 && <p className="text-muted">Aún no se han registrado decisiones.</p>}
      <div className="space-y-3">
        {reviewed.map((plan) => (
          <details key={plan.id} className="rounded-2xl border border-border bg-white p-5">
            <summary className="cursor-pointer break-words font-semibold text-navy">
              {plan.titulo} · {plan.empresa_nombre} <PlanStatusBadge status={plan.estado} />
            </summary>
            <div className="mt-4 space-y-3">
              <p className="whitespace-pre-wrap break-words"><strong>Motivo</strong> · {plan.decision_motivo}</p>
              <p className="break-words text-sm text-muted">{plan.responsable} ({plan.responsable_correo}) · {plan.decision_en === null ? "" : date.format(plan.decision_en)}</p>
              <ReviewDetails plan={plan} />
            </div>
          </details>
        ))}
      </div>
    </CompanyShell>
  );
}
