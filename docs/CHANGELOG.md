# Release changelog

See the root [CHANGELOG.md](../CHANGELOG.md) for historical releases.

## V0.9.4

Independent world physics and aiming, geographic collision and terrain-aware shadows, revised encounter pacing, explicit save validation, rendering/service extraction, automated quality gates, regression tests and browser evidence. No new campaign regions. Remaining limitations are documented in CURRENT_STATUS.md and OPEN_BLOCKERS.md.

## V0.9.4.1

- Corrected the Wawel route's underground and mislocated cathedral anchor conflicts using the same OSM source; the new outdoor route is 604.212 m.
- Added swept player movement, state ownership for combat/rewards/weapon/encounters/checkpoints, read-only presentation view, boss spawn retry, indexed road sampling and numeric drone grid keys.
- Added 12 browser scenarios and continuous traversal regressions, sustained benchmark tooling and actual gameplay recording scripts.

## V0.9.5 in development

Default forward-only automatic shooting, optional targeting technology modes, bounded aerial collision tolerance, configurable capsule durability, visible payload origins, differentiated archetypes and original specialized hulls, optional objectives, chapter-specific difficulty, repair choices and asynchronous world preparation. See ACTIVE_TASK.md and BALANCE_REPORT.md for acceptance status.

## V0.9.6

- RouteValidator audits all 15 routes and prevents accepting invalid generated candidates. Exact Wawel out-and-back removed; measured first route 576.048 m.
- Standard projectiles retain immutable world-space velocity. Slope-aware launch and GLB-derived oriented hit volumes replace the previous large vertical allowance. Impact reason counters distinguish expiry, solid collisions, targets and penetration.
- Authored capsule HP 30/50/60/70, independent session states and pause/checkpoint UI, explicit endless label, route map and sector guardian completion gates.
- Separate animation layers and damage reactions using existing pilot models.
- Release verification remains tracked in ACTIVE_TASK.md; this entry records implementation, not owner acceptance.

## V0.9.6.2

- Replace animated bounding-box camera feedback with stable physical-reference framing and retained obstacle clearance.
- Blend directional lower-body animation; retain independent weapon aiming and rebase lateral input reversals.
- Keep projectile visuals above sampled terrain while preserving physical XZ trajectories and depth testing.
- Present the Dragon earlier with a bounded camera cue, and remove redundant player graphics settings.
- Add four-frame-rate presentation regressions and repeatable browser capture/decoded-video diagnostics.
