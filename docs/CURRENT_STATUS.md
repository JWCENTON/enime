# Current status — V0.9.5 active development

The V0.9.4.1 material below is historical; current release evidence and scope are tracked in ACTIVE_TASK.md.

The active game uses world-space simulation and a rigid camera-space view transform. Ordinary bullets retain their launch velocity and physical range. Drones keep their own positions and velocities; the player tangent is used for fair forward acquisition. The world, rendering and fixed simulation clock are independently owned. The campaign still covers Krakow's fifteen existing sectors. Save schema version 2 and legacy migration remain supported.

## V0.9.4 historical verification

- Production build, strict TypeScript, lint (complexity warnings), formatting, dependency-cycle check, nine existing/new regression suites and Playwright pilot selection/active gameplay passed locally. The package and root lockfile version are 0.9.4.
- The first sector completed at 580.318 m after approximately 263.78 simulation seconds in a real-time hardware-rendered browser recording, without invulnerability. A separate accelerated browser capture reached sector 2 through the normal completion UI while retaining NOVA, equipment and three lives. The acceleration is development-only.
- After the final camera correction, a real-time retest ended in defeat at 514.91 m (234.05 simulation seconds), with exactly two lives remaining. A subsequent final-code 4x retest completed all 580.318 m with 22.15 HP and three lives, then entered Smocza Jama with the same pilot, armor and dual pistol. All three recordings had no page errors. This verifies both defeat and progression; it does not establish a guaranteed completion rate. [Recorded gameplay metrics](evidence/v0.9.4/gameplay-results.json).
- Actual browser projectile hit tests succeeded at 5, 10, 20, 30, 40 and 50 m. The headless tests exercise straight, 45-degree, 90-degree and S-shaped routes and the four required step rates; they also test moving targets, piercing, solid walls, camera transform, terrain shadow sampling, checkpoint life consumption and shared resource ownership.
- Six seeded geographic pacing simulations completed; see ENCOUNTER_DIRECTOR.md. Measured frame-time results and methodology are in PERFORMANCE.md.
- Browser screenshots are stored locally under artifacts/v0.9.4/screenshots; recordings are under artifacts/v0.9.4/videos. The evidence includes a real turn around 32.6 m, reward choice, heavy-drone approach, terrain positions, and sector transition. Browser resolutions: 390x844, 430x932 and 1920x1080. The evidence directory is excluded from Git to avoid committing bulky recordings.

## V0.9.4 historical limitations

See OPEN_BLOCKERS.md and TECHNICAL_DEBT.md for route/building intersections, discontinuous sector geography, visual limitations, mobile hardware validation, coverage and architectural debt. The release has verified engineering improvements; final visual and commercial acceptance belongs to the owner. V0.9.5 implementation has not started.

## V0.9.4.1 verification

- Original OSM underground passage and cathedral endpoint conflicts resolved through a new connected outdoor route, 604.212 m. All existing buildings retained. Continuous swept player movement, all fifteen centerlines traversable, old route and thin-wall regressions pass.
- Ascension reduced from 810 to 553 physical lines, main.ts from 480 to 454. New responsibility owners and read-only presentation interface documented in ARCHITECTURE.md. Legacy Battle is called only by two historical scripts. Twelve ESLint warnings, zero errors; no cycle violations. Strict TypeScript, formatting, build and all eleven Node test suites passed. Browser tests: 13/13 on final route, including actual shield destruction/reward collection, armor and weapon, death, reload/retry, turn, drone movement, corrected route, completion and Watcher. The npm SemVer representation is 0.9.4+1 in package.json and the root lockfile; owner-facing milestone is V0.9.4.1.
- Real-time defensive run completed all 604.212 m with 71.8 HP, two armor upgrades, three lives and then entered sector 2, without invulnerability. The preceding balanced run failed at 416.57 m, with two lives remaining. Both had zero page errors. A separate normal-speed scenario recording captures the turn, bypass, corrected endpoint, armor/weapon acquisition and Watcher. Local evidence paths: artifacts/v0.9.4.1/videos/sector-1-real-time.webm and scenario-review.webm; screenshots in artifacts/v0.9.4.1/screenshots; metrics in docs/evidence/v0.9.4.1/gameplay-results.json. Three defensive and two of three balanced headless trials completed, using the actual geographic simulation, with no invulnerability. Full campaign balance is not claimed.
- Coverage: 48.91% lines, 81.37% branches overall; physics 99.29% lines, AI 96.91%, new systems 98.93%, persistence 98.01%. See evidence/v0.9.4.1/coverage-summary.json. Rendering has separate actual browser verification and remains low in Node coverage.
- All eight sustained final populations completed 60-second measurements after warm-up, all four profiles received DPR 2 spot checks, and seven additional benchmark scenarios completed. Raw frame intervals are committed in compact form; full per-frame resource samples are local. The performance acceptance gaps (high-load lows and sector-transition hitch) are documented in PERFORMANCE.md. V0.9.5 has not started.

## V0.9.5 active implementation

Package and lockfile 0.9.5. The authoritative checklist is ACTIVE_TASK.md. Forward-only automatic firing is verified and default horizontal targeting is removed. Special targeting requires an explicit ability. Initial 9000-run balance and sustained mixed benchmark complete; final tuned verification and boss/visual acceptance remain open. No V0.9.6 work has begun.

## V0.9.6 development checkpoint

See ACTIVE_TASK.md for current verification. The first sector has a corrected physical route length of 576.047862 m. Standard weapon aim remains FORWARD_ONLY. Model-size hit volumes and terrain slope-aware launch are implemented. First-sector reward shields use 30/50/60/70 HP. All 12 non-chapter-boss sectors have guardian completion gates. The remaining geographic connector and balance gaps are explicitly documented. Owner acceptance remains open.
