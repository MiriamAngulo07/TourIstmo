PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS administradores (
  usuario_id INTEGER PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE
) STRICT;
CREATE TABLE IF NOT EXISTS solicitudes_empresa (
  id INTEGER PRIMARY KEY,
  nombre TEXT NOT NULL,
  correo TEXT NOT NULL,
  provincia TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  tour TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'pendiente' CHECK(estado IN ('pendiente','aprobada','rechazada')),
  creada_en INTEGER NOT NULL,
  decision_motivo TEXT,
  decision_por INTEGER REFERENCES usuarios(id),
  decision_en INTEGER
) STRICT;
CREATE UNIQUE INDEX IF NOT EXISTS solicitud_correo_abierta ON solicitudes_empresa(correo) WHERE estado IN ('pendiente','aprobada');
CREATE TABLE IF NOT EXISTS empresas (
  id INTEGER PRIMARY KEY,
  solicitud_id INTEGER NOT NULL UNIQUE REFERENCES solicitudes_empresa(id),
  usuario_id INTEGER UNIQUE REFERENCES usuarios(id),
  nombre TEXT NOT NULL,
  correo TEXT NOT NULL UNIQUE,
  provincia TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  contacto_publico TEXT NOT NULL DEFAULT '',
  tema TEXT NOT NULL DEFAULT 'mar' CHECK(tema IN ('mar','bosque','atardecer')),
  activa INTEGER NOT NULL DEFAULT 0 CHECK(activa IN (0,1))
) STRICT;
CREATE TABLE IF NOT EXISTS activaciones_empresa (
  empresa_id INTEGER PRIMARY KEY REFERENCES empresas(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expira INTEGER NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS limite_solicitud_empresa (
  id INTEGER PRIMARY KEY CHECK(id=1),
  intentos INTEGER NOT NULL,
  ventana_hasta INTEGER NOT NULL
) STRICT;
