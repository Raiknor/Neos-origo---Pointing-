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

## Contratos de desarrollo 002

Aplicar 0008 a 0011 en orden únicamente con Wrangler local. organizations.js
separa autorización de alta y verificación pública. Ver FORMAT-TEMPLATES-AND-ORG-APPROVAL.
limits.js aplica un contador compartido de login y registro. GET /api/ecosystems/:space/members
lista hasta cien miembros para el propietario. 0010 registra emisión, cancelación
explícita y baja en audit_log. La baja escribe el actor en membership_removals,
el trigger valida propiedad, retira el rol, cancela invitaciones y registra la acción.

node-actions.js expone POST /api/ecosystems/:space/nodes/:id/edit con revision,
title, parent_id y position. El título, padre y posición se reemplazan juntos.
El padre nulo mueve a la raíz. Una consulta recursiva dentro de la escritura
rechaza ciclos y padres de otros espacios. archive y restore usan el mismo prefijo
y requieren revision. Archivar primero las hojas y restaurar primero los padres.
Conflicto de versión o jerarquía devuelve 409. Recargar antes de reintentar.
GET sobre el sufijo history devuelve hasta 50 estados anteriores con el actor
que los sustituyó. GET /api/ecosystems/:space/archive lista archivados.
Los archivados cuentan para el límite de 500. El historial y archivo requieren
permisos de edición. Nunca usar como HTML el contenido recibido.

## Estudio 003

Wrangler sirve public/studio/ como archivos estáticos propios, sin exponer el
repositorio. studio.js orquesta la API y dom.js crea controles mediante textContent.
Sin sesión se muestra un ejemplo fijo. El panel de eventos enlaza al estudio.
POST /api/ecosystems/:id/settings requiere propietario y valida nombre, descripción
y tema de lista cerrada (origo, ocean, forest). No cambia visibilidad ni admite CSS
del usuario. GET /api/ecosystems/:id/outbox solo devuelve invitaciones pendientes
al propietario. POST /api/ecosystems/:id/invites/:invite/decline solo admite la
cuenta destinataria. La auditoría registra la cancelación y su actor.

## Portafolios editoriales y simulación · 004

En /studio/ abrir Portafolio. El documento se compone de hasta 24 bloques y un
tema. El límite común de entrada de 16 KiB prevalece. El servidor comprueba claves
exactas, límites, fuentes, espaciados, colores, enlaces HTTPS sin credenciales
y texto alternativo. Solo se crean elementos conocidos con contenido textual.
No se importan scripts ni se interpretan HTML o CSS de terceros. Las imágenes
no se solicitan hasta que el visitante lo decide. No hay almacenamiento multimedia.

Bajo /api/ecosystems/:id/portfolio, GET recupera la versión editable, GET /:revision
lee una versión, POST /save exige la revisión actual y genera otra inmutable.
Los roles con nombre propio se asignan por POST /role a miembros existentes.
review permite lectura privada y edit permite guardar. Solo el propietario concede
estos permisos, retira y publica. La baja de miembro invalida la delegación por
clave externa. POST /publish exige confirmación y versión vigente en un espacio
público. GET /public sirve solo la instantánea elegida. POST /withdraw elimina
el puntero público. El contenido antiguo de módulos de espacios públicos mantiene
su visibilidad inmediata. No colocar allí borradores ni contenido privado.

public/lab/engine.js recibe datos JSON puros. Ver [ejemplo](../public/lab/example.json).
Identificadores únicos de equipos, personas y cruces dentro de sus dominios.
El cuadro consume cada equipo o ganador una vez, en orden topológico. Cada lado
recibe un vector por ronda, independientemente del número de integrantes. Puntos
ponderados o rondas ganadas determinan el perdedor de una vida. Las vidas se
reinician por cruce. Empate sin réplicas detiene el cuadro. No ejecuta código
de usuario ni toca eventos, MICE, índices, conducta o métricas de audiencia.
