# Integración escalonada

Orden de revisión hacia dev/ecosystem-builder. Nunca usar main como destino.

1. PR 1, dev/engineering-foundation-001, extremo 609a4d2.
2. PR 2, dev/organization-approval-002, seis commits de 609a4d2 hasta 57d3b11.
3. dev/quality-builder-003, cambios posteriores a 57d3b11.

Mantener las ramas base hasta reconstruir las dependientes. Antes de integrar,
registrar los SHA revisados y comprobar que no se añadieron commits sin revisar.
Si el historial se conserva, cambiar la base del siguiente PR a desarrollo y comprobar
la comparación y CI. Con squash los SHA originales ya no son antepasados.
Después del squash de #1, partir de origin/dev/ecosystem-builder actualizado
en una rama auxiliar nueva. Aplicar con git cherry-pick el intervalo exclusivo
609a4d2..57d3b11 en orden. Revisar conflictos o abortar si hay dudas.
Comparar git range-diff contra la serie original, revisar cambios de árbol
y ejecutar npm ci --ignore-scripts, npm run verify y npm run test:d1.
Abrir un PR de sustitución en borrador hacia desarrollo, enlazar el original
y verificar CI antes de cerrar el anterior. Repetir para 003 usando 57d3b11
como límite inferior. No reescribir ramas compartidas. No desplegar ni aplicar
migraciones remotas como parte de esta secuencia.
