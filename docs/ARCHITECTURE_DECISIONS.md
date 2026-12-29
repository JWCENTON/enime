# Architecture decisions

## ADR-001 — Observable behavior parity

The existing V0.9.6 campaign and all physical/geographic rules are the reference. Characterization snapshots and per-seed records compare exact results. Refactoring commits must preserve sequence and random consumption. Discovered gameplay issues are recorded separately.

## ADR-002 — Explicit rule registries

Rewards and weapon model/muzzle selection are configured in one registry each; definitions own availability and effects. Campaign data is looked up through a chapter registry. Keep pure calculations and stateful controllers separate; presentation does not mutate rules.

## ADR-003 — Application lifetime and static read boundaries

The application owns browser subscriptions and cancellation. The simulation owns health and life policy; presentation receives typed readonly values without cloning entity arrays each frame. JavaScript legacy fixtures still rely on runtime setters, so TypeScript access protection is not a security sandbox.

## ADR-004 — Incremental strictness

Enable noImplicitReturns and noFallthroughCasesInSwitch. The indexed/optional strictness audit exposed a broad migration involving generated geographic arrays and old optional properties; retain current strict mode and fix independently rather than suppressing diagnostics.
