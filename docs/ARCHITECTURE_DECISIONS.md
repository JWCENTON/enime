# Architecture decisions

## ADR-001 — Observable behavior parity

The existing V0.9.6 campaign and all physical/geographic rules are the reference. Characterization snapshots and per-seed records compare exact results. Refactoring commits must preserve sequence and random consumption. Discovered gameplay issues are recorded separately.

## ADR-002 — Explicit rule registries

Rewards and weapon model/muzzle selection are configured in one registry each; definitions own availability and effects. Campaign data is looked up through a chapter registry. Keep pure calculations and stateful controllers separate; presentation does not mutate rules.

## ADR-003 — Application lifetime and static read boundaries

The application owns browser subscriptions and cancellation. The simulation owns health and life policy; presentation receives typed readonly values without cloning entity arrays each frame. JavaScript legacy fixtures still rely on runtime setters, so TypeScript access protection is not a security sandbox.

## ADR-004 — Incremental strictness

Enable noImplicitReturns and noFallthroughCasesInSwitch. The indexed/optional strictness audit exposed a broad migration involving generated geographic arrays and old optional properties; retain current strict mode and fix independently rather than suppressing diagnostics.

## ADR-005 — Restrict diagnostic authority

Simulation setup and synthetic state changes are ECMAScript private. A constructor-injected capability is only retained by developer scenarios or test fixtures. Keep the primary simulation API focused on stepping and legitimate campaign transitions. Immutable equipment snapshots are cached until state changes; moving entities use typed readonly live views to protect presentation without hot-path cloning.

## ADR-006 — Actual extension behaviors

Weapon definitions may define an independent fire pattern, projectile speed and damage multiplier; standard definitions preserve their original calculations. New enemy definitions can be injected at spawn and govern health, movement, telegraph and damage. Reward execution is shared by the generic registry and exclusive capsule collection. Chapter-specific difficulty, reward bounds and checkpoint completion are configured by the injected registry. No test fixtures are registered in the production campaign.

## ADR-007 — GPU resource preparation

Upcoming sectors compile and upload resources while the current sector remains playable. A temporary framebuffer warms geometry, including meshes outside the current view, without changing gameplay rendering resolution. A WebGL2 fence is checked asynchronously before readiness. Chromium tracing separately measures GPU process rasterization delays. Rejected experiments (initial batch prewarm, default-framebuffer scissor warm, CSS compositor isolation) are recorded in PERFORMANCE.md and were removed from the shipping code where no repeatable benefit was shown.
