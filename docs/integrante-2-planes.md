# TourIstmo · Planes de empresas

Desde **Mi cuenta**, una empresa activa puede abrir **Mis planes** y administración puede abrir **Revisar planes**. Las rutas son `/empresa/planes` y `/admin/planes`.

## Arranque local

Usa Node.js 24 o superior. Ejecuta desde la raíz del repositorio:

```sh
npm ci
node scripts/init_catalog_db.mjs
node scripts/init_company_db.mjs
```

La última orden instala también las tablas de planes y se puede ejecutar sobre una base usada por el módulo de empresas. Para preparar datos ficticios, define una contraseña local de al menos 12 caracteres y ejecuta:

```sh
read -rs -p 'Contraseña local de demostración: ' TOURISTMO_DEMO_PASSWORD
export TOURISTMO_DEMO_PASSWORD
node scripts/seed_demo.mjs
unset TOURISTMO_DEMO_PASSWORD
export TOURISTMO_AUTH=sqlite TOURISTMO_CATALOG_SOURCE=sqlite
npm run dev
```

En PowerShell, puedes definir la contraseña temporal con `$env:TOURISTMO_DEMO_PASSWORD = Read-Host 'Contraseña local de demostración'`. Después del comando de carga, ejecuta `Remove-Item Env:\TOURISTMO_DEMO_PASSWORD` y configura `$env:TOURISTMO_AUTH = 'sqlite'; $env:TOURISTMO_CATALOG_SOURCE = 'sqlite'` antes de iniciar la app.

La carga se puede repetir. Conserva los registros, contraseñas y estados ya creados. Usa la contraseña que definiste en la primera carga para iniciar sesión.

| Cuenta | Estado inicial |
| --- | --- |
| `admin@touristmo-demo.test` | Administración |
| `senderos@touristmo-demo.test` | Senderos de Coclé con perfil activo y un plan publicado y destacado |
| `brisas@touristmo-demo.test` | Brisas del Caribe con perfil activo y un plan pendiente |
| `rutas@touristmo-demo.test` | Solicitud pendiente de Rutas del Istmo, aún sin cuenta |

## Secuencia para la exposición

1. Entra como Brisas del Caribe y abre **Mis planes** para mostrar el plan pendiente. Opcionalmente, crea otro plan, guárdalo como borrador y envíalo desde el mismo panel.
2. Entra como administración, abre **Revisar planes**, escribe un motivo y aprueba. El historial muestra la decisión, la cuenta y la fecha.
3. En una sesión de visitante, abre **Planes** y la pestaña **Planes** del perfil de Brisas del Caribe. Abre la ficha individual desde cualquiera de las dos.
4. Como empresa, cambia el precio, la ubicación o el itinerario y envía el cambio. La ficha y el catálogo conservan la versión aprobada durante la revisión y después de un rechazo. Tras aprobar los cambios, se actualiza el contenido en la misma URL.
5. Usa **Destacar en mi página** en un plan publicado para colocarlo primero en el perfil de su empresa.

Las versiones publicadas pasan nuevamente por revisión al cambiar el contenido. El destacado se administra por separado. El catálogo preexistente conserva sus planes y URLs numéricas. Los planes de empresas usan URLs `/planes/plan-<id>`.

Si inicias con una compilación local de producción, usa la misma configuración SQLite durante `npm run build` y `npm start`.

## Verificación

```sh
node --test tests/company-store.test.mjs tests/plan-store.test.mjs
npx tsc --noEmit
npm run build
```
