# V0.9.8.8 — Wawel visual polish and combat fairness

Baseline `e6a190fb66e685c111b2bd6ac3baccd39e04d8ab`. Read the full `references/ENIME-Wawel-0988/LOCAL-WAWEL-0988.md`; `git apply --check` and `git apply` succeeded on the new `WAWEL-0988.patch`. The implementation commit is `601752aad6263f0a23798bc249f6f05355ad0685`. Scope remains Wawel, with no change to the Crisp menu, ordinary weapon physics, rewards, route geometry or other sectors.

## Architecture and visible corrections

- `tools/blender/generate_v0988_wawel.py` exports `assets/models/wawel-v0988.glb` (6,605,152 bytes) with Blender 5.3.1. The tower's dark stripe is an angled facade, not an opening. The real 98/112/125/138 m right-lane comparisons show the corner remains shadowed while its brick pattern is readable. Common metric UV scale (2.5 m), shared masonry maps and local diffuse-derived fill harmonize the lower band without adding coplanar overlays. Added a narrow projecting stone cornice. The open gable strips now derive orientation from the footprint winding, and roof triangles explicitly face upward. The 185 m comparison shows the black wedge under the eaves removed. GLB regression retains zero overlapping brick/limestone pairs (976 in the historical original) and validates finite UVs and upward roof normals. The source footprint and elevation provenance remain intact.
- `BoulevardKit` uses the full lamp model to 84 m rather than 36 m, with hysteresis and only one batch where no distinct low model exists. Both authored lamp LODs have the same emissive glass setting. Instanced glow falls off continuously from 40 to 92 m, without individual lamps adding dynamic lights. Paired first-lamp views show the distant grille and glass rather than an abrupt featureless silhouette.
- `courtTerrainCap` is a render-only clearance function. The coarse 4 m terrain mesh is capped within one cell diagonal of the existing court. The 10 cm interpolation grid found 2,814 samples above the nominal paving before the change, zero afterwards (maximum clearance 0.345 m). The flag-side triangle is absent in both portrait sizes. Plants are filtered from the apron and three candidate smaller Chestnut crowns frame the background where the ground and footprint checks permit. The far path and distant buildings remain stylized. The court, rosette, actual ground sampling and collision geometry are unchanged.
- The existing sky shader adds subtle high-horizon streaks. The river's two flowing normal samples and low-frequency ripples use active simulation seconds rather than distance (`setVisualTime` in `createWawel`, supplied by the existing application update). Time advances at the fixed court distance during guardian combat and stops when the game clock pauses. This is a stylized sky reflection, not scene-wide planar reflection.

## Combat and fairness

The Wawel director distributes 10 normal waves at 12, 21, 30, 36, 42, 48, 54, 60, 65 and 99 simulation seconds. The last pre-event regular wave starts at 143 m, and regular combat resumes at 217.8 m. The existing environmental director, three exclusive scenic drones, two-second flame and independent laser/strike rules remain. The regression passes for both extreme lanes, centre and lateral reversal, sampling 1,295 fixed steps each during the 168.5–216 m cue with zero ordinary threats. Additional diagnostic trials at five seeds and three lanes confirmed zero ordinary threats during the cue. Diagnostic HP maintenance isolates timing and is not used in the real recording. The timed guardian opening uses 1.8 s of continuous readability and the existing one-second warning: first warning 1.8167 s, first pulse 2.8333 s in all four lane scenarios. The eye-only damage, existing deferred activation and full 8/10-second final boost remain verified. No missiles were introduced.

Actual normal-speed NOVA gameplay `artifacts/v0.9.8.8/videos/wawel-v0988-final-visual.webm` completed at 137.25 s simulation time, 137.41 s recorded elapsed, with 100 HP, three lives, three claimed rewards, first-clear +5% damage and three Dragon kills. No immortality or health replenishment hooks were used. The recorded 8,151 animation-frame samples contain no page errors. The full UI companion recording includes sector 2, checkpoint-preserving replay and reload/continue. Checkpoint bytes are identical across replay. Actual telegraph/active/complete distances 190.52/195.36/199.76 m, recorded elapsed 86.76/88.96/90.96 s. The three scenic lasers, flame and explosions were inspected in decoded video frames. Regular threat peak at 60–145 m was five, with mean 2.03; after the event (216–240 m) peak three, mean 1.07. HP remained 100 in that run, using ordinary controls and legitimate equipment.

## Reproducible performance

Actual elapsed frame intervals in Chrome hardware WebGL / ANGLE Intel UHD 620 D3D11, MEDIUM, 390×844, DPR 1, 5-second warm-up. 60-second sustained nominal 12-drone scenario, existing benchmark harness. No physical phone available.

| Metric | V0987 post-record | V0988 final |
| --- | ---: | ---: |
| Frames / duration | 3601 / 60.0166 s | 3601 / 60.0164 s |
| FPS | 60.00 | 60.00 |
| p50/p95/p99 ms | 16.7/16.9/17.0 | 16.7/16.8/16.8 |
| Maximum ms | 17.9 | 17.2 |
| Mean active / visible | 11.98/11.05 | 11.98/11.15 |
| Mean draw calls | 104.00 | 105.55 |
| Mean triangles | 248191 | 251125 |
| Mean render submission ms | 4.00 | 4.63 |
| Geometry / texture resources | 127.38/35 | 128.18/35 |
| JS heap MB | 76.13 | 75.33 |
| Frames above 33/50/100 ms | 0/0/0 | 0/0/0 |

Raw data: `artifacts/v0.9.8.8/benchmark-final/BENCHMARK_012-MEDIUM.json`. The more detailed lamps and background add approximately 1.18% triangles and 1.49% draw calls in this run. No gameplay or resolution reduction was made to achieve the measured result.

## Evidence and verification

- `artifacts/v0.9.8.8/before/{390,430}/`, `after/{390,430}/`, and `comparisons/`: same route and lane positions, lamps, 98/112/125/138 m, Dragon approach, 240/248/251 m and first three guardian seconds. Both portrait sizes have no captured page errors.
- `artifacts/v0.9.8.8/videos/wawel-v0988-final-visual*.webm` and telemetry JSON: full real-time sector, independent UI recording, checkpoint comparison and decoded gameplay frames. The first complete capture before the final roof and foliage iteration is retained separately.
- `npm run quality` completed with strict and DOM-free TypeScript, zero ESLint warnings, Prettier, 188 modules/390 dependencies, unit/integration/regression/architecture suite, unchanged characterization `e0d28da2eefd37d0c6ad102e699683604f1caa0d8f3c02f6f09f1a9dd07adb48`, production build and diagnostic exclusion. The additional exported roof normal check also passed. Existing 14-sector health/identity transition and 15/30/60/120 FPS regressions passed. The build retains the existing chunk-size advisory.

Owner visual acceptance remains pending, especially detailed reconstruction of distant architecture, vegetation fidelity and the stylized river. Desktop GPU results do not establish phone performance. No new external artwork or license. See the final verification record for Playwright and CI.

Final browser suite: **49/49 passed in 6.6 minutes**, including all 14 transitions, both timed reward variants, all 16 menu orientations and checkpoint restoration. Source commit GitHub Actions run 52808866442 completed both `quality` and `e2e` successfully.

The original baseline was additionally served from a detached worktree on port 5174. Timed event comparison starts at 131 m and primes the encounter clock using the existing developer scenario. Both versions use the same staged input. Actual centre-lane 390/430 baseline samples contain up to six ordinary drones in the scene during the Dragon cue. All five final browser sequences (390 left, centre, right and reversal, 430 centre) contain zero ordinary drones across the sampled 184–202.5 m range and each records exactly three scenic kills. Weak stationary routes take legitimate damage before the event; the final 430 example enters with 65 HP, which stays constant during the visible fire. The first untimed diagnostic was discarded for fairness conclusions because its artificial clock spawned ordinary waves during the cue. Screenshots are in `event-lanes/{before,after}/`; fourteen additional paired sheets are in `comparisons/` (42 sheets total). Dynamic scene screenshots are aligned at the requested distance within a small frame/readback tolerance, while static scene positions use exact diagnostic route holds.

Actual `diagnostics/{normals,without-plinth}/` captures at 98/112/125/138/185 m and independent Blender workbench front/rear/side views of the exported geometry confirm the faceted wall and closed roof silhouette. Blender reported a desktop Vulkan driver compatibility warning during the diagnostic workbench capture, but saved all three views; gameplay benchmark used hardware D3D11. The water diagnostic at fixed 251.978 m records active time 114.885 → 116.769 s and identical paused time 117.702 s. In a 75×45 water-region crop, 3,338 of 3,375 pixels changed during combat and zero changed between paused captures. Raw screenshots and time samples: `diagnostics/water/`.
