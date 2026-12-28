# V0.9.4 current status

The active game uses world-space simulation and a rigid camera-space view transform. Ordinary bullets retain their launch velocity and physical range. Drones keep their own positions and velocities; the player tangent is used for fair forward acquisition. The world, rendering and fixed simulation clock are independently owned. The campaign still covers Krakow's fifteen existing sectors. Save schema version 2 and legacy migration remain supported.

## Verification

- Production build, strict TypeScript, lint (complexity warnings), formatting, dependency-cycle check, nine existing/new regression suites and Playwright pilot selection/active gameplay passed locally. The package and root lockfile version are 0.9.4.
- The first sector completed at 580.318 m after approximately 263.78 simulation seconds in a real-time hardware-rendered browser recording, without invulnerability. A separate accelerated browser capture reached sector 2 through the normal completion UI while retaining NOVA, equipment and three lives. The acceleration is development-only.
- After the final camera correction, a real-time retest ended in defeat at 514.91 m (234.05 simulation seconds), with exactly two lives remaining. A subsequent final-code 4x retest completed all 580.318 m with 22.15 HP and three lives, then entered Smocza Jama with the same pilot, armor and dual pistol. All three recordings had no page errors. This verifies both defeat and progression; it does not establish a guaranteed completion rate. [Recorded gameplay metrics](evidence/v0.9.4/gameplay-results.json).
- Actual browser projectile hit tests succeeded at 5, 10, 20, 30, 40 and 50 m. The headless tests exercise straight, 45-degree, 90-degree and S-shaped routes and the four required step rates; they also test moving targets, piercing, solid walls, camera transform, terrain shadow sampling, checkpoint life consumption and shared resource ownership.
- Six seeded geographic pacing simulations completed; see ENCOUNTER_DIRECTOR.md. Measured frame-time results and methodology are in PERFORMANCE.md.
- Browser screenshots are stored locally under artifacts/v0.9.4/screenshots; recordings are under artifacts/v0.9.4/videos. The evidence includes a real turn around 32.6 m, reward choice, heavy-drone approach, terrain positions, and sector transition. Browser resolutions: 390x844, 430x932 and 1920x1080. The evidence directory is excluded from Git to avoid committing bulky recordings.

## Remaining work

See OPEN_BLOCKERS.md and TECHNICAL_DEBT.md for route/building intersections, discontinuous sector geography, visual limitations, mobile hardware validation, coverage and architectural debt. The release has verified engineering improvements; final visual and commercial acceptance belongs to the owner. V0.9.5 implementation has not started.
