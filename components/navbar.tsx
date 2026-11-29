"use client";

import { useEffect, useState } from "react";
import { signOut } from "@/app/login/actions";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navLinks = [
  { label: "Destinos", href: "/destinos" },
  { label: "Planes", href: "/planes" },
  { label: "Empresas", href: "/empresas" },
  { label: "Nosotros", href: "/nosotros" },
  { label: "Ayuda", href: "/ayuda" },
];

export function Navbar() {
  const pathname = usePathname();
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const checkSession = async () => {
      try {
        const response = await fetch("/api/session", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Session");
        const data = await response.json();
        if (!controller.signal.aborted)
          setLoggedIn(data.authenticated === true);
      } catch {
        if (!controller.signal.aborted)
          setLoggedIn(false);
      }
    };

    checkSession();
    window.addEventListener("focus", checkSession);

    return () => {
      controller.abort();
      window.removeEventListener("focus", checkSession);
    };
  }, [pathname]);

  return (
    <nav className="site-navbar" aria-label="Navegación principal"
      style={{
        position: "relative",
        alignItems: "center",
        background: "#588684",
        width: "95%",
        margin: "20px auto",
        boxShadow: "0 15px 35px rgba(40,57,81,.2)",
        boxSizing: "border-box",
        zIndex: 100,
      }}
    >
      {/* Left links */}
      <div className="site-nav-links">
        {navLinks.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={pathname === l.href ? "page" : undefined}
            style={{
              color: pathname === l.href ? "#fff" : "#E2E1E0",
              fontWeight: 700,
              fontSize: 13,
              padding: "6px 12px",
              borderRadius: 10,
              textDecoration: "none",
              transition: "all .2s",
              background:
                pathname === l.href ? "rgba(255,255,255,.18)" : "transparent",
            }}
          >
            {l.label}
          </Link>
        ))}
      </div>

      {/* Center logo */}
      <Link
        href="/"
        className="site-nav-logo"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          textDecoration: "none",
        }}
      >
        <Image
          src="/assets/logowhite.png"
          alt=""
          width={44}
          height={44}
          priority
        />
        <span
          style={{
            fontFamily: "var(--font-poppins), 'Poppins', sans-serif",
            fontWeight: 700,
            fontSize: 20,
            color: "#fff",
          }}
        >
          TourIstmo
        </span>
      </Link>

      <div className="site-nav-login flex flex-wrap items-center justify-end gap-3">
        {loggedIn === null ? (
          <span className="text-sm text-white">...</span>
        ) : loggedIn ? (
          <>
            <Link href="/cuenta"
              className="text-sm font-semibold text-white">
              Mi cuenta
            </Link>
            <form action={signOut}>
              <button type="submit"
                className="rounded-full bg-[#D57133] px-4 py-2 text-sm font-semibold text-white">
                Cerrar sesión
              </button>
            </form>
          </>
        ) : (
          <Link href="/login"
            className="rounded-full bg-[#D57133] px-4 py-2 text-sm font-semibold text-white">
            Ingresar
          </Link>
        )}
      </div>
    </nav>
  );
}
