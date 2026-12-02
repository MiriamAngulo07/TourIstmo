// Contrato de integración: Integrante 2 reemplaza el contenido por los planes
// aprobados de companyId. Nunca mostrar borradores ni versiones pendientes.
export function CompanyPlans({companyId}:{companyId:number}){
 return <p className="rounded-xl bg-background p-5 text-muted" data-company-id={companyId}>Los planes aprobados de esta empresa se mostrarán aquí cuando se integre el módulo de planes.</p>;
}
