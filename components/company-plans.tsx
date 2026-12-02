import Link from "next/link";
import { formatPlanPrice } from "@/lib/plan-display";
import { publishedPlans } from "@/lib/plans";

export function CompanyPlans({ companyId }: { companyId: number }) {
  const plans = publishedPlans(companyId);
  if (plans.length === 0) return <p className="text-muted">Esta empresa todavía no tiene planes publicados.</p>;

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {plans.map((plan) => (
        <li key={plan.id} className="space-y-2 rounded-xl border border-border p-4">
          {Boolean(plan.destacado) && <span className="inline-block rounded-full bg-orange/15 px-3 py-1 text-xs font-semibold">Destacado</span>}
          <h3 className="break-words text-lg font-bold">
            <Link className="text-teal-text hover:underline" href={`/planes/plan-${plan.id}`}>{plan.titulo}</Link>
          </h3>
          <p className="text-sm text-muted">{plan.provincia} · {plan.tipo}</p>
          <p className="line-clamp-3 break-words text-sm">{plan.descripcion}</p>
          <p className="font-semibold">{formatPlanPrice(plan.precio_centavos == null ? null : plan.precio_centavos / 100)}</p>
        </li>
      ))}
    </ul>
  );
}
