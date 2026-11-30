import { resolve } from "node:path";
import { connection } from "next/server";
import type { Destination } from "@/components/destination-card";
import { DESTINATIONS, PLANS } from "@/lib/data";
import { authEnabled } from "@/lib/session";
import { publishedPlans } from "@/lib/plans";

type CatalogKind = "destinos" | "planes";

type CatalogDatabase = {
  prepare(sql: string): {
    all(kind: CatalogKind): (Omit<Destination, "desc" | "id"> & { id: number; desc: string | null })[];
  };
  close(): void;
};

type SQLiteModule = {
  DatabaseSync: new (path: string, options: { readOnly: boolean }) => CatalogDatabase;
};

function loadBaseCatalog(kind: CatalogKind): Destination[] {
  if (process.env.TOURISTMO_CATALOG_SOURCE !== "sqlite") {
    return kind === "destinos" ? DESTINATIONS : PLANS;
  }

  const sqlite = process.getBuiltinModule?.("node:sqlite") as SQLiteModule | undefined;
  if (!sqlite) {
    throw new Error("El catálogo SQLite requiere Node.js 24 o superior.");
  }

  const database = new sqlite.DatabaseSync(resolve("data", "touristmo.sqlite"), {
    readOnly: true,
  });

  try {
    return database.prepare(`
      SELECT id, nombre, provincia, tipo, precio, valoracion AS rating,
             imagen, descripcion AS "desc"
      FROM catalogo
      WHERE categoria = ?
      ORDER BY id
    `).all(kind).map((row) => ({ ...row, desc: row.desc ?? undefined }));
  } finally {
    database.close();
  }
}

export async function loadCatalog(kind: CatalogKind): Promise<Destination[]> {
  const includeCompanyPlans = kind === "planes" && authEnabled();
  if (process.env.TOURISTMO_CATALOG_SOURCE === "sqlite" || includeCompanyPlans) await connection();

  const catalog = loadBaseCatalog(kind);
  if (!includeCompanyPlans) return catalog;

  const companyPlans: Destination[] = publishedPlans().map((plan) => ({
    id: `plan-${plan.id}`,
    nombre: plan.titulo,
    provincia: plan.provincia,
    tipo: plan.tipo,
    precio: plan.precio_centavos == null ? null : plan.precio_centavos / 100,
    rating: null,
    imagen: null,
    desc: plan.descripcion,
    empresa: { id: plan.empresa_id, nombre: plan.empresa_nombre },
    ubicacion: plan.ubicacion,
    itinerario: plan.itinerario,
  }));
  return [...companyPlans, ...catalog];
}
