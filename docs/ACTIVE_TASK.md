# Active task — V0.9.6.1

Baseline develop c12673891fd0d3847b61059b85513055aa766c95. Preserve V0.9.6 gameplay, configurations, assets, saves and geographic routes. No V0.9.7.

- [x] Baseline characterization and all prior tests.
- [x] State ownership, simulation and diagnostic responsibility extraction.
- [x] Composition root and UI lifecycle.
- [x] Reward registry and multi-chapter registry; weapon/enemy definitions audit.
- [x] Domain boundaries, strict typing and lint findings.
- [x] Test discovery, characterization, extension and E2E CI workflow.
- [ ] 600 same-seed campaign record comparison against owner-reserved-600.
- [x] Identical hardware benchmark matrix and transition comparison; measured target limitation documented.
- [ ] Documentation, focused commits, remote SHA and CI.

Previous release evidence and remaining acceptance gaps: ACTIVE_TASK_V096.md. No balancing changes authorized.

## Implementation checkpoint
- [x] Baseline characterization digest captured and retained; historical assertions preserved and rediscovered by responsibility.
- [x] PlayerVitality, SectorPopulation, explicit encounter source and diagnostic benchmark extraction; typed scalar/collection/equipment read boundaries; remaining runtime fixture accessors documented.
- [x] Application entrypoint and session menu lifecycle extraction; browser listener cleanup.
- [x] Reward and weapon definitions, extensible chapter registry and test-only extension.
- [x] Domain boundaries and stricter return/switch checks; 234 diagnostics in combined unchecked-index/exact-optional audit remain migration debt.
- [ ] Final quality/E2E, full 600 exact record comparisons, isolated performance and CI.


## Independent review checklist

- [x] 600/600 exact campaign comparisons before review changes.
- [x] Sustained hardware benchmark matrix and transition benchmark (transition target unmet).
- [x] Diagnostic capability and injected chapter difficulty, actual second chapter simulation fixture.
- [x] Save coordination and expanded dependency rules with negative fixture.
- [x] All lint warning causes eliminated, private state and explicit scenario capability, behavior extension tests and application decomposition.
- [ ] Full final-source simulation batch, final browser and CI checks.

## Release candidate source checkpoint

Source commits 8835ef4, 249c190, 8da7922, tooling 073aec1 and final measured optimization a9a18962e38024e976b9ece51b039aba64411ef1. Characterization digest unchanged; prior 600/600 full records matched. A later partial series was deliberately stopped when the domain API changed; it is not acceptance evidence. The final batch must use the frozen release candidate source and a fresh output directory.

- [x] Final sustained hardware cases under `artifacts/v0.9.6.1/performance/final-optimized-mixed` and transition under `final-optimized-transition`. Log `benchmark-final-optimized.log`; session 62495.
- [ ] Final simulation running, session 76782, log `artifacts/v0.9.6.1/release-parity.log`. Compare with `node scripts/compare-campaign-parity.mjs artifacts/v0.9.6/balance/owner-reserved-600 artifacts/v0.9.6.1/release-parity`.
- [x] Final optimized domain quality, coverage and local Playwright (29/29); inspected benchmark screenshots. Remote quality and e2e succeeded for a9a1896.
- [ ] Verify final CI and remote SHA after the production-only debug guard and documentation commits.
- [x] Benchmark evidence and measured transition limitation documented.

The simulation source is frozen at a9a1896. Later changes are presentation-only build isolation and documentation. No further behavior changes are authorized or intended.
