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
