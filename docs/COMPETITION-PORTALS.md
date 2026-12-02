# Competition portals and contestant roles

User requested branded competition spaces, contestant views, administrator-issued access passwords and disqualification controls.

## Branding
Organization defaults and event-specific overrides: logo, cover, accent colors, description, links, sponsors and rules. Original NEOS ORIGO platform attribution remains. Validate raster uploads by size and decoded type; reject executable SVG/HTML; use controlled object storage with quotas and authorization. No paid storage enabled without approval.

## Access
Account identity separate from event membership. Roles scoped to organization/event: administrator, host, judge, contestant; public spectator read-only. Global admin restricted to authorized NEOS ORIGO staff. A person may hold different roles across events; prevent judging own battle. Administrator issues unique expiring revocable enrollment codes, hashed at rest, rate limited, redeemed by authenticated contestant; never share account passwords. Public registration optional, approval configurable. Contestants see own schedule, registration, opponents, rules and published results, never secret ballots.

## Discipline
Registration states pending, approved, rejected, withdrawn, suspended, disqualified. Event administrator can issue warning, penalty, suspension or disqualification with reason, scope, timestamp and audit actor. Confirmation required; retain historical ballots and results, do not silently delete or recalculate. For active/published battles require explicit resolution under event rules (forfeit, cancellation, reviewed correction); record appeal/reversal and history. Global bans separate from event sanctions, restricted to platform admin. Public display only necessary competition status, private disciplinary details access-controlled.

## Implementation order
Inspect existing schema and permissions; additive migrations; server-side scoped authorization; invitation redemption; contestant portal; discipline workflow; branding uploads and accessible theme overrides. Regression tests for cross-event access, role escalation, expired/reused codes, self-judging, private ballots and disqualification. Preserve existing accounts/events and scoring behavior. This is a specification, not deployed functionality.
