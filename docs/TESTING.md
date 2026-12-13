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
