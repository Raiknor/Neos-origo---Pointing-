# Ejecución 001 · 2026-12-13

Base remota 0634be0, 20 pruebas locales y [CI previa](https://github.com/Raiknor/Neos-origo---Pointing-/actions/runs/49083487910).
La instancia indica una revisión anterior a la última publicada.
GitHub registra Workers Builds en main y pruebas en desarrollo. Filtro externo
sin confirmar. Se trabajó localmente, sin push, despliegue ni gasto contratado.

- 9b83b39 · Protocolos, lock, SHA de acciones v4 verificados por Git y controles.
- 942936c · Faltaban sesiones, cronómetros y seguimiento en una instalación nueva.
  Migración 0006, regresión de esquema y prueba Worker local. 21 pruebas.
- a1fd032 · Límites de entrada, origen, propiedad y lectura consistente. 24 pruebas.
- 62e6101 · Migración 0007 e invitaciones con revocación. 25 pruebas correctas,
  ninguna omitida, audit sin avisos. Integración local con Wrangler y dos cuentas
  ficticias, segunda pasada sin migraciones y aceptación concurrente verificada.

Validación aislada. Sin resultados de CI para los commits nuevos. Riesgos y
siguientes pasos en KNOWN-ISSUES.md y NEXT-STEPS.md.

## Ejecución 002 · 2026-12-13

[PR 1](https://github.com/Raiknor/Neos-origo---Pointing-/pull/1) en borrador
contra dev/ecosystem-builder. Se preservaron los originales localmente y se
anonimizó el correo personal antes de enviar. Árboles idénticos uno por uno.

| Original | Publicado |
|---|---|
| 9b83b39 | 2e92ce7 |
| 942936c | 6d14143 |
| a1fd032 | febed94 |
| 62e6101 | 57afd59 |
| c52229d | 609a4d2 |

GitHub Actions aprobó [push](https://github.com/Raiknor/Neos-origo---Pointing-/actions/runs/49089323044)
y [PR](https://github.com/Raiknor/Neos-origo---Pointing-/actions/runs/49089337680).
El fundador confirmó el disparador de Cloudflare solo para main. No hubo fusión.

Rama local dev/organization-approval-002 separada de la auditoría anterior.

- 0bbf754 · solicitudes, contacto, decisión independiente y panel.
- 25bdce0 · límite de autenticación en el borde.
- 449b7e5 · listado restringido y auditoría transaccional.
- 32c1935 · versiones, movimiento, archivo, restauración y prevención de ciclos.
- 0762140 · integración progresiva de Prettier.

Node 22, npm ci, npm run verify, 31 pruebas sin omisiones, cero avisos de npm audit.
Wrangler 4.173.1 y D1 local con dos pasadas. Sin pruebas de navegador, cambios
en producción ni gastos contratados. Sin CI remota para esta segunda rama.
