# V0.9.9.3 — HUSARZ 01 / Aleja Gwiazd package 04

## Implementation

Baseline `5e9f06c7c16553b91bbde8f0815a09aab5b02e69` includes the owner-specified 735afb1 code plus its later documentation/CI fixes. The supplied LOCAL instructions and all seven art images were inspected. `git apply --check` succeeded; all eleven GLBs were copied byte-for-byte, SHA-256 verified. The exact generator is `tools/blender/husarz/build.py`, run after the older Aleja generator when authoring assets. Blender 5.3.1 regenerated all eleven models in an isolated temporary directory with matching triangle, mesh and node counts; shipped GLBs retain the exact approved binaries. No reference images are included in the game bundle. Stage 1 and existing later sectors are retained, and Stage 3 receives no new gameplay or art.

Both pilot-specific armor kits attach six original pieces using the existing WalkFire skeleton, with metallic shoulder shells, flag stripes and color-coded rear energy cores. Eight pistol variants share the previous Grip/muzzle geometry contract. The two barrels emit independent flashes and use narrow separate projectile/trail meshes; NOVA uses violet energy. All eight phase samples per pilot and weapon preserved a maximum muzzle/launch discrepancy of 0.0165 m. Base pilot GLBs and original menu art remain intact. The four tree species have 7,068 triangles each at high detail and 860 at low detail. They use the existing spatially grouped instanced LOD system and deterministic rotation/scale variation. The graded promenade blends its width and tint into the existing patterned court edge, preserving simulation geography and movement.

The pulse still lasts exactly six seconds. At release, each surviving suspended drone is marked dead and resolved by the common combat lifecycle; no late contact damage, duplicated death, or repeated elimination is possible. The regression fixture proves exactly three effects for three staged frozen units, and real recordings both clear eight drones in one simulation step. Exclude released corpses from the separation pass so the explosion originates at their frozen location. New arrivals after the pulse remain ordinary threats.

Zadlo now has a 100-point blue shield bar and a separate 170-HP red hull bar. Both authored LED materials flash red on impact in all three LODs, regardless of shield state. The original launch-vector physics, shield overkill protection, warning/laser phases and one escort pair remain. Player shield colors are determined by actual temporary protection and residual barrier HP: blue for one-hit, violet for barrier, blue shell plus violet ring if both, hidden when depleted.

ReplaySession now retains the original campaign simulation through chains of completed-sector replays, validates unlocked levels against live campaign progress when available and prevents overlapping load requests. A pure map-state helper eliminates duplicate checkpoint projection. Direct Krakow pin activation opens the appropriate city section. All existing save fields, entry history, one-time reward and three lives are retained. The test verifies byte-identical save storage during replay; returning from the menu can serialize the same validated state with canonical property ordering.

## Verification

- `npm run quality` passed: strict/domain TypeScript, zero-warning ESLint, Prettier, architecture/dependency rules, unit/integration/regression suites, build and production capability boundary. Stage 1 characterization digest `e0d28da2eefd37d0c6ad102e699683604f1caa0d8f3c02f6f09f1a9dd07adb48` and later sectors 3–16 isolation passed. The added exact pulse death/effect assertion passed independently.
- Ten star combinations released 3–9 remaining drones; all completed alongside the skip path. Both guardian pilots, 100 shield HP, overkill/splash/arc/piercing at 15/30/60/120 FPS, red flash and one escort pair, death/restart cleanup passed. Staged shield presentation validates blue/violet/both/depleted states, pilot-specific asset filtering and all eight tree nodes. An additional actual laser simulation verifies the first hit consumes only the one-hit protection and the next hit consumes barrier points (30→26) without health loss.
- Browser tests cover direct country-map entry and real 1→2→3→1→3→2→4 chains from menu and active campaign, locked sector rejection, rapid repeated action, skip intro, active sector 3 with replays 1/2 and reload. The inherited replay/restart/death tests remain. The full local Playwright suite passed 64/64 (8.8 minutes), including all 14 sector boundaries. All three added scenarios passed locally; the first menu test initially compared serialized key order after resume and was corrected to compare the actual save data, retaining strict byte identity throughout replay. The recorded active chain preserves the exact checkpoint on all seven steps.
- Visual inspection covered all three lanes at 12, 20 and 28 m, in both portrait dimensions; the court's intentional dark decorative band remains, with no visible open gap in inspected frames. High tree clusters include visible leafy sprays, while distant crowns remain simplified. No close-range tree clipping was observed in the inspected legal lanes. The original studio/reference art has finer details than the mobile models. Both pilot shells, rear cores, all eight weapon variants, violet shield from the physical reward and two distinct bolt tracks were actually rendered. NOVA's hair partly covers the core from behind but violet emission remains visible below it.

## Real-time gameplay

The original Stage 1 completion checkpoint was used for KAI and an equivalent pilot-identity fixture for NOVA. Scripted keyboard and CDP touch gestures operated the actual game at normal speed. Neither run used forced health, invulnerability or modified simulation state. Both earned three legal rewards, cleared the pulse and completed Zadlo.

| Pilot | Viewport | Simulation / recording seconds | Guardian seconds | Final HP / lives | Resolved shots |
| --- | --- | ---: | ---: | --- | ---: |
| KAI | 390×844 | 105.67 / 108.25 | 6.77 | 120 / 3 | 201 |
| NOVA | 430×932 | 105.93 / 108.36 | 7.03 | 120 / 3 | 239 |

Both actual pulse transitions were at 53.83 simulation seconds, population 8→0 within the single release step; the recorded ±0.5-second real frame window had p95 16.8/16.7 ms and p99 16.8/16.8 ms, max 16.8 ms, respectively. Canvas recordings and decoded frames were reviewed, including red guardian LEDs within the blue shield, both phases, new trees, reward collection and group explosions. Navigation recording shows actual HTML map and gameplay transition. The HUD screenshots accompany the canvas-only recordings.

## Performance and transfer

Fresh production requests of KAI/NOVA Stage 2 loaded the selected weapon/armor variants and one shared tree library, with other pilot's package 04 files excluded. Stage 1 loads none of the new files, and its GLB transfer remains 12,111,216 bytes.

| Scenario | Total transferred bytes | GLB bytes | JS heap after startup |
| --- | ---: | ---: | ---: |
| Stage 1 KAI | 22,532,298 | 12,111,216 | 70,740,081 |
| Stage 2 KAI | 25,509,823 | 17,565,924 | 91,733,155 |
| Stage 2 NOVA | 25,571,799 | 17,586,096 | 87,750,117 |

Prior Stage 2 transfer 23,619,080 bytes. The new pilot-specific asset filter limits the increase to approximately 8.0–8.3%; the original high/low tree library alone is 1,736,184 bytes. The sustained same-profile 12/14 drone benchmarks were run after a quiet-host check. Across 5–98 simulation seconds in the recorded gameplay, mean triangle count rose from 196,053 to 214,204 (KAI) and 197,983 to 214,367 (NOVA), while p95/p99 remained approximately 16.8 ms on this desktop. Capture heap rose from 174.2 to 184.6 MB and 161.7 to 173.3 MB respectively.

### Sustained hardware benchmark

Chrome headless, Intel UHD 620 via ANGLE D3D11, MEDIUM, 390×844 drawing buffer, DPR 1, 5-second warm-up. Each run samples actual elapsed requestAnimationFrame intervals for 60.016 seconds, independent of simulation dt.

| Population | Previous quiet FPS | FPS | Frames | p50/p95/p99/max (ms) | 1% low FPS | Mean active/visible | Mean calls/triangles | JS heap (MB) |
| --- | ---: | ---: | ---: | --- | ---: | --- | --- | ---: |
| 12 | 58.87 | 58.18 | 3492 | 16.7/16.8/16.8/733.3 | 14.56 | 11.98/10.95 | 85.08/225391 | 157.36 |
| 14 | 58.15 | 59.27 | 3557 | 16.7/16.8/16.8/333.4 | 26.84 | 13.98/12.25 | 82.61/225228 | 155.09 |

Mean simulation/rendering submission times were 0.679/6.550 ms and 0.696/6.230 ms. Frames above 33/50/100 ms numbered 11/4/3 and 6/4/3 respectively. Mean triangle count increased from approximately 203968/206019. The average 60 FPS target remains slightly unmet and isolated long frames persist. Physical-phone performance is unverified. Raw samples and screenshots are retained under `artifacts/v0.9.9.3/benchmark/`.

## Evidence

- `artifacts/v0.9.9.3/final/videos/finale-390.webm` and `finale-430.webm`, raw frame rows and decoded frames.
- `artifacts/v0.9.9.3/final/screenshots-final/` — gameplay, entry, pulse, separated shots, shield and finale.
- `artifacts/v0.9.9.3/model-inspection/` — both fitted kits, eight actual weapon variants, all three entry lanes, earned NOVA shield and armor.
- `artifacts/v0.9.9.3/navigation/replay-chain.webm` — direct Krakow entry and seven preserved checkpoint steps.
- `artifacts/v0.9.9.3/comparisons/` — previous/current matching route milestones.
- `artifacts/v0.9.9.3/production-transfer.json`, `assets.json`, `quality-release.log` and local browser logs.

Commercial visual acceptance belongs to the owner. Physical-phone performance remains unverified. No production deployment or Stage 3 development was performed.

CI follow-up: the initial source run completed 61/64 browser cases. Two new replay scenarios attempted to click the optional intro skip button after its timed fade had already begun; the third exhausted its aggregate timeout on the software runner. Replay tests now wait for the natural intro readiness as earlier replay tests do, with a per-replay aggregate time budget and individual readiness deadlines. All three corrected scenarios passed locally in 53.8 seconds. Save, navigation and rapid-click assertions remain intact. The separate mission intro tests still exercise the skip button.
