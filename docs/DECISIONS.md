# ADR · 2026-12-13

001 · Mantener Worker modular y D1. La autorización de lectura debe compartir
instantánea SQL con los datos. Usar comparación condicional y triggers para que
dos aceptaciones no puedan crear dos miembros. Coste de cambio, ensayar cada
migración en SQLite y D1 local y revisar triggers al cambiar el esquema.

002 · Invitaciones ligadas a UUID de cuenta. Conocer un ID de invitación no
autoriza aceptarla. El usuario comparte su identificador de forma voluntaria.
Se evita publicar un directorio de personas. Falta un flujo visual de intercambio.

003 · Node 22 y Node Test Runner con SQLite integrado. Única dependencia npm
de desarrollo, Acorn 8.19.2 MIT, comprobada en el registro npm y con integridad
en lock. Analizar AST sin introducir un compilador en el Worker. Wrangler 4.173.1
es herramienta externa del entorno, no cubierta por npm audit del proyecto.
Revisar dependencias transitivas antes de llevar D1 a CI.

004 · Conservar por ahora el grafo de importación y el presupuesto por función
de Acorn. ESLint complexity no cuenta exactamente las mismas decisiones. Antes de
sustituir comparar resultados sobre funciones de referencia y exigir igual cobertura.
Probar ESLint para símbolos y errores semánticos, sin una segunda regla equivalente.
Prettier 3.10.2 MIT (Node >=14, registro npm, README oficial y SHA-512 verificados)
solo controla formato en archivos enumerados en package.json. Sin dependencias de
ejecución nuevas. Priorizar checkJs para contratos y Fast-check para árboles.
Playwright con Axe queda para verificar teclado, foco y lector de pantalla junto
con revisión manual. No sustituir controles de autorización por validación cliente.

005 · Evitar borrado físico y cambios de subárbol implícitos. Versionar cada
modificación y conservar la instantánea previa en una transacción. No purgar
historial sin política de retención y autorización. Las ediciones de espacios
públicos son visibles inmediatamente, por lo que sigue pendiente un flujo editorial.
