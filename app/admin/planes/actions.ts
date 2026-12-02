"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/companies";
import { PlanError, reviewPlan } from "@/lib/plan-store.mjs";
import { withPlanDb } from "@/lib/plans";

export async function decidePlan(_previous: { message?: string }, form: FormData): Promise<{ message?: string }> {
  const admin = await requireAdmin();
  const decision = form.get("decision");
  try {
    withPlanDb((db) => reviewPlan(db, admin.id, form.get("version"), decision, form.get("motivo")));
  } catch (error) {
    if (error instanceof PlanError) return { message: error.message };
    throw error;
  }
  revalidatePath("/empresa/planes");
  revalidatePath("/empresas/[id]", "page");
  revalidatePath("/planes/[id]", "page");
  revalidatePath("/planes");
  revalidatePath("/");
  redirect(`/admin/planes?resultado=${decision}`);
}
