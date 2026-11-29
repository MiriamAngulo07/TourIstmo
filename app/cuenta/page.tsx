import { redirect } from "next/navigation";
import { signOut } from "@/app/login/actions";
import { Navbar } from "@/components/navbar";
import { currentViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const viewer = await currentViewer();
  if (!viewer) redirect("/login");

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-xl px-4 py-16">
        <section className="space-y-5 rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          <h1 className="font-display text-3xl font-bold text-navy">Mi cuenta</h1>
          <p>Sesión iniciada como <strong>{viewer.nombre}</strong>.</p>
          <p className="text-muted">{viewer.correo}</p>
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
