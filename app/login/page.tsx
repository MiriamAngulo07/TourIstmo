import Link from "next/link";
import { Navbar } from "@/components/navbar";

export default function LoginPage() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-xl px-4 py-16">
        <section className="space-y-5 rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          <h1 className="font-display text-3xl font-bold text-navy">Acceso a TourIstmo</h1>
          <p className="text-muted">
            El inicio de sesión y el registro aún no están disponibles. Puedes consultar
            destinos y planes desde el catálogo público.
          </p>
          <Link href="/destinos" className="inline-block rounded-full bg-navy px-5 py-2 font-semibold text-white">
            Explorar destinos
          </Link>
        </section>
      </main>
    </>
  );
}
