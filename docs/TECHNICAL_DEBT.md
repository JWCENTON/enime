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

At approximately 347–355 m the authored OSM path crosses footprint 295376289 and a steep NMT depression; the pilot can be occluded by this solid placeholder. The final endpoint also intersects cathedral footprint 85151350 near 580 m. Preserve the measured route; reconcile building passages and elevation against licensed survey data. Camera line-of-sight checks improve obstruction handling but cannot expose a pilot located inside a solid. Remaining SOLID limitations and source counts are recorded in ARCHITECTURE.md.
