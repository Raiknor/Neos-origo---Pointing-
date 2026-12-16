# Freestyle format templates and organization approval

Founder requirements: competition systems support presets, customization and reusable configurations. Creating an organization always requires direct communication with the founder or an authorized NEOS ORIGO manager and explicit human approval. Registration or verified status alone never grants organization creation.

Proposed implementation: preset, adapted preset and custom format modes; versioned reusable templates scoped to organizations; configurable participants, teams, rounds, timing, judging criteria, scoring scales, weights, tie rules, penalties, qualification and attendance adaptation. Validate compatible settings before publication. Freeze a versioned rules snapshot for each published event; changes after competition starts require explicit audited procedure. Keep global ranking eligibility, conduct rules, security and MICE model definitions separate from custom competition rules.

Organization applications remain pending until a designated manager records direct contact and explicitly approves. Only server-authorized founder/manager roles may approve; no self-approval or automatic creation. Record approver, applicant, contact confirmation and decision time; avoid storing unnecessary private conversation content. Existing organizations require review rather than automatic deletion. Organization approval does not automatically authorize every member to create events. See the execution record below for implementation status.

## Ejecución 002 · implementación local posterior a la especificación

0008 importa organizaciones existentes como pendientes y conserva sus eventos.
GET y POST /api/organizations muestran estado y permiten solicitar hasta cinco veces
por día. POST /api/organizations/review exige designación en organization_reviewers,
otra cuenta y confirmación explícita de contacto para aprobar. Ni admin ni verified
confieren este mandato. La lista empieza vacía. No se concede ningún rol al instalar.
Solo el propietario aprobado puede crear nuevos eventos. El contacto se comprueba
humanamente fuera de la plataforma. No se almacena la conversación. El registro de
decisión y el alta se confirman juntos. Antes de uso real, acordar designaciones y
revisión de registros heredados con el fundador. Sin migraciones remotas.
