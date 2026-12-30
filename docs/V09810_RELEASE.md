# V0.9.8.10 — Wawel junction, Dragon timing and five guardian lights

Baseline `79f77a5cf0f398af3c279bd8dbe5b4f0c94efbdb`. The owner specification and patch in `references/ENIME-Wawel-09810/` were read; `git apply --check` and application succeeded. Scope is the existing first sector. The source coordinate route, camera, controls, reward rules, menu and remaining sectors are retained.

## Masonry reconstruction

The supplied connector change on mapped footprint 399921635 alone produced an identical screenshot at 67 m. A development-only world raycast against the rendered static batch isolated the actual pale vertical wedge to `Historic_roof`, mapped to narrow wall footprint 295381707 at approximately 0.05–0.12 m distance from its polygon. The narrow wall was incorrectly assigned an ordinary pitched building roof. Both connectors now receive brick and the existing architectural coping instead of a gable. The tower hipped roof stays intact. The source generator `tools/blender/generate_v0989_wawel.py` ran in Blender 5.3.1 with full materials and exported `assets/models/wawel-v09810.glb` (6,353,620 bytes); all three production asset references resolve to the new version, avoiding old cached URLs. The earlier GLB remains available as a baseline. No source geography or collision geometry was changed.

Identical route-hold camera comparisons at 60, 63, 67, 70, 80 m and lanes -3, 0, +3 in 390×844 and 430×932 show the corrected wall. The exact 67/right pair eliminates the bright vertical protrusion. Raw screenshots are in `artifacts/v0.9.8.10/{before,after}/{390,430}/`, and sheets `comparison-390.png`, `comparison-430.png`. Diagnostic surface samples are in `raycast.json` and `raycast-dense.json`. The normal KAI run shows the shield and preserved tower roof; these are actual rendered frames, distinct from the static diagnostic comparisons.

## Dragon

Preparation moves to 171.1 m and telegraph to 186.1 m, preserving a 2.2-second warmup and two-second fire. Fixed-step regression verifies 15/30/60/120 FPS, pause, restart, exactly three scenic kills and no duplicate player kills. Existing lane-reversal and ordinary-wave fairness regressions remain active. The first normal-speed KAI run recorded telegraph at 186.12 m (84.60 simulation seconds), fire at 190.96 m (86.80 s), completion at 195.36 m (88.80 s), with exactly three scenic kills.

## Guardian

`config/guardian-lights.ts` defines the eye and four scaled local duct arcs. `ProjectileCombatSystem` uses swept XZ collision and earliest solid impact, one shared HP pool, and one 180 ms renewed flash timestamp. The wing and torso blockers retain armor without enclosing the rear lights behind the entire forward hull. There is no new targeting mechanism. Every direct weak point stops a standard or piercing projectile once; actual building blockers still win the collision. The existing final defeat snapshot and pooled explosion are retained. The HUD explains the five weak points.

`guardian-light-material.ts` recolors the original authored LED faces through a shared instanced shader attribute, retaining the lower weapon emitters. It uses the geometry rather than extra live overlay spheres, prevents yellow light cores shining through, and owns and disposes its cloned material with the batch. The final transient flash remains pooled. Development-only `guardian-light-scenario.ts` uses the real projectile collision system and a paused simulation for controlled screenshots. Every light independently recorded 240 -> 230 HP, armor remained 240, all five active lights red in each of the three forced LODs, no whole-body recolor. Browser screenshots `artifacts/v0.9.8.10/guardian/`, JSON and `guardian-five.log` hold individual results. The automated test also verifies repeat flash renewal and a side impact, 15/30/60/120 FPS and building occlusion.

## Verification

The original full normal-speed KAI run completed in 130.573 wall-clock seconds (128.017 simulation seconds), 7,653 sampled frames, 100 HP, three lives, three selected rewards and a single permanent first-clear bonus. No invulnerability or HP refill. Replay preserved the next-sector checkpoint. The video and telemetry are `artifacts/v0.9.8.10/videos/wawel-v09810-final.webm` and `.json`; UI recording is `-ui.webm`. Decoded representative frames include tower clearance, Dragon fire and the guardian presentation. This run preceded the final LED color-grade adjustment; the final visual evidence and tests follow below.

Final-source normal-speed KAI run with deliberate right-lane movement at 67 m: 131.239 s elapsed, 128.683 s simulation, 7,745 sampled rendering frames, 100 HP, three lives, three physical rewards and successful guardian defeat. The single-hit shield was consumed by legal combat; no HP injection or immortality. The first detailed screenshot `screenshots/wawel-v09810-final-red-kai-67m.png` shows KAI with the shield on the right, clear masonry and intact roof. Actual final video `videos/wawel-v09810-final-red.webm` and raw telemetry `.json` are under the release artifacts. Reviewed decoded scenes include 85.1 s (three lasers converging on Dragon), 87.1 s (fire), 115.93, 118.44, 121.57 and 127.55 s (five red weak points in live combat), and 129.1 s (existing defeat burst). The original capture's full UI and checkpoint replay evidence are also retained.

`npm run quality` passed on final source: strict and DOM-free TypeScript, zero-warning ESLint, Prettier, architecture/dependency rules, unit, integration, regression, production build and production capability exclusion. Local E2E ran 52 scenarios; 51 passed on the first run, while the 5→6 boundary was interrupted during a development-server update. The exact failed command's Playwright log shows `page.click('#next')` timed out after 90 seconds because the visible result was no longer present. The same test independently passed in 10.2 s on stable source, establishing all 14 boundary scenarios passed. Raw logs: `quality-final-source.log`, `e2e.log`, `e2e-boundary-retry.log`.

Two sustained 60-second measurements were run sequentially after full gameplay with Intel UHD 620 / ANGLE D3D11, MEDIUM, native 390×844, DPR 1 and 5-second warm-up. Real animation-frame elapsed timings:

| Metric | V0989 baseline | V09810 run 1 | V09810 run 2 |
|---|---:|---:|---:|
| FPS | 60.00 | 59.83 | 59.22 |
| Frames | 3601 | 3591 | 3554 |
| p50/p95/p99 (ms) | 16.7/16.8/16.8 | 16.7/16.8/17.0 | 16.7/16.8/17.9 |
| Maximum (ms) | 17.3 | 83.1 | 116.6 |
| Frames >33/50/100 ms | 0/0/0 | 5/1/0 | 29/4/1 |
| Mean active/visible drones | 11.98/11.15 | 11.98/11.17 | 11.98/11.16 |
| Draw calls | 106.49 | 106.58 | 106.67 |
| Triangles | 247821 | 247924 | 248025 |

The mean throughput is near 60 FPS and the median/tail p99 remain close to the prior baseline, but sporadic long frames worsened. No claim of stable 60 FPS on physical phones. Raw distributions are in `benchmark-final/BENCHMARK_012-MEDIUM.json` and `benchmark-repeat/BENCHMARK_012-MEDIUM.json`. No quality settings were reduced. Owner visual acceptance remains pending.

Implementation commit `2b11e2049b5355dbc16a9f6a30e15d442252f54d` was pushed to develop with exact matching remote SHA. GitHub Actions run 52852143194 passed Quality; E2E verification is tracked through the final delivery commit. No additional sector was implemented.
