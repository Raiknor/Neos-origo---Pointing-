# Battle Judge — Manual maestro v1.0
Estado: norma propuesta para próximas implementaciones, no certificación del sistema actual.

## Fuentes
- Nielsen Norman Group: https://www.nngroup.com/articles/ten-usability-heuristics/
- GOV.UK: https://design-system.service.gov.uk/components/password-input/
- OWASP: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- Accesibilidad: https://design.homeoffice.gov.uk/accessibility/standard
- Playwright: https://playwright.dev/docs/best-practices

## Arquitectura
Separar inicio, /login, /register, /dashboard, /events, /battle/:id, /judge, /ranking, /mc/:id, /admin, /admin/scouting. Autorización siempre en servidor. Registro exitoso persiste usuario y sesión y abre panel. No confundir autenticación con autorización. Conservar identidad Neos negro #000000, rojo #B80000, blanco #F5F5F5, gris #2E2E2E. Priorizar móvil, contraste WCAG AA, controles de 48 px, etiquetas accesibles y foco visible.

## Autenticación
Formularios separados, autocomplete email/current-password/new-password, mostrar contraseña, permitir pegar, mínimo 8 para beta; revisar política antes de producción y añadir MFA para administración. Validar sintaxis antes de enviar y en servidor. Mensajes específicos para formato, genéricos para credenciales y existencia de cuentas; ofrecer iniciar sesión o recuperación. Mostrar carga, evitar doble envío, conservar nombre/correo sin guardar contraseña en almacenamiento local. Cookies HttpOnly Secure SameSite, expiración y revocación. Incorporar límites de intentos, verificación de correo y recuperación segura antes de apertura pública. 

## Gestión competitiva
Flujo guiado evento → participantes → formato → rondas → jueces → votación → publicación. Perfiles seleccionables por nombre e ID interno; no exigir memorizar identificadores. Mantener borradores, confirmar acciones irreversibles, impedir votos duplicados y acceso a votos ajenos antes de publicación. Mostrar estados de sincronización y errores de red. Ranking solo con eventos elegibles y organizaciones verificadas; explicar método y límites de comparación. Scouting privado.

## Calidad y despliegue
Separar UI, API, dominio, migraciones y pruebas. Entorno de pruebas aislado. Antes de publicar: sintaxis, pruebas unitarias, integración D1, pruebas E2E Playwright de registro válido e inválido, duplicados, login, persistencia, logout, roles, creación de batalla, invitaciones, votos, réplica, publicación, móvil y escritorio. Verificar versión desplegada y smoke test. Nunca declarar probado lo que solo fue programado. Registrar limitaciones y plan de reversión. No usar datos reales en pruebas.
