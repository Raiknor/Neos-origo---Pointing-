# Auditoría de continuidad · 001

- Prioridad alta. POST events todavía crea organizaciones automáticamente.
  Contradice FORMAT-TEMPLATES-AND-ORG-APPROVAL. La verificación de una organización
  no acredita autorización humana de su creación. Resolver antes de un piloto.
- Autenticación y arbitraje carecen de limitación general de frecuencia. Revisar
  concurrencia de registro, expiración y rotación de sesiones y códigos, votos
  durante cierre y publicación. No hay prueba de carga ni recuperación real.
- Revisar consentimiento en profiles, resultados y scouting antes de ampliar
  descubrimiento. Configuración JSON de nodos sin esquema específico de renderer.
  La baja registra destinatario y rol, falta identificar al actor. Falta política
  de retención para invitaciones y sesiones caducadas.
- arena concentra 116 decisiones medidas. Extraer transiciones con pruebas de
  caracterización. UI embebida en cadenas, sin validación WCAG ni rendimiento.
  Algunos datos heredados no tienen claves externas a users. Validar integridad y
  compatibilidad de tablas preexistentes antes de considerar una migración real.
- La revisión local cubre rutas y esquema, no certifica ausencia de defectos.
  Falta confirmar filtros externos de despliegue y la última versión de nube.
