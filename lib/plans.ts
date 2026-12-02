import { notFound } from "next/navigation";
import { companyDb, companiesEnabled } from "@/lib/companies";
import { listPublishedPlans } from "@/lib/plan-store.mjs";

export type PlanStatus = "borrador" | "pendiente" | "aprobada" | "rechazada";

export type PlanFields = {
  titulo: string;
  descripcion: string;
  provincia: string;
  ubicacion: string;
  tipo: string;
  itinerario: string;
  precio_centavos: number | null;
};

export type PlanVersion = PlanFields & {
  id: number;
  plan_id: number;
  estado: PlanStatus;
  enviada_en: number | null;
  decision_motivo: string | null;
  decision_en: number | null;
};

export type OwnPlan = PlanVersion & {
  destacado: number;
  publicada_id: number | null;
};

export type PlanReview = PlanVersion & {
  empresa_nombre: string;
  empresa_id: number;
  responsable: string | null;
  responsable_correo: string | null;
};

export type PublishedPlan = PlanFields & {
  id: number;
  destacado: number;
  empresa_id: number;
  empresa_nombre: string;
};

type Database = ReturnType<typeof companyDb>;

export function planSchemaReady(db: Database) {
  return Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'versiones_plan'").get());
}

export function withPlanDb<T>(readOrWrite: (db: Database) => T): T {
  const db = companyDb();
  try {
    if (!planSchemaReady(db)) notFound();
    return readOrWrite(db);
  } finally {
    db.close();
  }
}

export function publishedPlans(companyId: number | null = null) {
  if (!companiesEnabled()) return [];
  const db = companyDb();
  try {
    return planSchemaReady(db) ? listPublishedPlans(db, companyId) as PublishedPlan[] : [];
  } finally {
    db.close();
  }
}
