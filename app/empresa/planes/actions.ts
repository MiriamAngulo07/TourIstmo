"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCompany } from "@/lib/companies";
import { withPlanDb } from "@/lib/plans";
import { highlightPlan, PlanError, savePlan } from "@/lib/plan-store.mjs";

export type PlanFormResult = { message?: string };

export async function saveCompanyPlan(_previous: PlanFormResult, form: FormData): Promise<PlanFormResult> {
  const { viewer } = await requireCompany();
  const input = {
    titulo: form.get("titulo"),
    descripcion: form.get("descripcion"),
    provincia: form.get("provincia"),
    ubicacion: form.get("ubicacion"),
    tipo: form.get("tipo"),
    itinerario: form.get("itinerario"),
    precio: form.get("precio"),
  };

  let result;
  try {
    result = withPlanDb((db) =>
      savePlan(db, viewer.id, form.get("plan"), form.get("version"), input, form.get("intent") === "submit"),
    );
  } catch (error) {
    if (error instanceof PlanError) return { message: error.message };
    throw error;
  }
  revalidatePath("/admin/planes");
  redirect(`/empresa/planes?resultado=${result.estado}`);
}

export async function highlightCompanyPlan(_previous: PlanFormResult, form: FormData): Promise<PlanFormResult> {
  const { viewer, company } = await requireCompany();
  try {
    withPlanDb((db) => highlightPlan(db, viewer.id, form.get("plan"), form.get("highlight") === "1"));
  } catch (error) {
    if (error instanceof PlanError) return { message: error.message };
    throw error;
  }
  revalidatePath(`/empresas/${company.id}`);
  redirect("/empresa/planes?resultado=destacado");
}
