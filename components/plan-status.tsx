import type { PlanStatus } from "@/lib/plans";

const statuses: Record<PlanStatus, { label: string; color: string }> = {
  borrador: { label: "Borrador", color: "bg-background text-navy" },
  pendiente: { label: "Pendiente", color: "bg-orange/15 text-navy" },
  aprobada: { label: "Aprobado", color: "bg-green/20 text-teal-text" },
  rechazada: { label: "Rechazado", color: "bg-red-50 text-red-800" },
};

export function PlanStatusBadge({ status }: { status: PlanStatus }) {
  const { label, color } = statuses[status];
  return <span className={`rounded-full px-3 py-1 text-sm font-semibold ${color}`}>{label}</span>;
}
