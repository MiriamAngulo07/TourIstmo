import Link from "next/link";
import { companiesEnabled, companyDb } from "@/lib/companies";
import { planSchemaReady } from "@/lib/plans";
import { isAdmin, ownCompany } from "@/lib/company-store.mjs";
import { redirect } from "next/navigation";
import { signOut } from "@/app/login/actions";
import { Navbar } from "@/components/navbar";
import { currentViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const viewer = await currentViewer();
  if (!viewer) redirect("/login");

  let admin = false;
  let company = false;
  let plans = false;
  if (companiesEnabled()) {
    const db = companyDb();
    try {
      admin = isAdmin(db, viewer.id);
      company = Boolean(ownCompany(db, viewer.id));
      plans = planSchemaReady(db);
    } finally {
      db.close();
    }
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-xl px-4 py-16">
        <section className="space-y-5 rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          <h1 className="font-display text-3xl font-bold text-navy">Mi cuenta</h1>
          <p>Sesión iniciada como <strong>{viewer.nombre}</strong>.</p>
          <p className="text-muted">{viewer.correo}</p>
          <div className="flex flex-wrap gap-3">
            {admin && <Link href="/admin/solicitudes" className="rounded-full bg-teal px-5 py-2 font-semibold text-white">Revisar solicitudes</Link>}
            {company && <Link href="/empresa/perfil" className="rounded-full bg-teal px-5 py-2 font-semibold text-white">Editar perfil empresarial</Link>}
            {admin && plans && <Link href="/admin/planes" className="rounded-full bg-teal px-5 py-2 font-semibold text-white">Revisar planes</Link>}
            {company && plans && <Link href="/empresa/planes" className="rounded-full bg-teal px-5 py-2 font-semibold text-white">Mis planes</Link>}
            <Link href="/empresas" className="rounded-full border border-border px-5 py-2 font-semibold">Empresas</Link>
          </div>
          <form action={signOut}>
            <button className="rounded-full bg-navy px-5 py-2 font-semibold text-white" type="submit">
              Cerrar sesión
            </button>
          </form>
        </section>
      </main>
    </>
  );
}
