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

006 · Mantener el presupuesto de decisiones propio. La expresión histórica ya
reconocía ArrowFunctionExpression por sufijo. Ahora se enumeran nodos explícitos
y se verifica el límite incluso en flechas anidadas. ESLint cubre errores semánticos
y checkJs estricto empieza por input.js. Fast-check prueba propiedades de entradas
y árboles. Prettier sigue en archivos acotados. No se rebajan límites heredados.

Inventario 003 verificado en npm y fijado en package-lock. Wrangler 4.173.1
(MIT o Apache-2.0), ESLint 10.17.0 y fast-check 4.11.0 (MIT), TypeScript 7.0.2
y Playwright 1.66.0 (Apache-2.0), axe-core 4.14.1 (MPL-2.0). Solo desarrollo.
Gitleaks CLI 8.30.1 MIT descargado desde su publicación oficial para Linux x64,
con SHA-256 contrastado con el activo. No se usa una acción de pago.

007 · Un solo candidato hacia desarrollo conserva los quince commits originales.
Ver [evidencia de consolidación](CONSOLIDATION.md). Ninguna fusión automática.

008 · Separar instantáneas de portafolio de la estructura de nodos existente.
La publicación mueve un puntero, guardar no publica. Los temas se guardan con
cada documento y se puede recuperar exclusivamente su diseño. Permisos editoriales
limitados a dos capacidades y reservada la publicación al propietario. Los bloques
pueden duplicarse en un documento. Se aplaza una biblioteca entre espacios.

009 · Separar judging.js y replica.js tras caracterizar arena. Bajar su presupuesto
de 116 a 87 decisiones. Comprobar el simulador en el navegador sin conectarlo al
motor oficial. Una simulación de eliminación simple no valida un formato oficial.
