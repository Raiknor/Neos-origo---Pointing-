# Revisión de integración 004

El 13 de diciembre de 2026 GitHub indicaba tres borradores abiertos, sin
conflictos ni comentarios de revisión en línea. En cada salto se comprobó
git merge-base --is-ancestor y se comparó git merge-tree --write-tree con el
árbol de la punta. Los resultados fueron idénticos.

| Serie | Base | Punta | Commits | Árbol simulado |
|---|---|---|---:|---|
| #1 | 0634be0 | 609a4d2 | 5 | 70692b2ed02c21615467b951ec6dd984ba9f708f |
| #2 | 609a4d2 | 57d3b11 | 6 | 43ee74fe1a85a20cc994378002adda9d1bfa82de |
| #3 | 57d3b11 | 395ba83 | 4 | f00e32aedc86a0205b848f9f57450fc1b8bd55ab |

Ruta propuesta para revisión. dev/consolidation-004 parte del árbol de #3
y apunta directamente a dev/ecosystem-builder. Conserva los 15 commits sin
reescribir. Revisar los rangos anteriores y luego 395ba83..HEAD. Si se aprueba
la consolidación, integrar solo el candidato y comparar el árbol resultante
antes de cerrar los borradores originales como sustituidos. Si se elige la
ruta escalonada de INTEGRATION.md, no integrar además el candidato completo.
Tras un squash crear una rama limpia desde desarrollo y trasladar solo el rango
pendiente. Si cambia la base, repetir las simulaciones, diff, CI y migraciones.
No se ha efectuado ninguna fusión.

Hallazgos. #1 restablece sesiones y permisos de espacio. El hash heredado carecía
de versión. #2 valida designación, contacto, identidad del propietario y estado
antes de insertar eventos. Verificación pública y administración son distintas.
Las escrituras heredadas sobre eventos existentes requieren revisión separada.
#3 incorpora controles y UI pero las pruebas copiaban la configuración de
producción. Los contadores por origen penalizaban redes compartidas. El voto
consultaba expiración y revocación antes del lote. Ninguna simulación garantiza
compatibilidad con datos remotos. CI solo utiliza datos sintéticos.
