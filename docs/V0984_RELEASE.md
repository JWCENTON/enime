# V0.9.8.4 Golden Hour release evidence

Baseline: 351cf898c9258d19644e11f003495d893991899b (develop). The master specification and six owner-provided package instructions were reviewed. The named owner recording from 30 December 11:21:27 was not present. Existing V0.9.8.3 evidence supplies the baseline.

## Implementation

- Independent replay session and validated entry history; campaign checkpoint is not written by replay. Legacy saves use the documented basic 100 HP, three-life sector entry. No repeat first-clear damage bonus. Active and completed map nodes use distinct actions.
- One-time first reward tutorial with paused simulation, Enter/button acknowledgement, input reset and persisted preference. Shared collision and arrival timer for scouts; 0.75 s descending warning. Reserved Dragon formation ignores ordinary player combat and contact, and its deaths are attributed to the environmental event. Guardian armor and actual eye loss produce different effect kinds. Shield HUD distinguishes a one-hit boost from point capacity.
- Selected owner-supplied Golden Hour 01–06 runtime files are production assets. Shared static instancing, spatially chunked near/far variants, warm lamp glow atlas, mixed sky, dual water normals, modular Wawel walls and skyline, selected trees, shrubs, planter flowers and terrain-conforming rosette. Camera, route and player controls retained. Actual start image generated offline with HUD suppressed; no artificial loading delay.
- No complete workshop scene is attached to the game. Existing castle and Dragon assets remain where the supplied modules do not improve the scene. The supplied stairs were omitted because the tested slope did not provide safe supported placement. Original source geography remains unchanged. The skyline modules are artistic placements.
- Actual 390x844 and 430x932 screenshots, including the final terrace, were reviewed. The first implementation of the court appeared suspended; the revised geometry samples surface height across its full area and masks underlying paving. The distant castle and river reflection are still simplified; the terrace edge and terrain joins remain visibly imperfect relative to the approved reference. Art acceptance remains with the owner.

## Verification

Local quality passed (strict TypeScript, DOM-free domain, ESLint zero warnings, Prettier, 177 modules/364 dependencies without violations, unit, integration, regression, architecture, build and production diagnostic exclusion). Wawel behavior change is characterized by digest e41c67ec178ee9c09a538de60a39e8f6705f1353064023a98402c671911fc84a. Isolated sectors 2–16 retain their prior digest. The first complete browser run passed 41 tests; the second run during source edits passed 40/41, with 4→5 losing its visible completion action after Vite navigation/HMR. A sequential retest is recorded separately.

## Evidence locations

`artifacts/v0.9.8.4/screenshots`, `screenshots-430`, `comparisons`, `videos`, `benchmark-*`, `pre-dragon`. Raw logs are local artifacts, not bundled assets. Hardware measurements are desktop Intel UHD 620, not verified phone performance.

## Sustained benchmark before recording

Intel UHD 620 ANGLE D3D11, MEDIUM, 390x844, DPR 1, 5 s warmup, 60.016 s per repetition. Three consecutive runs without restarting Vite; actual mean population 11.98, 11.45 visible. Raw elapsed rAF frame distributions are saved in benchmark-1, benchmark-2 and benchmark-3.

| Run | Frames | FPS | p50/p95/p99 ms | Maximum ms | >50 ms | Mean draws | Mean triangles | Heap MB |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 3582 | 59.68 | 16.7/16.8/16.8 | 165.3 | 2 | 102.34 | 283625 | 81.66 |
| 2 | 3583 | 59.70 | 16.7/16.8/16.8 | 116.6 | 4 | 102.30 | 283551 | 75.76 |
| 3 | 3590 | 59.82 | 16.7/16.8/16.8 | 162.9 | 2 | 102.25 | 283462 | 87.01 |

Mean geometries 127.1, textures 26. The baseline clean runs achieved 60 FPS with about 277k triangles and 87 draws; the added detail increases the workload, and occasional maximum frames exceed 100 ms. The raw long-frame measurements remain in evidence.

## Normal-speed gameplay and post-record benchmark

Actual video `artifacts/v0.9.8.4/videos/wawel-v0984-final-real-time.webm`, 141.749 s wall-clock capture. Legal keyboard steering, no invulnerability. All 228 m completed with 100 HP, three lives, four rewards and exactly three Dragon kills. No page errors. Sector 2, exit and resume screenshots are present. The recording uses 8328 raw rAF samples: p50/p95/p99 16.7/16.8/17.2 ms, max 200 ms, 14 over 50 ms. The critical window has 1099 samples, p95/p99 16.8/16.8 ms, max 150 ms, one over 50 ms at 154.33 m (simulation 8.5 ms, render submission 5.7 ms, no next-sector preparation). Dragon telegraph/active/complete at 80.837/81.920/83.937 s. All three are resolved at the start of the active flame volume; visual particle wave timing is not separately authoritative.

Immediately after recording, the unchanged sustained 12-drone scene degraded to 24.44 FPS, 1467 frames over 60.016 s, p50/p95/p99 33.4/83.4/100.1 ms, max 483.9 ms, 375 intervals >50 ms. Mean 11.98 drones, 11.29 visible, 100.60 draws, 281482 triangles, 127.5 geometries, 26 textures, JS heap 76.49 MB. This matches the earlier restart-sensitive pattern. The slow result remains part of acceptance evidence; no quality setting was reduced.

## Staged reward-to-Dragon matrix

The staged scenario begins at 131 m, uses legal movement and no invulnerability. The critical interval starts five seconds before the last capsule collection (or crossing 155 m for skip) and ends at the physical event completion. Cold activation outside the interval is retained in the raw files. Same hardware, but this run followed the degraded post-record benchmark and recovered during the matrix. All 12 trials produced precisely three environmental kills; left and right collected one reward, skip collected zero.

| Capture | Choice | Cache | Frames | p95 ms | p99 ms | max ms | >50 ms |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| Yes | Left | Cold | 1161 | 16.8 | 16.8 | 33.3 | 0 |
| Yes | Left | Warm | 1161 | 16.8 | 16.8 | 17.1 | 0 |
| Yes | Skip | Cold | 1120 | 16.8 | 16.8 | 17.3 | 0 |
| Yes | Skip | Warm | 1120 | 16.8 | 16.8 | 17.2 | 0 |
| Yes | Right | Cold | 1114 | 16.8 | 16.8 | 33.4 | 0 |
| Yes | Right | Warm | 1116 | 16.8 | 16.8 | 17.1 | 0 |
| No | Left | Cold | 616 | 50.1 | 83.2 | 116.6 | 47 |
| No | Left | Warm | 814 | 49.9 | 66.7 | 99.8 | 19 |
| No | Skip | Cold | 1076 | 16.8 | 33.5 | 133.3 | 6 |
| No | Skip | Warm | 1120 | 16.8 | 17.0 | 17.7 | 0 |
| No | Right | Cold | 798 | 33.5 | 50.1 | 83.4 | 10 |
| No | Right | Warm | 598 | 50.0 | 66.7 | 83.2 | 22 |

Five of twelve exceed 50 ms. Six actual recorded cases and all raw data in `artifacts/v0.9.8.4/pre-dragon/`, including `summary.json`. The improved recording timings cannot be attributed to recording itself because machine state changed over the sequential tests.

## Loading and replay resource follow-up

Production cold first portrait 640.7 ms, menu ready 649.7 ms, cumulative playable 5478.4 ms; 3,552,896 encoded menu bytes and 22,285,139 mission bytes (43 models). Warm: 347.2/354.9/2583.8 ms and 3,756,276/22,285,139 bytes. Baseline mission 20,987,399 bytes; the increase is 1,297,740 bytes. These values were measured with browser resource timing on localhost, not a mobile network.

Three replay returns initially exposed texture count growth 124/170/216 with constant 514 geometries. The character renderer now disposes the independently cloned skeleton bone textures when switching models, while retaining shared geometry/materials. Retest: 77/77/77 textures, 514/514/514 geometries, heap 127.38/126.99/128.61 MB; checkpoint identical on every replay, reload resumes sector 2. A separate actual browser video `videos/replay-three-returns.webm` and raw memory JSON capture the three returns (77 textures, 514 geometries throughout). The test now asserts stable GPU resource counts. The initial local replay test needed to navigate from the country map to Krakow on each return; corrected scenario passed, and both CI jobs succeeded on 55b28b7.

An isolated physical simulation found early first-capsule shots could open its shield at 9.50 m, before the previous label threshold. The tutorial now observes actual shield damage in every fixed step and pauses before subsequent shots can open the shield, with both choice names and effects shown in the modal. A real mouse-aligned browser regression verifies both shields remain closed and acknowledges the modal; all three session tests passed. This changes presentation/session timing only and does not change domain damage or route physics.

## Final-code follow-up (8d394e7)

The full local quality gate passed again, including 177 modules and 365 dependencies without violations and unchanged deterministic Wawel/non-Wawel digest. The final three session cases passed locally, including three byte-identical replay returns with resource counts 77 textures and 514 geometries, one-time modal freeze, and actual early aligned shots. All 14 browser boundaries had passed the sequential retest before this presentation-only follow-up.

A second normal-speed full sector video on the final code: `artifacts/v0.9.8.4/videos/wawel-v0984-release-real-time.webm`, 152.425 s, 100 HP, three lives, four rewards, three Dragon kills, no page errors. 9001 raw frame callbacks, p50/p95/p99 16.7/16.8/16.9 ms, max 250 ms, 14 over 50 ms. The critical interval improved to 1116 samples, p95/p99 16.8/16.8 ms, max 17.4 ms, zero over 50 ms. Telegraph, active and completion at 81.181/82.264/84.281 seconds. The earlier full capture and degraded post-record benchmark remain available for comparison. These recordings use normal-time keyboard input and free running physics, not staged invulnerability.

The final-code sustained run immediately after the final recording recovered to 60.00 FPS (3601 frames over 60.0163 s), p50/p95/p99 16.7/16.8/16.8 ms, max 17.3 ms, zero frames above 33/50/100 ms. Mean 11.98 drones, 11.45 visible, 102.29 draws, 283562 triangles, 127.1 geometries, 26 textures, 84.40 MB JS heap. Both the earlier 24.44 FPS degradation and this later clean result are retained; they do not prove the driver slowdown has been eliminated.

Strict route audit: Wawel length 227.97789684842738 m and zero internal issues; 14 inherited `SECTOR_GAP` findings across levels 2–15. The command `npm run validate:routes` reports these existing gaps. The runtime 14 boundary tests succeeded. Actual rendered final video frames and replay map/menu video frames were decoded and inspected; comparison sheets are available for both portrait formats. The visual benchmark remains unaccepted.

Three final-code 60-second runs, same medium profile, no Vite restart between them:

| Run | Frames | FPS | p50/p95/p99 ms | max ms | >50 ms | Draw calls | Triangles | Heap MB |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| Release 1 | 3601 | 60.00 | 16.7/16.8/17.0 | 17.8 | 0 | 101.90 | 282862 | 90.25 |
| Release 2 | 3601 | 60.00 | 16.7/16.8/17.0 | 17.4 | 0 | 101.54 | 282063 | 80.54 |
| Release 3 | 3601 | 60.00 | 16.7/16.8/17.0 | 17.4 | 0 | 101.43 | 281904 | 86.39 |

Mean enemies 11.98, visible 11.44–11.45, geometry 127.20–127.30, textures 26. Raw files `benchmark-release-{1,2,3}/BENCHMARK_012-MEDIUM.json`. Final production loading retest cold portrait 335.5 ms, menu ready 341.1 ms, playable 3482.4 ms, cumulative 22,285,308 encoded bytes; warm 289.9/381.0/2082.4 ms. Encoded menu 3,553,065 cold and 9,291,261 warm (background portrait/map preload can complete before the timestamp). Exact resources in `loading-release.json`. Five independent simulation seeds using the actual first-sector geography and legal sinusoidal steering observed 150 scout arrival completions, all immediately inside the shared combat altitude gate, zero late activation cases. This is a sampled result, not an exhaustive spatial proof.

CI on 8d394e7 exposed an interaction between the new early tutorial and the diagnostic single-capsule dual-pistol scenario; the movement tests also encountered the genuine first-time modal during their input checks. The follow-up 383a296 limits the tutorial to the authored first pair at 57 m with exactly two offers, and the isolated gait tests explicitly start with the separately tested tutorial acknowledged. No production combat, geometry, renderer or performance path changes were introduced by that follow-up. The final normal-speed recording and benchmarks therefore remain representative of the actual first-sector path. Earlier failing and successful CI runs remain in GitHub history.

Final delivery source 383a296: local `npm run quality` passed with 177 modules and 366 dependencies, zero ESLint warnings and no cycle/boundary violation. Complete Playwright suite passed 42/42 in 3.1 minutes, all 14 transitions included, no application source edits during that run. Replay resource counts stable (77 textures, 514 geometries) in the final suite. Raw quality and E2E logs: `artifacts/v0.9.8.4/quality-delivery.log` and `e2e-delivery.log`. The earlier failures and retests are retained. The final build still emits the pre-existing large JS chunk advisory, rather than a compilation error.

Separate normal-speed shield-choice video `videos/shield-choice.webm` includes the actual modal and live HUD. Early tutorial displayed at 5.43 m, with both choices still closed. Shield acquired at 55.51 m, HP 90.75; consumed by a visible laser at 56.03 m, HP still 90.75, HUD boost disappears. Actual screenshots `tutorial-early.png`, `shield-active.png`, `shield-consumed.png` were inspected. The pilot accent CSS was overriding the required blue shield text; corrected the shared boost color in the existing rule.

The final CSS follow-up 07a22dc was built and its actual full campaign path recorded again, now including the entire interface: `videos/wawel-v0984-real-campaign-replay-ui.webm`. At normal speed the first sector completed in 153.250 s, 100 HP, three lives, four rewards, three Dragon kills, gold medal and the one-time +5% damage. From the actual sector 2 checkpoint (10.5 damage, 1.5 shots/s) the player selected the completed sector, replayed it, returned and resumed the campaign; byte-for-byte identical save is recorded in `videos/wawel-v0984-real-campaign-replay-replay.json`. This supplements the three-return diagnostic memory test. Decoded menu, replay and completion frames and the real replay screenshot were inspected.

Source CI 383a296: both quality and e2e succeeded (run 52748444472). The CSS-only follow-up and documentation closure are verified separately on develop. All source and build artifacts remain local or versioned according to project policy. No V0.9.9 work was started.
