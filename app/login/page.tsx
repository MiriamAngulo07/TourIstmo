import Link from "next/link";
import { redirect } from "next/navigation";
import { signIn } from "./actions";
import { authEnabled, currentViewer } from "@/lib/session";
import { Navbar } from "@/components/navbar";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const enabled = authEnabled();
  if (enabled && await currentViewer()) redirect("/cuenta");
  const { error } = await searchParams;
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-xl px-4 py-16">
        <section className="space-y-5 rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          <h1 className="font-display text-3xl font-bold text-navy">Acceso a TourIstmo</h1>
          {enabled ? (
            <form action={signIn} className="space-y-4">
              <label className="block">
                <span className="mb-1 block font-semibold">Correo electrónico</span>
                <input type="email" name="email" autoComplete="username" required maxLength={254}
                  className="w-full rounded-lg border border-border px-3 py-2" />
              </label>
              <label className="block">
                <span className="mb-1 block font-semibold">Contraseña</span>
                <input type="password" name="password" autoComplete="current-password" required maxLength={128}
                  className="w-full rounded-lg border border-border px-3 py-2" />
              </label>
              {error === "credenciales" && <p role="alert">No pudimos iniciar sesión. Revisa tus datos o inténtalo más tarde.</p>}
              {error === "limite" && <p role="alert">Demasiados intentos. Inténtalo más tarde.</p>}
              <button type="submit" className="rounded-full bg-navy px-5 py-2 font-semibold text-white">
                Iniciar sesión
              </button>
            </form>
          ) : (
            <p className="text-muted">
              El inicio de sesión aún no está disponible. Puedes consultar destinos y planes desde el catálogo público.
            </p>
          )}
          <Link href="/destinos" className="inline-block rounded-full bg-navy px-5 py-2 font-semibold text-white">
            Explorar destinos
          </Link>
        </section>
      </main>
    </>
  );
}
