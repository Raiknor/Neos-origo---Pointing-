# NEOS ORIGO — UX 2.0

## Principles
Mobile-first navigation: Inicio, Eventos, Arena, Ranking, Perfil. Admin scouting only for authorized roles. Preserve existing API, database and event records. Use progressive disclosure: common actions first, advanced settings in clearly labeled panels. Replace raw profile IDs with search and selection. Separate event lifecycle from battle creation.

## Visual system
Black #000000, red #B80000, white #F5F5F5, gray #2E2E2E. Editorial headings, restrained rounded surfaces, clear primary/secondary actions. Neutral competitor colors. Touch targets aim for 44px. Visible keyboard focus and accessible labels. Spanish status names.

## Motion
Use CSS transform/opacity, typically 120–220ms; no infinite decorative animations, flashing or layout-shifting transitions. Honor prefers-reduced-motion. Keep judge input and timer stable during updates.

## Interaction and stability
Pending, success, error and empty states for each action. Prevent duplicate submissions; preserve unsaved form values during recoverable errors. Never show success before server acknowledgment. Confirm irreversible actions. Keep ballots private until authorized publication. Reconnect with bounded backoff and show synchronization status. Do not cache sensitive ballots or sessions in shared storage.

## Delivery gates
Existing regression tests, browser end-to-end registration/login/event/battle/judge flows, phone viewport checks, keyboard navigation, reduced motion and network interruption checks. Measure LCP, INP and CLS. Deploy only after checks; verify production and retain rollback path. No new paid service or framework required for first iteration.

## Research
- Nielsen Norman Group: https://www.nngroup.com/articles/progressive-disclosure/
- Nielsen Norman Group: https://www.nngroup.com/articles/animation-usability/
- W3C WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C reduced motion: https://www.w3.org/WAI/WCAG22/Techniques/css/C39
- web.dev animation performance: https://web.dev/articles/animations-guide

Visual references proposed for later comparative review: FACEIT, Linear, Spotify, Challonge. This document is a design specification, not confirmation that the redesign is implemented.
