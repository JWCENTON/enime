# V0.9.9.2 — Aleja Gwiazd package 03

## Implementation

Baseline `d7fee235e86bb8e9d9b079feb0e3a56a91ec8f8a`. The local instructions were read, `git apply --check` succeeded, and the supplied ALEJA-03 patch was applied and integrated. All 13 GLBs are byte-identical to the owner package. The four pistol models replace package 02; the nine additional assets comprise two fitted armor kits, the skyline and six Wing/Bastion LOD meshes. The original source generator is maintained in `tools/blender/aleja02/build.py`. Blender 5.3.1 successfully generated all 22 outputs in an isolated artifact directory, including all 13 supplied assets with matching triangle, mesh and node counts. Re-exported binary hashes differ; production retains the byte-identical supplied GLBs. No reference image or workshop asset is loaded in production.

Aleja's ordinary scouts, Wing and Bastion have 10, 15 and 50 HP respectively. Bastion enters at 184 m; the last ordinary wave starts at 161 m and the final guardian starts at the route endpoint. The original six-second star pulse remains available. The guardian has a 50-point shield and 170 hull HP. Its breaking shot is absorbed in full, including a piercing shot with surplus damage; splash and electrical effects cannot bypass an active shield. One pair of scouts approaches after shield collapse. The 14-threat population cap is retained. The renderer and simulation use the same shield ellipse and package-derived XZ collision hulls for Wing and Bastion. Prior Stage 1 and later-sector behavior remains characterized by the existing hashes.

The shared reward overlay displays a compact projected pickup prompt above an open Aleja item. It leaves space for the other offer, and the actual collected double-shot upgrade is acknowledged as `PODWÓJNY STRZAŁ · 2×`. Physical acquisition requires alignment within the existing pickup envelope. Passing outside the envelope grants nothing. Full game tests exercised both paths. No weapon, save-schema or Stage 1 reward change is required.

The armor renderer attaches six authored pieces to the selected pilot's WalkFire joints, including rear plates and shoulder inserts with pilot-specific colors; legacy armor is hidden when the fitted set is visible. The four revised pistol models retain the shared grip/socket interface. Both rigs and all four variants were measured at eight animation phases; maximum muzzle error 0.0165 m. The existing instanced drone renderer animates named rotor geometry and selects three LODs; the distant model intentionally omits animated rotor blades for economy. The skyline is sector-owned and uses static emissive windows, without new point lights.

## Verification

- Strict and DOM-free TypeScript, zero-warning ESLint, formatting, dependency-cycle and architecture checks, unit/integration/regression suites, production build and production capability boundary passed. The final inspection also separated the open reward prompt and corrected the guardian healing notification to the existing capped 25 HP value. No simulation values changed in these final presentation corrections. The final complete quality command passed again, the two focused Playwright cases passed with the exact double-shot confirmation, and shield-break escort cleanup on death/retry/restart preserved consumed lives. The baseline Stage 1 characterization digest is `e0d28da2eefd37d0c6ad102e699683604f1caa0d8f3c02f6f09f1a9dd07adb48`; the existing sectors 3–16 isolation check passed.
- Direct shot tests at 10 and 10.5 damage require 1/2/5 shots for scout/Wing/Bastion, from all three lanes. Shield, overflow, splash, piercing and missed pickup tests pass at 15/30/60/120 FPS. Both authored muzzle and plate suites pass. All ten combinations of star plates plus skip passed the integrated sector simulation.
- 24 additional deterministic sector trials (both pilots, seeds 42/12345/2027, with/without pulse, with/without rewards) all completed. All pulse trials lasted 360 steps at 60 Hz. Maximum population 14. These strategies use simulation steering only, and the three seeds happened to produce identical results within each strategy.

| Strategy | Completed | Final HP | Peak enemies |
| --- | ---: | ---: | ---: |
| No stars, no rewards | 6/6 | 80.72 | 8 |
| No stars, armor/damage/double | 6/6 | 114.79 | 8 |
| Stars, no rewards | 6/6 | 85.48 | 14 |
| Stars, armor/damage/double | 6/6 | 119.32 | 14 |

Both full normal-speed browser recordings reached sector completion with three lives, using a legitimate Stage 1 completion checkpoint (equivalent NOVA checkpoint with pilot identity substituted for the second capture). No invulnerability or forced health. The existing guardian-defeat rule heals up to 25 HP, capped at maximum health. A scripted controller sent keyboard input for KAI and CDP touch gestures for NOVA, without changing simulation state. Both selected three upgrades and finished with 120 HP after the legal completion reward. The guardian battle lasted 6.13/5.98 simulation seconds; actual resolved projectiles were 198/236, including 13/14 capsule impacts. Per-frame data, actual simulation shot counts and strategy outcomes are in `docs/evidence/v0.9.9.2/summary.json`.

| Pilot | Viewport | Simulation / recording seconds | Lives | Final HP |
| --- | --- | --- | ---: | ---: |
| KAI | 390×844 | 105.03 / 107.68 | 3 | 120 |
| NOVA | 430×932 | 104.88 / 107.30 | 3 | 120 |

The decoded canvas recordings were visually reviewed at eight timestamps each. Screenshots additionally include the HTML HUD, both fitted armor lines, all four pistols, LOD 0/1/2 and each plaza lane. The final compact pickup placement was adjusted after these full recordings and rechecked separately in real gameplay at both resolutions, with both offer descriptions visible. The close studio references show more surface detail than the small in-game silhouette; the main shape, orange sensor, twin rotors and color-coded armor are preserved. The skyline fills the former empty horizon near the court; background architecture remains stylized.

## Performance and transfer

Intel UHD 620, Chrome ANGLE D3D11, MEDIUM, 390×844, DPR 1, same sustained ordinary-scout benchmark as V0.9.9.1, five-second warmup and 60.016 s real RAF elapsed time per scenario. The final shield and Wing/Bastion hull adjustments and pickup layout do not affect this ordinary-scout benchmark workload.

| Drones | Prior FPS | New FPS | Frames | p50/p95/p99 ms | Max ms | Mean visible | Mean calls | Mean triangles |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| 12 | 58.20 | 58.85 | 3532 | 16.7/16.8/17.0 | 533.4 | 10.93 | 84.65 | 204490 |
| 14 | 59.07 | 59.23 | 3555 | 16.7/16.8/17.0 | 416.7 | 12.27 | 83.39 | 206128 |

A second sustained benchmark on final code measured 18.04 and 33.69 FPS, with p95 99.9/66.8 ms and p99 116.8/100.0 ms. Concurrent OneDrive and OneDrive.Sync.Service consumed 10.82 CPU-seconds over a five-second sample and remained heavily active during further observation. A third run wrote its output outside the synchronized workspace and repeated the same load, measuring 24.96 and 33.49 FPS (p95 83.2/66.7 ms, p99 116.7/100.0 ms). During that run OneDrive processes still consumed 4.86 CPU-seconds per five seconds. After synchronization load dropped to 0.20 CPU-seconds per five seconds, a fourth isolated run on final code 735afb1 recovered to 58.87/58.15 FPS (12/14), with 3533/3490 frames, p50 16.7/16.7 ms, p95 16.9/16.8 ms, p99 17.1/33.3 ms and max 533.3/366.6 ms. Average draw calls 83.89/82.87 and triangles 203968/206019. The recovery supports host contention as the principal cause of the earlier slow samples. These runs differ materially in background system load from the earlier quiet run, and all samples are retained. The 60 FPS target is not demonstrated reliably under concurrent synchronization. The final code does not change ordinary-scout benchmark simulation values. Long frame spikes remain. The Vite production build also retains its non-blocking large-chunk advisory. These are desktop hardware measurements at a mobile-shaped viewport, not a physical phone result. Actual production network requests include all 13 supplied GLBs in Stage 2, none in Stage 1. Stage 1 GLB payload remains 12,111,216 bytes. Stage 2 total increases from 23,564,995 to 23,619,080 bytes (+54,085 bytes, +0.23%). Stage 2 GLB transfer is 15,676,140 bytes. Exact network requests, raw benchmark samples, SHA-256 asset inventory and captures are local artifacts, with compact JSON committed.

## Evidence

- `artifacts/v0.9.9.2/final/videos/finale-390.webm` and `finale-430.webm`, raw frame rows and decoded frames.
- `artifacts/v0.9.9.2/final/screenshots-final/` — gameplay, rewards, shield, reinforcements, Bastion and victory.
- `artifacts/v0.9.9.2/final/pickup-390.png` and `pickup-430.png` — final separated label arrangement.
- `artifacts/v0.9.9.2/model-inspection/` — all four weapon variants, six fitted parts per pilot, three LODs and three plaza lanes using development-only inspection.
- `artifacts/v0.9.9.2/comparisons/` — matching progress screenshots from previous and current recordings (camera lane may differ slightly).
- `artifacts/v0.9.9.2/benchmark/` — complete raw frame-time samples and GPU data; `benchmark-final/` and `benchmark-recheck/` retain both contended repeat measurements; `benchmark-quiet/` contains the final isolated run.
- `artifacts/v0.9.9.2/production-transfer.json`, `assets.json`, `campaign-probes.json`, and `quality-final.log`.

Full local Playwright suite: 61/61 passed in 9.0 minutes, including all 14 sector boundaries. The source commit 2fccf5f passed both GitHub Actions Quality and E2E (run 53295258908). Two follow-up CI runs (53298381591 and 53299011763) passed Quality and 60/61 E2E cases. The inherited multi-mission replay scenario exceeded its aggregate 90-second deadline at different late steps, despite passing locally and preserving its individual readiness assertions. Its single scenario budget is now 240 seconds for software-rendered CI. Every existing assertion and per-step deadline remains intact. Both replay tests passed locally after the adjustment. Final synchronized CI results are verified in the delivery report. Remaining limitations are physical-phone testing, distant architecture fidelity, occasional GPU/asset preparation spikes and inherited geographic boundary gaps. Stage 3 development is outside this release.
