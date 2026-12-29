# V0.9.6.1 refactoring

Baseline `c12673891fd0d3847b61059b85513055aa766c95`. The active gameplay remains V0.9.6. No new city, model, balancing parameter or save schema was introduced. Package SemVer is `0.9.6+1`, the release label is V0.9.6.1.

## Characterization

Before source changes, tests/architecture/behavior-characterization.mjs captured a SHA-256 digest of reward availability/application, plans, world-space entities, weapons, saves and periodic simulation snapshots across sectors 1, 5, 10, 15 and the survival mode. Golden digest `d5b36c889cde35495a406e3287d1c50d856df24b8b98d174187480de34d25862`. The actual 600 individual campaign records from `artifacts/v0.9.6/balance/owner-reserved-600/` are the baseline. `scripts/compare-campaign-parity.mjs` compares complete records, including ordered attempts, equipment, timers, damage sources and event counters.

## Implemented boundaries

- PlayerVitality owns health, shields and life arithmetic. SectorPopulation owns initial formation and barrier creation, preserving random calls and IDs. Ascension orchestrates the current systems. TypeScript private setters prevent unrelated typed callers from replacing key state, while legacy JavaScript regression fixtures retain their accessors. Diagnostic setup calls are explicit rather than direct application mutation. The actual runtime objects are still shared, not deeply frozen; complete runtime capability protection remains a debt.
- RewardRegistry centralizes categories, availability, execution and reservation policy. Labels remain presentation data. WeaponDefinition centralizes selection precedence and muzzle socket lengths. The original archetype configuration remains data-driven; carrier/sniper payload and movement behavior are in existing independent systems.
- CampaignRegistry registers contiguous chapter data. Encounter and reward planning accept a registry argument, and a test-only second chapter exercises these paths. The actual world factory, guardian profiles, campaign progression and UI still assume the authored Krakow route dataset; adding national regions requires adapting those boundaries.
- main.ts is a composition entrypoint; application lifetime is explicit, pause/modal/settings listeners are bound by SessionMenuController and cancelled by an AbortController. Resize observation, input, animation loop, sector, asset and renderer resources have disposal paths. Some presentation objects lack explicit teardown and the application coordinator remains substantial.
- Test fixtures are organized by responsibility. Existing assertions are retained, tests are discovered by directory, type contracts verify readonly write restrictions, and CI includes a separate Chromium E2E job.
- Dependency-cruiser blocks circular dependencies and domain-to-presentation imports. `noImplicitReturns` and `noFallthroughCasesInSwitch` enabled. The combined additional indexed/optional checks exposed 234 diagnostics before correction; they remain an explicit migration backlog, without global assertions or suppressions.
- Grid ordering map and render grouping collections are reused. Existing broad-phase and collision math remain unchanged. No visual downgrade or changed simulation rate.

## Remaining work

Check ACTIVE_TASK.md for actual test and measurement results. Legacy Battle and several large geographic/rendering functions retain existing complexity warnings. The architecture is incrementally hardened, not a fully isolated domain runtime. No independent gameplay bug was fixed in this release.

## Independent review follow-up

- Diagnostic scenario operations are ECMAScript private methods. The development adapter receives a capability during construction and stores it in a WeakMap. Normal production construction receives no capability.
- Pilot and difficulty are readonly, and damage setter is TypeScript-private for legacy fixtures. Other mutable scalar state and collections still need further encapsulation.
- Chapter difficulty is supplied through the injected registry. A second test-only chapter executes the actual Ascension simulation with a distinct health and impact scale, encounter and reward schedule.
- SaveCoordinator owns save loading, checkpoint storage and transition persistence. Remaining rendering and sector transition responsibilities are still in the application coordinator.
- Domain dependency checking includes world, persistence, navigation, and additional root domain modules. A deliberately forbidden fixture verifies the rule detects a presentation import.
- Characterization digest remains unchanged after review changes. The previous full 600 campaign record comparison was exact; a new full campaign batch after review is outstanding.
- Separate strict-option audits: 203 diagnostics for noUncheckedIndexedAccess, 31 for exactOptionalPropertyTypes.
- Nine lint warnings remain (zero errors). Reward model color selection was extracted. Legacy simulation, active simulation, world generation, diagnostics and entity rendering still require targeted complexity work.
