# Retención, consentimiento y retirada · 004

Propuesta técnica sujeta a revisión del fundador y de las obligaciones aplicables.
Los plazos propuestos no activan tareas de borrado.

| Categoría | Comportamiento actual | Propuesta para revisión |
|---|---|---|
| Sesión | Caduca en 24 h. El cierre elimina el digest. Cada emisión retira hasta 64 caducadas | Barrido diario sin depender del tráfico |
| Cuotas | Ventanas de un minuto y purga de hasta 32 contadores vencidos por consumo | Verificar purga diaria y coste. No guardar IP ni correo en claro en contadores |
| Invitación | No se acepta al vencer, cancelarse o rechazarse | Retirar identificadores operativos 30 días después del cierre, salvo reclamación |
| Portafolio | Retirada pública inmediata en el origen. Revisiones privadas sin purga | Exportación previa y 30 días de recuperación ante solicitud verificada de eliminación |
| Pruebas y capturas | Datos sintéticos. Se elimina la copia de D1 al salir | Revisar capturas y metadatos antes de publicar |
| Auditoría y competencia | Sin purga automática | Revisar cada año, separar evidencia de identidad, seudonimizar al cerrar apelaciones |

Verificar solicitante y ámbito. Revocar acceso y retirar visibilidad antes de
decidir el borrado. Comprobar derechos de terceros, obligaciones de conservación
y apelaciones abiertas. Registrar motivo, alcance, aprobador y fecha sin incluir
el contenido sensible. Preservar una copia autorizada y ensayar recuperación
aislada antes de cualquier operación irreversible. Eliminar solo con autorización
expresa y comprobar índices, réplicas y copias al vencer. Una restauración debe
reaplicar las retiradas antes de reabrir el servicio. No hay control sobre copias
que visitantes hayan descargado. Las URL externas pueden revelar datos al
proveedor cuando el lector decida cargar la imagen.
