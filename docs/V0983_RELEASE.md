# V0.9.8.3 release evidence

Baseline: develop 21b55cb4f3a0ac2bbf51d9fe6c6433a85bd89da1. The authoritative local specification and original ENIME reference images 01–03 were reviewed. The owner recording named 30 December 10:01:32 was not present in the local reference inventory.

## Implementation

- Shared altitude predicate in config/iskra.ts, used by direct projectile collision, splash, laser eligibility and the rendering approach representation. Distant targets use an instanced small light point until the physical altitude threshold is crossed. No camera-driven hit eligibility or change to projectile trajectory.
- Wawel reward locations 57, 91, 123 and 155 m with a visible spacing exceeding 29 m, unchanged 40/50/60/60 HP, actual walking weapon socket and pre-entry geometric search. Sixteen starting-side combinations, eight firing phases each, with 0.8 s reaction: latest opening at 4.70, 10.87, 7.08 and 5.93 seconds respectively. All 128 physical trials collected the selected reward. Tests isolate enemy fire to measure geometric accessibility.
- Authored 38-degree lateral stride and maximum 110% walking cadence; no movement-speed change.
- Critical startup CSS hides all branding before portrait readiness. Opaque portrait cut, no alpha fade at thighs; resume uses one validated checkpoint predicate and sector label. Overlay lifetime follows session state.
- Shared offline 32×32 RGBA glow atlas with cyan shield, amber weapon and purple rate tint; existing transparent bubble and crack assets retained. No added dynamic lights.
- Dragon uses the supplied open-mouth frame during the 1.1 s warm-up and the existing 2 s physical event. The flame particle stream is narrower at the source and widens towards the target. Road and riverside rail use a common pavement route and edge width; selected trees now contribute baked soft shadow geometry.
- Frame clock exposes raw rAF time and actual number of simulation steps. Sector preparation measures asset, construction, shader and upload spans using performance marks. Wawel sector 2 preparation is now deferred to the completion screen to avoid blocking gameplay; this can delay the next-sector button.

## Actual normal-speed recordings

First candidate: artifacts/v0.9.8.3/videos/wawel-v0983-real-time.webm (127.543 s); player lost one life at finale, 4 rewards collected, 2 Dragon kills. It had 899.9 and 966.7 ms stalls around 198–199 m while next-sector preparation was pending. Reward-to-fire window max 150 ms, p95 83.3 and p99 116.4 ms. This coincides with next-world preparation but does not independently prove the source of the owner's different earlier recording.

Corrected candidate: artifacts/v0.9.8.3/videos/wawel-v0983-corrected-real-time.webm (137.088 s). Legal keyboard steering, no invulnerability. Completion at 228 m, 100 HP, 3 lives, 4 claimed rewards, 2 physical Dragon kills, gold medal, 32 eliminations. First sector 2 transition, exit to menu and reload/resume screenshots collected. All 8,099 raw frame callbacks, p95 16.8, p99 16.9 ms, max 200 ms. Reward-to-fire window 1,158 samples, p95/p99 16.8 ms, max 33.3 ms, no sample over 50 ms. The two recordings used different legal reward/evasion strategies and machine states, so they do not prove a controlled causal comparison. The deferred preparation begins at completion, and marks captured during the final recording include asset loading (542.6 ms) and geometry generation (540.9 ms). Long-task observer maximum 362 ms over the page interval, including preparation.

## Visual review

Actual 390×844 screenshots in artifacts/v0.9.8.3/screenshots. Menu reference comparison shows a crisp cut at the thighs and no floating reward labels after leaving sector 2. Castle and water composition remain simplified relative to reference 02; the new balustrade follows the promenade, but surface and tower detail remain below that art benchmark. Final acceptance is the owner's decision.

## Compatibility

The Wawel behavior characterization digest changes intentionally from 35841a8f6a0dce8c4f8b02187f30857b992194e7c49b0644f6c2e695ffd03a83 to d041477db6621f2ae005ea2eda8d8a768891814cc88d9a1450957cfda822d6b7 due to authored reward positions and railing geometry. Isolated sectors 2–16 retained baseline digest 78049847b942bbcb3128899b9d106e95f6ed15f6e65410eebe79cc0035574703.

## Pre-Dragon controlled staged matrix

The diagnostic-only scenario begins at 131 m, primes the normal encounter schedule, leaves the authored final reward pair and does not grant invulnerability. It intentionally lacks the full earlier combat history. A fresh browser page is used for cold and the same page for warm; steering uses normal keyboard events. The skip anchor is crossing the pair at 155 m. The window starts five seconds before collection/crossing and ends at fire completion. Cold startup intervals (1.2–3.1 s) precede this window and are retained in the raw logs.

| Capture | Choice | Cache | Frames | p95 ms | p99 ms | max ms | Claimed | Dragon kills |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| No | Left | Cold | 1158 | 16.8 | 16.8 | 49.9 | 1 | 3 |
| No | Left | Warm | 1160 | 16.8 | 16.9 | 38.6 | 1 | 3 |
| No | Right | Cold | 1089 | 16.8 | 16.8 | 83.4 | 1 | 1 |
| No | Right | Warm | 1093 | 16.8 | 16.8 | 50.0 | 1 | 1 |
| No | Skip | Cold | 1117 | 16.8 | 16.9 | 49.7 | 0 | 3 |
| No | Skip | Warm | 1118 | 16.8 | 16.8 | 41.0 | 0 | 3 |
| Yes | Left | Cold | 1157 | 16.8 | 16.8 | 66.6 | 1 | 3 |
| Yes | Left | Warm | 1157 | 16.8 | 16.8 | 50.0 | 1 | 3 |
| Yes | Right | Cold | 1083 | 16.8 | 16.9 | 66.7 | 1 | 1 |
| Yes | Right | Warm | 1091 | 16.8 | 16.8 | 76.7 | 1 | 1 |
| Yes | Skip | Cold | 1117 | 16.8 | 16.8 | 83.2 | 0 | 3 |
| Yes | Skip | Warm | 1116 | 16.8 | 16.8 | 66.7 | 0 | 3 |

Raw rAF callbacks, actual fixed-step counts, phase, resource entries, long tasks and six video files in artifacts/v0.9.8.3/pre-dragon/. The maximum target is missed on six staged runs, despite excellent p95/p99. The largest unrecorded in-window stall (83.4 ms at 166.60 m) had five simulation steps, 14.6 ms simulation and 5.2 ms render submission. The 66.6 ms recording stall at 144.46 m had four steps, 2.3 ms simulation and 4.8 ms render submission. Neither correlates with the deferred next-sector preparation; browser scheduling, GPU work and encoder overhead were not separately isolated. No fixed/clamped simulation timestep is used as the frame-time sample.

## Sustained benchmark

Identical MEDIUM, Intel UHD 620 ANGLE D3D11, 390×844, DPR 1, 5 s warmup, approximately 60 s per repetition. All raw results retained.

| Run | FPS | p50/p95/p99 ms | Max ms | Mean enemies | Mean visible | Mean draws | Mean triangles | Heap MB |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 29.75 | 33.3/66.7/83.4 | 133.3 | 11.98 | 11.58 | 89.56 | 282019 | 72.65 |
| 2 | 31.11 | 33.3/50.1/66.8 | 299.9 | 11.98 | 11.45 | 86.00 | 275709 | 82.14 |
| 3 | 41.47 | 16.7/49.9/50.1 | 133.3 | 11.98 | 11.42 | 86.41 | 274941 | 78.86 |
| Restart | 59.92 | 16.7/16.8/16.8 | 49.9 | 11.98 | 11.54 | 87.08 | 277123 | 102.80 |

Baseline V0.9.8.2 clean runs 58.47/58.47/58.03 FPS; degraded run 23.08 FPS. The restart-sensitive performance variability persists. After server restart the unchanged scene achieved 3596 frames over 60.0163 s, no frame above 50 ms, 21 textures and mean 105.27 geometries. This is hardware desktop emulation, not physical phone validation. Data: artifacts/v0.9.8.3/benchmark-{1,2,3,restart}/.

## Final visual iteration and local verification

The shared near-road terrain sampler is now applied to rendered NMT vertices, rather than drawing an inconsistent raw terrain grid underneath the authored walking profile. The continuation height blends between 244 and 258 m, paving uses a small polygon depth bias, mapped tower foundations extend to the lower sampled terrain, and tree shadow meshes are raised 3 cm so the paving no longer covers them. Water normals and fine wave highlights are strengthened. Reward silhouettes are enlarged around the capsule center and preserve metallic/emissive shading. Both 390×844 and 430×932 were captured and reviewed. At the far continuation beyond the playable endpoint, a thin discontinuity remains visible on some views; further detailed environment reconstruction is an art acceptance gap.

Local quality gate: strict compilation, independent domain compilation, ESLint zero warnings, Prettier, 162 modules with zero boundary/cycle violations, all unit/integration/regression/architecture tests, production build and production diagnostic exclusion passed. Local browser suite: 37/37, plus two separate 430×932 pilot touch/keyboard tests, both passed (39 tests total). All 14 sector transitions passed. The first new menu regression failed because a diagnostic scenario changed the live level without changing its entry checkpoint; the test now performs a real completion/transition and passed. No save behavior was weakened.

Production cold menu 3,541,893 encoded bytes, first portrait 487 ms, ready 493.3 ms; cumulative mission 20,987,399 bytes, playable 4,881 ms. Warm: menu 3,745,273 encoded bytes (background preloading may finish earlier), ready 302.7 ms, playable 2,315.8 ms. Baseline cold menu 3.528 MB/1,497 ms, mission 20.985 MB/8,449.6 ms. These are browser resource timings on the same host, not network/phone guarantees. See artifacts/v0.9.8.3/loading-final.json. Actual next-sector transition after explicit click: first sector 2 frame at 1,487.6 ms, maximum frame 566.6 ms on the completion screen, p95/p99 16.8/17.0 ms across 638 intervals. This shifts preparation latency outside the first sector's live fight; it does not meet the old 100 ms transition-frame target.

The released visual candidate (3b9eab2) was recorded again at normal speed after the material and terrain changes. File: artifacts/v0.9.8.3/videos/wawel-v0983-final-real-time.webm, 153.305 s. Completion at 227.978 m, 100 HP, 3 lives, four collected rewards, two physical Dragon kills. No page errors. 8,005 raw frame samples, p50 16.7, p95 33.3, p99 63.6, max 168.4 ms, 129 intervals above 50 ms over the complete recording. Reward-to-fire window 1,160 samples, p50 16.7, p95 16.8, p99 16.9, max 17.3 ms and zero intervals above 50 ms. Dragon telegraph/active/complete at recording seconds 80.744/81.827/83.844. The staged matrix above preceded this final material iteration; this final full recording confirms the critical window on the released presentation. The capture as a whole still exhibits variable frame times outside the critical window.

The final-code sustained run immediately after recording reached 33.69 FPS (p50/p95/p99 33.3/50.0/83.3 ms, max 516.6 ms, 2022 frames). After restart the same final code reached 60.00 FPS (3601 frames, 60.0164 s, p50/p95/p99 16.7/16.8/16.8 ms, max 17.3 ms). Both retained in benchmark-final/ and benchmark-final-restart-1/. No graphics quality change was made.

Source CI: https://github.com/JWCENTON/enime/actions/runs/52725462193 completed successfully, both quality and e2e succeeded on source commit 3b9eab292a33e0f2096918a92558f1e202f738fa.

The second final-code clean repetition reached 60.00 FPS (3601 frames over 60.0162 s, max 17.4 ms, p50/p95/p99 16.7/16.8/16.8 ms, zero frames above 33 ms). Final three-code repetitions therefore are 33.69, 60.00 and 60.00 FPS, with the two latter following a server restart. Per-frame raw logs, actual entity counts, draw calls, triangles, heap and texture/geometry counts are in benchmark-final/ and benchmark-final-restart-{1,2}/. This is measured, not a guarantee of sustained mobile performance.

Video inspection: 194 decoded full-resolution samples at 0.1 s intervals from 64.511 to 83.844 seconds, zero identical consecutive sample hashes. This rules out a sustained unchanged 0.1 s sample sequence in this particular recording; it does not measure all encoded unique frames or reproduce the unavailable owner file. Decoded opening, warm-up, fire, extinction and guardian frames were inspected. Raw hashes: videos/wawel-v0983-final-real-time-decoded-samples.json. The two startup browser tests were rerun with additional held-portrait assertions for hidden brand and emblem; both passed.

Geographic audit: npm run validate:routes returns exit 1 due to the fourteen existing SECTOR_GAP findings. Wawel length 227.97789684842738 m and zero issues; no other issue appeared in the remaining routes. All 14 actual browser transitions passed. Audit: artifacts/v0.9.8.3/route-audit.json. Source geodata remains unchanged.
