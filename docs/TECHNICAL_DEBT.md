# Technical debt — baseline
- main.ts and Ascension.step are oversized, mutate broad state and allocate per frame/step.
- Projectile and drone positions are road-relative; terrain and renderer callbacks transform them again.
- The chapter director releases waves much farther away than the closing speed and remaining route duration support.
- Contact shadows use fixed horizontal planes and approximate terrain offsets.
- Save parsing accepts weakly validated values and silently catches failures.
- Asset and texture disposal is inconsistent; geometry/material cloning and HUD text replacement allocate repeatedly.
- Legacy Battle is retained for compatibility; the active simulation depends on its level configuration.
- No lint, coverage, dependency cycle or CI quality gate currently configured.
- Later chapter geographic boundaries remain separate local routes from V0.9.3.

## V0.9.4 remediation
Independent world physics, indexed collision footprints, world-space flight, dedicated encounter/aim/projectile/save systems, rendering controllers, fixed clock and quality tooling replace the most critical coupling. UI cards update in place. Sector disposal deduplicates owned geometry, materials and textures.

Remaining: legacy Battle complexity; some Ascension public mutable state and high-complexity state machines; large procedural geographic generators; exact per-weapon muzzle skeletal calibration; common geographic frame linking all sector boundaries; complex gate openings and terrain-conforming shadow patches on sharp discontinuities; mobile GPU and full campaign balancing validation. Complexity warnings remain visible in ESLint.

Historical baseline: at approximately 347–355 m the old authored OSM path crossed footprint 295376289 and a steep NMT depression; the pilot can be occluded by this solid placeholder. The old endpoint also intersected cathedral footprint 85151350 near 580 m. Preserve the measured route; reconcile building passages and elevation against licensed survey data. Camera line-of-sight checks improve obstruction handling but cannot expose a pilot located inside a solid. Remaining SOLID limitations and source counts are recorded in ARCHITECTURE.md.

## V0.9.4.1

The two documented building intersections have been resolved for the active surface route by correcting the OSM graph and destination. The underground stair and cave are intentionally not reconstructed without measured interior data. Continuous player movement validates full proposed progress. See GEOGRAPHIC_COLLISION_REVIEW.md. Ascension is 553 physical lines (810 at the previous milestone); rendering consumes GameplayView, and damage, rewards, weapons, drone movement, spawn, combat resolution, checkpoint and encounter state were extracted. The 12 remaining lint warnings include legacy Battle, large world generators, the still-oversized simulation coordinator and explicit state-machine complexity. No suppression was introduced. Legacy Battle is isolated by its call graph (two historical scripts) and shares only the central difficulty configuration. Complete state encapsulation, mobile GPU validation and continuous intersector geography remain open.

### Lint review

The V0.9.4 review identified 15 warnings. V0.9.4.1 replaces high-complexity Ascension encounter, drone, contact and reward orchestration with responsibility-specific modules; splits approach/attack flight logic; extracts save metadata validation; and moves the development scenarios out of main.ts. The final gate retains 12 warnings, zero errors. Remaining warnings are: drone-movement advance (16), Ascension constructor (16) and file size, legacy Battle step (88) and file size, createChapterSector (31), inactive createCity (18), main render (16), advanceProjectile (19), applyReward (19), updateThreats (21) with explicit screen projection checks, and createWawel (42). The state machines and procedural geometry are still covered by regression or browser scenarios; the warnings identify review work and remain visible. Legacy Battle is not imported by the active game. Its shared difficulty dependency was already extracted in V0.9.4; removal would discard historical test coverage.
