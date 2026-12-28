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
