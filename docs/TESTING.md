# Reproducción desde la raíz

Usar Node 22.24.0. Ejecutar npm ci --ignore-scripts y npm run verify.
La CI ejecuta los mismos controles por separado. npm audit requiere red.
La puerta falla con avisos altos o críticos. Acorn examina módulos JS de aplicación,
ciclos estáticos, funciones con cuerpo idéntico de 120 caracteres o más y decisiones
por función. Presupuesto nuevo 12. scripts/complexity.json recoge techos heredados,
no objetivos. No cubre plantillas de cliente, clones parciales o tipos.

Con Wrangler 4.173.1 en PATH ejecutar npm run test:d1 desde una copia sin secretos.
Usa un directorio temporal nuevo, schema.sql y dos pasadas de migraciones locales,
un puerto efímero y cuentas ficticias. Comprueba registro, cookie, sesión revocada,
privacidad, alta y baja de editor y dos aceptaciones HTTP simultáneas (200 y 404).
Conserva registros temporales fuera de Git. No ejecuta despliegues.

Siguiente evaluación por utilidad y licencia. ESLint, Prettier, checkJs y Actionlint
para autoría, Gitleaks y protección de secretos, comprobar alcance de CodeQL y
Dependabot. Comparar Dependency Cruiser y Knip con controles actuales antes de
añadirlos. Fast-check para árboles, Vitest Workers para bindings y Playwright,
Axe y Lighthouse para UI. Revisar teclado, lector de pantalla y móvil manualmente.
No se han ejecutado esas herramientas en este ciclo.

### Ejecución 002
npm run check incluye npm run format:check. npm run verify añade pruebas SQLite
de aprobación, límites, auditoría y árbol. npm run test:d1 también verifica
que no se puede crear una organización implícitamente, el listado de miembros,
los conflictos de jerarquía y el historial. No confundir el ensayo de API con
pruebas de interfaz. La aprobación positiva y el contador se probaron en SQLite.

### Ejecución 003 (sustituye las referencias a Wrangler externo y herramientas pendientes)

Node 22.19 o superior compatible con las herramientas. Desde la raíz usar
npm ci --ignore-scripts, bash scripts/secrets.sh, npm run verify, npm run test:d1
y npm run test:browser. Los dos últimos crean directorios desechables, ejecutan
Wrangler local fijado por npm, prueban instalación limpia, segunda pasada y
actualización de una organización verificada con un evento ficticio preexistente.
Se espera que conserve el evento y requiera revisión. La limpieza detiene el
proceso de prueba y retira la copia temporal al salir. No usar datos reales.

Playwright usa Chromium del sistema o CHROME_BIN con la ruta de Chrome local.
En CI se usa Google Chrome del runner. EVIDENCE puede indicar un directorio
existente para generar capturas. Se ensayan dos sesiones, creación, edición,
historial, restauración, temas, permisos e invitaciones. Axe evalúa reglas
automatizables A y AA en cinco estados. Se comprueba ancho 375, Escape y Enter.
No acredita WCAG completa, compatibilidad con lectores de pantalla ni hardware real.

### Ejecución 004

npm run db:dev inicializa el esquema y aplica migraciones locales. npm start
usa la configuración de desarrollo. npm run test:d1 y npm run test:browser usan
otra configuración y carpetas temporales. La base de actualización contiene un
evento anterior. No debe considerarse una copia de todas las versiones históricas.

npm run verify ejecuta 49 pruebas. checkJs estricto cubre input.js, credentials.js
y blocks.js. Las propiedades generativas prueban reglas, puntuaciones, equipos,
ciclos y CSS inválido. El ensayo de D1 mide 30 lecturas en cinco grupos de seis
sin umbral de latencia. Incluye registro simultáneo y guardado editorial concurrente.
El arbitraje se caracteriza con SQLite en memoria. El navegador recorre ocho estados
con Axe, exportación JSON, diseño de portafolio y simulación. No equivale a un
ensayo de carga distribuido ni a una auditoría manual completa de accesibilidad.
