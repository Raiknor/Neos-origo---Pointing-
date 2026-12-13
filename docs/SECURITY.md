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
