# Incorporación y perfiles de empresas (Integrante 1)

## Base e integración

Implementación preparada sobre `seguridad-base` en `e6f4fc0e31c7559b2f9831153d737be3bab92093`. No reemplaza `lib/session.ts`, el login, el hashing scrypt ni la tabla `usuarios`. Usa el mismo archivo SQLite local. El catálogo original puede seguir funcionando sin habilitar cuentas.

Requisitos del proyecto: Node.js 24+, dependencias instaladas y SQLite local con disco persistente. No usar este flujo como base de producción serverless en Vercel sin adaptar la persistencia.

## Inicialización (macOS/Linux, desde la raíz)

```sh
npm ci
node scripts/init_catalog_db.mjs
node scripts/init_company_db.mjs
printf 'Contraseña de admin (12–128 caracteres): '
read -rs TOURISTMO_ACCOUNT_PASSWORD; printf '\n'
export TOURISTMO_ACCOUNT_PASSWORD
node scripts/create_account.mjs admin@example.test 'Administrador de pruebas'
unset TOURISTMO_ACCOUNT_PASSWORD
node scripts/init_company_db.mjs admin@example.test
TOURISTMO_AUTH=sqlite TOURISTMO_CATALOG_SOURCE=sqlite npm run dev
```

Si la cuenta de prueba ya existe, no hace falta volver a crearla. El script `init_company_db.mjs` sin argumentos instala las tablas, y con el correo de una cuenta existente concede el rol de administrador **desde la consola local**. No se conceden roles desde formularios públicos. El archivo SQLite está excluido de Git. Usa correos y datos ficticios durante la demo.

## Flujo de demostración

1. Abre `/empresas/solicitud` y envía una solicitud con correo distinto al administrador. Verifica que el mensaje indica revisión pendiente.
2. Inicia sesión con el administrador en `/login`; desde `/cuenta` abre «Revisar solicitudes». En `/admin/solicitudes` revisa los datos, introduce un motivo y aprueba. Copia el código mostrado una sola vez; recarga para comprobar el estado. También se puede rechazar y conservar el motivo, fecha y responsable.
3. Cierra sesión. En `/empresas/activar` introduce el correo aprobado, código y contraseña nueva (12–128 caracteres). El código dura 24 horas, se guarda como hash y se consume en una transacción. Si se pierde, el administrador puede emitir otro código que revoca el anterior. La entrega del código es manual, por un canal de contacto verificado; no se implementa correo automático.
4. Inicia sesión con la cuenta empresarial. En `/cuenta` abre «Editar perfil empresarial», modifica descripción, correo público opcional y tema. Guarda y abre la página pública. El directorio solo muestra empresas activadas.
5. Prueba `/admin/solicitudes` como empresa: debe quedar bloqueado. Prueba un código usado o incorrecto: debe rechazarse. Comprueba que otro usuario no puede editar el perfil (el ID proviene de la sesión, no del formulario).

## Contrato con Integrante 2 y seguridad

- `empresas.id`: identificador estable que los planes deben referenciar como `empresa_id`. La cuenta propietaria es `empresas.usuario_id`; la empresa está habilitada si `activa = 1`.
- `lib/companies.ts`: `requireCompany()` devuelve `{viewer, company}` para acciones privadas; `requireAdmin()` valida la cuenta administrativa. `companyDb()` abre la conexión compartida, con claves foráneas. Las acciones deben comprobar el propietario del plan en el servidor, nunca aceptar el ID de empresa del cliente como prueba de propiedad.
- `components/company-plans.tsx`: punto de integración de Juanichi. `CompanyPlans({companyId})` debe consultar únicamente las versiones aprobadas de la empresa; no hay planes simulados. La página pública es `/empresas/[id]?tab=planes`.
- Roles: se propone una tabla `administradores` y la propiedad empresarial mediante `empresas.usuario_id`, porque `seguridad-base` todavía no dispone de roles. Coordinar con Miriam y Elvis si agregan un esquema común de RBAC para evitar duplicidad.
- No se cambian sesiones, contraseñas, dependencias, cabeceras HTTP ni el catálogo. Se añadió un límite global de 30 solicitudes válidas/minuto como protección básica; para producción se recomienda protección granular y monitoreo. No se afirma cumplimiento completo de OWASP.
- Los estados de solicitud se almacenan como `pendiente`, `aprobada`, `rechazada`. Decisión y activación usan transacciones. La cuenta de empresa se crea únicamente al activar.
- La página de empresa publica solo los campos elegidos, sin exponer su correo privado. No acepta HTML, CSS o temas arbitrarios. La edición de datos privados de autenticación queda fuera de este módulo.

## Verificación

```sh
node --test tests/company-store.test.mjs
npx tsc --noEmit
npm run build
```

Las cuatro pruebas del módulo de persistencia se ejecutaron correctamente con Node.js 22.16.0 y SQLite experimental en el entorno de preparación. La compilación Next.js, TypeScript con dependencias completas y las pruebas de navegador quedan pendientes de ejecutar con Node.js 24 en el repositorio real. No se ha desplegado ni subido nada a GitHub.
