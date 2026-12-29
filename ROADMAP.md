# Roadmap

## V0.9.4
Independent world physics, architecture extraction, deterministic encounter distribution, save validation, terrain-aware shadows, regression protection and quality tooling. No campaign expansion.

Implemented and verified locally and in CI. See docs/CURRENT_STATUS.md and docs/OPEN_BLOCKERS.md for evidence and outstanding acceptance limitations. V0.9.6.2 is the current verified engineering milestone.

## V0.9.4.1 — Architecture hardening

Continuous player collision, corrected surface route, responsibility extraction, benchmark matrix and browser regressions. Remaining constraints are tracked in the technical documentation.

## V0.9.5 — Advanced gameplay and balance
- More intelligent enemy formations and additional drone behaviours.
- Advanced boss encounters and meaningful weapon combinations.
- Improved difficulty progression and continuous campaign balancing simulations.

## V0.9.6 — Gameplay polish and combat accuracy (baseline)

See docs/ACTIVE_TASK.md. Correct geography and projectile accuracy, independent locomotion, capsule choices, session lifecycle, sector guardians, campaign balance and verification.

## V0.9.6.1 — Architecture hardening (verified)
Behavior-preserving refactoring, registry extension, typed ownership, test organization, CI Chromium verification and measured performance. 600/600 exact final campaign records and zero ESLint warnings. The transition frame-time target remains open; see docs/PERFORMANCE.md. V0.9.7 is now the subsequent approved vertical slice.

## V0.9.6.2 — Combat presentation stability

Stable camera reference, directional gait, terrain-cleared projectile presentation, restrained landmark cue and automatic graphics quality. Preserve simulation and equipment balance. All 600 campaign records are identical, 31 browser tests passed, and the 10,045-position geographic camera regression passed. Actual recording and performance limitations are documented in docs/PRESENTATION_V0962.md and docs/PERFORMANCE.md.

## V0.9.7 — Wawel commercial vertical slice
Primary benchmark: Sky Force Reloaded. Improve tree models, shoreline geometry, river rendering, building facades, recognizable Wawel architecture and an original professional Wawel Dragon model. Improve weapon visibility, explosions, mechanical debris, projectile trails, lighting, atmosphere, environmental destruction, character presentation and professional UI. Preserve original ENIME visual identity and asset rights.

The approved art direction is captured in the three ENIME owner references. The campaign plan covers 100 sectors within Poland, culminating in Warsaw. Only the existing 15 Krakow sectors are playable; no additional cities were implemented in V0.9.7.

## V0.9.7.2 — Owner-approved gameplay follow-up (implemented)
- No additional missile launchers.
- Large drones and missiles must be observable early, with no sudden near-player arrivals.
- Improve surviving drones' final committed charges while retaining deliberate dodge counterplay.
- Preserve actual remaining HP on sector transitions; remove automatic full healing.
- Retain the accepted V0.9.7.1 rendering, controls, projectile physics and architecture.

## V0.9.8
Authored playable Wawel environment, discrete owner-approved pilot turntable and real campaign-map integration. Geographic sources remain intact. Evidence and limits: docs/V098_WORLD_AND_MENU.md.
