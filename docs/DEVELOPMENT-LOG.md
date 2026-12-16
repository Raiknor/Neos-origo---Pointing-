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

## Ejecución 003 · 2026-12-13

[PR 2](https://github.com/Raiknor/Neos-origo---Pointing-/pull/2) conserva
los seis commits originales hasta 57d3b11. CI correcta para
[push](https://github.com/Raiknor/Neos-origo---Pointing-/actions/runs/49090134184)
y [PR](https://github.com/Raiknor/Neos-origo---Pointing-/actions/runs/49090139623).
Consultar [integración](INTEGRATION.md) antes de reconciliar una serie.

[PR 3](https://github.com/Raiknor/Neos-origo---Pointing-/pull/3) parte de 57d3b11.
7b93895 incorporó CI local de D1 y controles. 483b74c añadió el estudio y
[prueba de navegador en CI](https://github.com/Raiknor/Neos-origo---Pointing-/actions/runs/49090784299).
0bd1fd2 añadió rechazo voluntario y prueba generativa. 35 pruebas locales,
incluidos 50 casos de tamaño UTF-8 y 80 pares de índices en una cadena de 20 nodos.
Las pruebas detectaron supuestos de orden en ciclos y posiciones empatadas.
Se corrigieron los selectores para identificar el módulo por título.
Se aisló la ejecución de Wrangler en una copia temporal de los archivos de aplicación.

[Escritorio](evidence/003/escritorio.png) · [Móvil](evidence/003/movil.png) ·
[Ejemplo](evidence/003/demo.png) · [Diálogo](evidence/003/dialogo.png) ·
[Vista previa](evidence/003/vista.png). Datos ficticios, sin cuentas de producción.
No se autorizaron gastos, despliegues, fusiones ni migraciones remotas.

## Ejecución 004 · 2026-12-13

[PR 4](https://github.com/Raiknor/Neos-origo---Pointing-/pull/4) candidato
directo a dev/ecosystem-builder. Los originales permanecen abiertos. Línea base
de 35 pruebas reproducida. Sin fusiones, datos reales, migraciones remotas,
despliegues ni servicios contratados.

- 919c113 · árboles equivalentes y configuraciones de desarrollo y prueba.
- b2e5629 · credenciales versionadas, rotación y guardas de aprobación.
- 0894e98 y b0ca2f3 · caracterización y extracción de votación.
- eca9c93 y b5016e5 · bloques, roles, versiones privadas y editor visual.
- 35bdd52 · simulador generativo y cuadro de eliminación.
- 6524b9f y 5d4d9f2 · réplicas atómicas, expiración y cuotas de jueces.

49 pruebas satisfactorias en Node 22 y npm audit sin avisos en la ejecución local.
D1 local confirmó que una de dos escrituras concurrentes obtiene conflicto,
la retirada impide consultar la versión pública y la baja elimina el acceso.
Una muestra de 30 lecturas tardó 101 ms. No es una garantía de rendimiento.
Playwright y Axe completaron ocho estados sin infracciones detectadas.
[Editor](evidence/004/portafolio.png) · [Móvil](evidence/004/portafolio-movil.png)
· [Laboratorio](evidence/004/laboratorio.png).

## 005 · Entrada y creación
El origen exacto se configura por proceso. Chromium móvil con TLS local verificó
alta, baja de sesión y reingreso. El túnel de salida al portal externo devolvió
403 antes del Worker. Falta la prueba de Android físico. D1 verificó que la
readmisión no restaura permisos editoriales. La guía /inicio/ presenta ocho
recorridos sin asignar privilegios. Las plantillas JSON permiten reutilizar
bloques, diseño o documento tras validación en servidor, sin publicación automática.
El límite HTTP es 16 KiB por solicitud compacta. Playwright probó una importación
inválida y el retorno del JSON exportado. Axe no halló infracciones en nueve estados.

### 005 · Simulaciones aisladas
Format Lab conserva las llaves manuales v1. El objeto opcional stage usa las
mismas rondas, réplicas y criterios de evaluación sin bracket. Permite una liga,
grupos con final eliminatoria o eliminación por una o dos derrotas. El orden
manual o sorteado resuelve la posición entre equipos con iguales derrotas.
Se corrigió la inversión de lados tras perder la primera final. Los empates
en cabeza detienen el avance. El bonus conserva vidas hasta diez en eliminación.
El sorteo reproducible es para ensayos. No escribe resultados oficiales.
Faltan las reglas verificables de 3 VIDAS GAME OVER y validación con organizadores.

npm run coverage con Node 22 midió en 55 pruebas un 79,96 % de líneas,
81,75 % de ramas y 86,07 % de funciones de los módulos cargados seleccionados.
No mide los procesos de Wrangler ni la ejecución del navegador.

### Decisión criptográfica
La [referencia de Workers](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)
documenta PBKDF2 para derivación. Argon2id y scrypt no figuran como algoritmos
de SubtleCrypto en esa tabla. Evaluar por separado compatibilidad, memoria,
CPU bajo concurrencia y coste de una implementación alternativa antes de
migrar. Mantener el formato versionado y las 100 000 iteraciones actuales.
