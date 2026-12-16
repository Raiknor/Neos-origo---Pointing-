# Seguridad y recuperación

Sesiones de 24 h con cookie Secure, HttpOnly, SameSite Strict, digest SHA-256
en D1 y derivación de contraseña PBKDF2 con sal. Los códigos, cookies, correos
y contenido de las solicitudes no deben aparecer en registros. Usar parámetros SQL.
Tratar configuración de módulos como datos no confiables. Renderizar como texto,
validar URLs y no ejecutar HTML de usuarios.

Propuesta para main pendiente de autorización del fundador. Exigir PR, revisión
independiente y aprobación explícita, controles de calidad obligatorios y actuales,
revocar aprobaciones obsoletas, impedir borrado, push forzado y bypass administrativo.
Verificar también filtros de Workers Builds en Cloudflare antes de enviar ramas.

Recuperación local. Detener Wrangler, preservar el directorio D1 original, preparar
otro con schema.sql y migraciones locales y comparar integridad y recuentos. El
ensayo desechable no restaura contenido real. Antes de producción exigir copia
autorizada y ensayo de restauración aislado. Revertir código mediante commits
inversos en orden, conservando tablas y datos. No retirar revocaciones de acceso.

### Ejecución 002
En el borde de Cloudflare se permiten 30 solicitudes combinadas de login y registro
por dirección y minuto fijo. D1 guarda un digest por ventana, seudónimo que no
debe tratarse como anonimización fuerte. 429 incluye Retry-After. Los contadores
caducados se purgan por lotes con tráfico posterior. Sin CF-Connecting-IP no se
aplica esta defensa. No confiar en esta cabecera fuera del borde de Cloudflare.
Revisar redes compartidas, ráfagas entre ventanas y coste de escritura antes del piloto.
El sistema de designación de revisores arranca vacío, sin permisos implícitos.

003 · Además de autenticación, cada familia de escrituras POST en organizations
y ecosystems usa su propio presupuesto de 30 por minuto por origen de borde.
GET, cierre de sesión y arbitraje no comparten esos contadores. Las operaciones
del estudio se autorizan en el servidor aun cuando se oculten botones.

## Revisión 004

La configuración de producción existente permanece en wrangler.toml. El inicio
de desarrollo usa wrangler.dev.toml y las pruebas copian solo wrangler.test.toml
con identificadores locales distintos, sin credenciales de Cloudflare. No ejecutar
deploy. Antes de una revisión real comparar esquemas sin copiar datos personales.

PBKDF2 con SHA-256, 100000 iteraciones y 256 bits. Se conserva el coste compatible
con Web Crypto en Workers. El formato ahora identifica algoritmo y coste.
El ingreso correcto reconoce salt:digest y añade el prefijo mediante comparación
condicional. No se aumenta la resistencia criptográfica por cambiar el formato.
Se recorren los 64 caracteres del digest sin salida anticipada. No se garantiza
tiempo constante en JavaScript. Sin migración masiva de contraseñas. Nuevo ingreso
rota la sesión presentada y mantiene separadas las sesiones de otros dispositivos.

Por minuto, autenticación conserva el límite combinado de 30 por origen y login
añade 12 por digest de cuenta normalizada. Las escrituras de cuentas identificadas
en ecosistemas, organizaciones, administración, eventos y arena tienen 30 por
cuenta y familia y 24 por combinación cuenta y origen. En arbitraje, códigos
inválidos con origen tienen 30 intentos. Asignaciones válidas separan consulta y
voto con 30 por asignación y operación, y máximo 12 votos por asignación y origen.
La cabecera de origen solo tiene autoridad en el borde. Estudiar saturación por NAT,
bloqueo injusto de cuentas y coste de las escrituras D1 antes de uso público.

0012 protege inserciones de organizaciones y eventos y la identidad de solicitudes.
0013 vuelve a comprobar votación, juez, caducidad, ronda y participante al insertar.
Una réplica exige empate y votos completos en la propia sentencia. Las rutas
administrativas conservan su control global. La verificación de una organización
no otorga un mandato de revisión. No se acredita imposibilidad absoluta de
elusión por actores con permisos de infraestructura. Ver [retención](RETENTION.md).
