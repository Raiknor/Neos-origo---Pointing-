# Contratos del monolito

Worker recibe HTTP, sirve ui.js, verifica origen, obtiene sesión y distribuye rutas.
auth.js emite y revoca sesiones. admin.js gestiona verificación y seguimiento.
arena.js reúne organización de batallas, voto, tiempos, resultados y ranking.
mice-calibration.js contiene análisis separado. ecosystems.js gobierna espacios y
nodos. membership.js gobierna invitaciones. Los manejadores reciben DB, contexto y
serializador. Devuelven Response o ceden la ruta. input.js limita JSON a 16 KiB.

D1 parte de schema.sql y migraciones en orden. 0001 espacios, 0004 identidad de
evento, 0005 MICE, 0006 tablas de ejecución, 0007 afiliación. Aceptar actualiza
una sola invitación vigente. Un trigger añade miembro y auditoría en la misma
transacción. Borrar miembro cancela invitaciones pendientes y registra la baja.
La propiedad reside en ecosystems.owner_id. El administrador global no la hereda.

## API bajo /api/ecosystems

- GET /invitations devuelve hasta 100 invitaciones vigentes de la sesión.
- POST /:space/invites recibe recipient (UUID obtenido voluntariamente de /api/me)
  y role (member por defecto o editor). Solo propietario. Máximo 100 emisiones
  por espacio en 24 horas, incluidas canceladas. No requiere correo ni enlace público.
- POST /:space/invites/:id/accept solo destinatario antes de 24 horas.
- POST /:space/invites/:id/cancel solo propietario.
- POST /:space/members/:user/remove solo propietario sobre member o editor.

Todas las escrituras requieren Origin del mismo origen y sesión. Las operaciones
indisponibles devuelven 404 para evitar revelar membresías. No se envían mensajes.
