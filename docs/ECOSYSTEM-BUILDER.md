> Registro histórico del incremento 01. Para invitaciones y bajas consultar [el contrato actual](ARCHITECTURE.md).

# Ecosystem Builder — increment 01
Status: development only. No production migration or deployment authorized.

CAOS NOVA by NEOS ORIGO is a cultural infrastructure, not a popularity contest. Independent artists can exist without social-media profiles; visibility does not determine cultural relevance. Each crew, venue, artist or competition may develop its own space and rules. The universal index, MICE 100 and honor/conduct remain independent of local scoring and audience reactions. Future competition formats must allow asymmetric team dynamics, neutral competitive judge audio, balanced beats and flexible event registration.

## Implemented in this increment
- Authenticated creation of independent ecosystems, private by default; public and invite-only visibility options.
- Owner membership created atomically using D1 batch.
- Public discovery exposes only explicitly public ecosystems; private and invite-only spaces require membership.
- Hierarchical nodes with constrained kinds, parent validation within the same ecosystem, bounded data, permission checks and a 500-node limit.
- Roles owner/admin/editor can create nodes; member can read. Global admin is not implicitly allowed into private spaces.
- Existing competition, judging, ranking and authentication routes remain intact.

## API
GET /api/ecosystems (my spaces); POST /api/ecosystems (name, description, visibility).
GET /api/ecosystems/discover (public spaces).
GET /api/ecosystems/:id (detail and nodes).
POST /api/ecosystems/:id/nodes (title, kind, parent_id, position, config).
All write requests inherit the Worker's same-origin check. No arbitrary scripts are supported. Treat config as untrusted data in any future renderer.

## Validation
Run npm run check and npm test with Node 22 (SQLite integration tests use node:sqlite). GitHub quality workflow runs both commands on branch pushes. Migration 0001 is required in the target database before enabling the routes. Never apply it to the existing remote database without approval.
Local testing can initialize schema.sql and migrations/0001_ecosystems.sql in disposable SQLite. Do not use the production database for staging.

## Next increments
1. Secure membership invitation and revocation, edit/reorder/delete with cycle prevention, version history and audit.
2. Mobile-first builder UX, safe themes, accessible preview and publication workflow; public routes are not a visual page builder yet.
3. Portable artist identities with explicit opt-in discovery/contact, local versus universal indices, transparent MICE evidence.
4. Format Lab, registration, seeded draws, bracket graph, asymmetric and multi-team rounds, repeatable randomness and event-scoped permissions.
5. Isolated Cloudflare staging database and end-to-end tests, then founder approval before production.

Known limits: no invitations, UI, member management, custom theme editor or index calculation yet. Ecosystem IDs are used in API paths; slug routing is future work. Authentication hardening and rate limiting require separate review. Existing schema migration is unchanged; user foreign-key enforcement and audit improvements are future migrations.
