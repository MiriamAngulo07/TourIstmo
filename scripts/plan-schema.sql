CREATE TABLE IF NOT EXISTS planes_empresa (
  id INTEGER PRIMARY KEY,
  empresa_id INTEGER NOT NULL REFERENCES empresas(id),
  destacado INTEGER NOT NULL DEFAULT 0 CHECK (destacado IN (0, 1))
) STRICT;

CREATE INDEX IF NOT EXISTS planes_empresa_propietario ON planes_empresa (empresa_id);

CREATE TABLE IF NOT EXISTS versiones_plan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  plan_id INTEGER NOT NULL REFERENCES planes_empresa(id),
  titulo TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  provincia TEXT NOT NULL,
  ubicacion TEXT NOT NULL,
  tipo TEXT NOT NULL,
  itinerario TEXT NOT NULL,
  precio_centavos INTEGER CHECK (precio_centavos >= 0),
  estado TEXT NOT NULL CHECK (estado IN ('borrador', 'pendiente', 'aprobada', 'rechazada')),
  actualizada_en INTEGER NOT NULL,
  enviada_en INTEGER,
  decision_motivo TEXT,
  decision_por INTEGER REFERENCES usuarios(id),
  decision_en INTEGER,
  CHECK ((estado = 'borrador') = (enviada_en IS NULL)),
  CHECK (
    (estado IN ('aprobada', 'rechazada') AND decision_motivo IS NOT NULL AND decision_por IS NOT NULL AND decision_en IS NOT NULL)
    OR (estado IN ('borrador', 'pendiente') AND decision_motivo IS NULL AND decision_por IS NULL AND decision_en IS NULL)
  )
) STRICT;

CREATE INDEX IF NOT EXISTS versiones_plan_historial ON versiones_plan (plan_id, id DESC);
CREATE INDEX IF NOT EXISTS versiones_plan_bandeja ON versiones_plan (estado, enviada_en, id);
CREATE UNIQUE INDEX IF NOT EXISTS versiones_plan_abierta ON versiones_plan (plan_id)
  WHERE estado IN ('borrador', 'pendiente');
