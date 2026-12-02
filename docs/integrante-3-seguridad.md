# Seguridad de TourIstmo · Integrante 3

## Alcance y versiones evaluadas

El Capítulo 1 documenta el catálogo web y el inicio de sesión simulado de la versión original. Para comparar el hallazgo se tomó como referencia `main` en `ffffd52`. La revisión funcional de empresas y planes se hizo en la rama integrada `feat/planes-empresas` en `adaab0a`, con SQLite local y datos ficticios. La rama `seguridad-integrante-3` parte de esa versión y agrega trazabilidad de activación. Las comprobaciones de esta rama corresponden a un entorno local.

## Capítulo 2. Identificación de controles y políticas de seguridad

### Hallazgo original y control actual

**E01. Ingreso simulado.** En el código de referencia, `handleSubmit` cancela el envío, muestra éxito mediante un temporizador y redirige a Inicio. En ese flujo faltan la validación de credenciales y la creación de sesión. La evidencia sustenta que el formulario puede confirmar un ingreso sin verificar la identidad. La observación corresponde al código evaluado, con alcance limitado a ese flujo. [Código de referencia](https://github.com/MiriamAngulo07/TourIstmo/blob/ffffd52/app/login/page.tsx#L19)

**E02. Autenticación y sesión locales.** La rama integrada hereda la verificación de contraseñas con scrypt, el almacenamiento del hash del token de sesión, la caducidad, la revocación al cerrar sesión y los límites de intentos. El ingreso con credenciales válidas se volvió a comprobar durante el recorrido integrado. El rechazo de una contraseña incorrecta y el cierre de sesión se probaron previamente en `seguridad-base`. [Acciones de inicio y cierre de sesión](https://github.com/MiriamAngulo07/TourIstmo/blob/adaab0a/app/login/actions.ts#L9)

### Inventario de controles aplicado al flujo

| Activo y agente de amenaza | Escenario e impacto | Control identificado y evidencia | Brecha o límite |
|---|---|---|---|
| Cuenta y sesión. Persona que conoce un correo e intenta suplantar al titular. | Un acceso indebido permitiría actuar en nombre de otra cuenta. | Validación en servidor, hash de contraseña, caducidad, revocación y límite de intentos. E02 y E04. | Revisar cookies, HTTPS, supervisión de intentos y recuperación de cuentas en el entorno final. |
| Código de activación. Tercero que llega a obtener el código. | Podría intentar activar la cuenta antes que el destinatario. | Código aleatorio, hash almacenado, caducidad de 24 horas, renovación que invalida el anterior y consumo único. Se registra quién emitió, renovó y completó la activación. E03 y E04. | La entrega es manual. Administración debe verificar el canal y no incluir el código en capturas ni registros de prueba. |
| Perfil y planes. Otra empresa autenticada. | Una comprobación incompleta de propiedad permitiría modificar datos ajenos y afectar su integridad. | El servidor deriva la empresa desde la sesión, valida que esté activa y acota la operación a su identificador. El perfil público selecciona solo los campos destinados a publicación. E03 y E04. | Mantener estas comprobaciones cuando se incorporen nuevas operaciones. |
| Plan pendiente e historial de decisiones. Empresa sin permiso de aprobación. | Una autorización incompleta permitiría publicar un plan sin revisión. | Las acciones de revisión requieren administración. La consulta pública selecciona versiones aprobadas de empresas activas. El cambio de estado y el registro de la decisión se guardan juntos. E03 y E04. | Mantener la evidencia de pruebas después de cada cambio al flujo o al despliegue. |
| Bandeja de solicitudes. Persona o bot que envía formularios repetidos. | La saturación puede retrasar solicitudes legítimas o afectar el servicio. | Validación de entradas, deduplicación de solicitudes abiertas y límite global básico. E03. | Evaluar límites y monitoreo en producción. Un límite global también afecta solicitudes legítimas durante picos. |
| Comunicación y despliegue. Tercero en la red o sitio externo. | Podría interceptar comunicación insegura o incrustar la aplicación. | HTTPS y HSTS se observaron en la respuesta pública de Inicio. Las cabeceras de endurecimiento se verificaron previamente en la rama local. | Verificar la configuración en el despliegue final del flujo empresarial. |

### Políticas observadas y suficiencia

En el material revisado no se identificó una política formal aprobada con responsables y criterios de aceptación. El Capítulo 1 documenta alcance y amenazas. El código integrado aplica reglas de acceso, de propiedad y de transición. El repositorio también excluye la base SQLite y archivos de entorno locales. Esas reglas aportan protección al recorrido demostrado. La suficiencia en producción depende de validar el despliegue, el almacenamiento persistente, la gestión de secretos, el monitoreo y la recuperación.

## Capítulo 3. Aplicación de controles, normas y políticas de seguridad

### Aplicación durante el ciclo de vida

| Fase | Aplicación en TourIstmo | Evidencia o condición de aceptación |
|---|---|---|
| Planificación | Delimitar catálogo público, incorporación de empresas y revisión de planes. Asignar responsables para autorizar cambios y aceptar riesgos pendientes. | Alcance, matriz de riesgos y responsables aprobados por el equipo. |
| Análisis | Asociar cada activo con un agente, una condición y un impacto. Definir qué acciones son públicas y cuáles necesitan una sesión, propiedad o permiso administrativo. | Matriz del Capítulo 2 y criterios verificables de acceso. |
| Diseño | Separar la aprobación de la empresa de la revisión de cada plan. Diseñar la activación temporal y el registro de eventos sin almacenar el código. | Estados y decisiones trazables en SQLite. |
| Construcción | Validar en servidor, usar parámetros SQL y restringir las acciones al actor autorizado. Mantener pruebas de activación, propiedad y publicación. | E03 y código de las acciones del servidor. |
| Implementación | Inicializar la base, separar datos ficticios de datos operativos y validar el flujo en una compilación con la configuración SQLite activa. Antes del despliegue final, confirmar HTTPS, cookies y persistencia. | E04 para el entorno local y lista de verificación separada para producción. |
| Mantenimiento | Revisar dependencias y eventos de acceso, rotar secretos cuando corresponda y comprobar la restauración de una copia. | Registro de cambios y resultados de auditoría y restauración. Estas prácticas se proponen para la operación del sistema. |

### Matriz de permisos del flujo

| Actor | Operaciones permitidas |
|---|---|
| Visitante | Consultar empresas activas y planes aprobados, enviar una solicitud de interés y completar una activación cuando presenta un código válido. |
| Empresa aprobada con activación pendiente | Completar la activación. Su aprobación por sí sola aún no habilita el panel de empresa. |
| Empresa activa autenticada | Editar su perfil, crear y gestionar sus propios planes y enviarlos a revisión. |
| Administración autenticada | Evaluar solicitudes, emitir o renovar códigos y revisar publicaciones. Las decisiones registran responsable y fecha. |

### Evidencias para el informe

- **E03 · Pruebas automatizadas.** Se completaron siete pruebas con Node.js 24. Para repetirlas, ejecutar `node --test tests/company-store.test.mjs tests/plan-store.test.mjs`. La suite cubre vencimiento, uso único y renovación de códigos, validación, límites básicos, aislamiento, permisos de publicación y conservación de la última versión aprobada. La prueba agregada comprueba la trazabilidad de emisión, renovación y activación.
- **E04 · Recorrido integrado.** Se completó en Chromium con SQLite y una compilación local de producción. Se usaron una empresa ficticia nueva y sesiones separadas para visitante, administración y empresa. Los resultados se detallan a continuación.
- **Consulta para revisar la trazabilidad en DBeaver.** Ejecutar `node scripts/init_company_db.mjs` sobre la base existente antes de probar esta rama. La inicialización agrega la tabla de eventos y conserva los registros. Los eventos comienzan a registrarse después de la actualización.

```sql
SELECT empresa_id, actor_id, evento,
       datetime(ocurrido_en / 1000, 'unixepoch') AS fecha_utc
FROM eventos_activacion_empresa
ORDER BY id;
```

### Resultados observados en navegador

| Evidencia | Resultado observado |
|---|---|
| E04.1 | Una solicitud pública válida quedó registrada como pendiente. |
| E04.2 | Administración aprobó la solicitud y renovó el código. El nuevo código fue distinto del anterior. |
| E04.3 | La empresa activó la cuenta e inició sesión. La base registró emisión, renovación y activación con sus respectivos actores. |
| E04.4 | La empresa guardó su perfil y cambió el tema. Su descripción actualizada apareció en público y su correo privado quedó fuera de la ficha. |
| E04.5 | Al enviar un plan, quedó pendiente. Una visita a su ficha pública devolvió HTTP 404. |
| E04.6 | Tras la aprobación administrativa, el visitante encontró el plan en el catálogo y abrió su ficha. |

### Referencias

- **OWASP ASVS** para convertir controles de autenticación, autorización y validación en requisitos verificables. [Estándar](https://owasp.org/www-project-application-security-verification-standard/)
- **OWASP WSTG** para organizar los casos de prueba de la aplicación web. [Guía](https://owasp.org/www-project-web-security-testing-guide/)
- **NIST SSDF** para integrar las prácticas de seguridad en el ciclo de desarrollo y mantenimiento. [NIST SP 800-218](https://csrc.nist.gov/pubs/sp/800/218/final)
