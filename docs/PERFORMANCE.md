# V0.9.4 performance and coverage

## Browser measurement

Chrome headless, desktop Windows, 390x844 CSS pixels and drawing buffer, DPR 1. The actual WebGL backend was identified with WEBGL_debug_renderer_info. The profiler measures browser requestAnimationFrame timestamp differences, independently of SimulationClock and its capped simulation delta. These are elapsed frame intervals including scheduling and presentation cadence, not isolated GPU execution times. The profiler waits until simulation time reaches 5 s, then waits another 5 wall-clock seconds before a 20-second observation. Startup is navigation to enabled Start button. The raw per-frame intervals and simultaneous entity samples are in artifacts/v0.9.4/performance-results.json. Reproduce with npm run test:performance while the development server is running.

| Metric | Intel UHD 620 / ANGLE D3D11 | SwiftShader / ANGLE Vulkan |
|---|---:|---:|
| Measured duration | 20,016.5 ms | 20,316.6 ms |
| Frames sampled | 1,201 | 76 |
| Minimum / mean (ms) | 15.3 / 16.67 | 183.3 / 267.32 |
| p50 / p95 / p99 (ms) | 16.7 / 16.8 / 16.8 | 249.9 / 350.0 / 350.1 |
| Maximum (ms) | 18.0 | 350.1 |
| Drones (min–max) | 0–7 | 1–6 |
| Projectiles (min–max) | 0–4 | 0–4 |
| Draw calls (min–max) | 74–175 | 74–174 |
| Triangles (min–max) | 210,828–250,796 | 210,828–250,200 |
| JS heap at end (bytes) | 85,903,975 | 82,196,248 |
| Startup (ms) | 4,622 | 4,014 |

One human pilot is active. The samples are warm, ordinary gameplay, not a stress test of 420 drones. Earlier opening capture measured 27 active enemies and 89 draw calls on hardware; the later warm interval includes depleted waves. Historical owner hardware baseline p50/p95/p99 was 16.7/50.1/266.7 ms, but its raw sample count and exact observation window are unavailable, so the comparison is directional. The revised 20-second sample meets desktop frame-time targets; SwiftShader misses them. The baseline profiler heap values were approximately 86.4 MB hardware and 82.6 MB software. Heap readings are not GPU memory. Full device, cold-cache, GC and GPU timestamp profiling remain open. No mobile FPS guarantee follows from these results.

The raw frame intervals and per-frame entity statistics are also committed in [performance-results.json](evidence/v0.9.4/performance-results.json). The reproducible coverage snapshot is [coverage-summary.json](evidence/v0.9.4/coverage-summary.json).

## Coverage

Node V8 coverage from all nine test suites, including rendering files that are not exercised by Node. The categories overlap deliberately where responsibility shares a module. Lines / branches:

| Scope | Lines | Branches |
|---|---:|---:|
| Physics (physics, projectiles, steering) | 99.14% | 87.93% |
| Active combat (Ascension, projectile system and swept hit) | 97.07% | 88.03% |
| AI (AI, steering, drone grid) | 100.00% | 94.44% |
| Progression | 82.53% | 72.34% |
| Rewards (shared progression rules) | 82.53% | 72.34% |
| Persistence | 97.59% | 85.71% |
| Campaign (directors, route metrics, configuration) | 89.20% | 89.66% |
| Rendering (controllers, bootstrap, geometry and visual assembly) | 1.06% | 32.26% |
| Overall | 47.41% (2,856/6,024) | 78.46% (714/910) |

Rewards are measured by their shared rules module; collection integration is also exercised in Ascension. Rendering execution is verified separately using Playwright and actual captures, and is not included in Node coverage. The per-module JSON summary is coverage/coverage-summary.json. Overall function coverage is 82.44%. The long-term coverage objectives remain unmet for the entire project; critical branch coverage is below 90%. No failing rule or test has been suppressed.

# V0.9.4.1 sustained population review

The V0.9.4 0–7 active enemy sample cannot be compared directly with the historical V0.9.3 population of approximately 140. This release adds deterministic sustained population benchmarks. Run npm run benchmark on the running development server. Default: 60 s per load, 5 s warmup, Intel UHD 620 (ANGLE D3D11), 390x844, DPR 1, MEDIUM, seed 12345, normal simulation time. The benchmark maintains population through the normal spawn and resolution path, disables normal authored waves, and uses test invulnerability to prevent early termination; no AI or collision calculation is skipped. All profiles currently share the same effective pixel ratio at DPR 1. Environment options: ENIME_BENCHMARK_SECONDS, ENIME_BENCHMARK_COUNTS, ENIME_BENCHMARK_PROFILES, ENIME_BENCHMARK_DPR, ENIME_BENCHMARK_VARIANT and ENIME_BENCHMARK_OUTPUT. Supported variants: scout, heavy, projectiles, explosions, mixed, dense, boss, transition. Raw frame intervals and entity/CPU/render resource samples are saved in artifacts/v0.9.4.1/benchmark*.

## Sustained pre-optimization series

This series was captured during hardening before the road-surface index, grid-key optimization and final responsibility extraction. Each row represents an independent approximately 60-second run with 5-second warmup. Rendering CPU time includes scene update, submission and HUD; it is not GPU hardware timing. The 1% low is calculated as the inverse mean of the slowest 1% of measured frame intervals.

| Target drones | Mean active | Mean visible | Frames | p50 ms | p95 ms | p99 ms | Max ms | Mean FPS | 1% low FPS |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 0.00 | 0.00 | 3600 | 16.7 | 16.8 | 16.8 | 33.3 | 59.98 | 56.68 |
| 10 | 9.97 | 9.97 | 3355 | 16.7 | 33.3 | 33.4 | 50.0 | 55.90 | 28.68 |
| 25 | 24.95 | 24.91 | 3074 | 16.7 | 33.4 | 33.4 | 50.0 | 51.22 | 29.43 |
| 50 | 49.93 | 47.51 | 2518 | 16.7 | 33.4 | 33.5 | 50.1 | 41.94 | 26.33 |
| 100 | 99.88 | 89.26 | 1822 | 33.3 | 49.9 | 50.1 | 50.8 | 30.35 | 19.94 |
| 150 | 149.82 | 130.96 | 937 | 66.6 | 83.4 | 83.4 | 83.5 | 15.61 | 11.98 |
| 200 | 199.81 | 173.64 | 375 | 166.6 | 183.4 | 199.9 | 216.7 | 6.24 | 4.80 |
| 300 | 299.66 | 258.80 | 229 | 266.6 | 300.0 | 316.6 | 350.0 | 3.81 | 3.00 |

Machine-readable summary, including simulation/render CPU time, draw calls, triangles, heap, long-frame counts, geometries and textures: [benchmark-before.json](evidence/v0.9.4.1/benchmark-before.json). The raw files are local artifacts, excluded from Git. The 150-drone sample is much closer to the historical ~140 population, but has a different environment, model mix and simulation revision, so no direct V0.9.3 speedup factor is asserted. At 200 and 300 the CPU simulation dominates; the frame clock caps catch-up at 150 ms to avoid a spiral, so simulation progresses slower than wall time on those loads. The raw frame timestamps still reflect actual elapsed time.

## Final 60-second comparison

The optimized final replay uses the corrected 604.212 m route, the same desktop GPU, resolution, DPR, profile, seed and 5-second warmup. The pre-optimization source used the first outdoor candidate route and included a different surrounding mesh budget. The comparison therefore measures total release-path improvement rather than isolating one optimization. Final visible counts use screen-space center visibility and exclude offscreen scout draw overscan; the earlier before/after short series counts draw candidates. Occlusion by every environmental mesh is not measured.

| Drones | Before FPS | Final FPS | Actual mean active | Screen-visible mean | Frames | p50 ms | p95 ms | p99 ms | max ms | 1% low FPS |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 59.98 | 59.72 | 0.00 | 0.00 | 3584 | 16.70 | 16.80 | 16.90 | 50.10 | 39.35 |
| 10 | 55.90 | 59.77 | 9.97 | 9.97 | 3587 | 16.70 | 16.80 | 16.90 | 33.50 | 42.54 |
| 25 | 51.22 | 59.80 | 24.95 | 24.90 | 3589 | 16.70 | 16.80 | 16.80 | 66.70 | 43.72 |
| 50 | 41.94 | 58.55 | 49.93 | 47.15 | 3514 | 16.70 | 16.80 | 33.30 | 50.10 | 29.16 |
| 100 | 30.35 | 52.34 | 99.88 | 87.60 | 3141 | 16.70 | 33.40 | 33.40 | 50.10 | 26.85 |
| 150 | 15.61 | 39.01 | 149.81 | 127.44 | 2341 | 33.20 | 33.40 | 50.00 | 66.70 | 19.18 |
| 200 | 6.24 | 39.66 | 199.76 | 167.49 | 2380 | 16.80 | 33.40 | 50.00 | 66.80 | 17.34 |
| 300 | 3.81 | 24.72 | 299.65 | 244.76 | 1484 | 33.40 | 66.70 | 133.30 | 166.70 | 6.77 |

| Drones | Mean CPU simulation ms | Mean rendering/submission ms | Mean draw calls | Mean triangles | Heap MB | Long >33 / >50 / >100 ms |
|---:|---:|---:|---:|---:|---:|---:|
| 0 | 0.25 | 6.70 | 86.22 | 239732 | 93.35 | 12 / 1 / 0 |
| 10 | 0.67 | 7.19 | 97.66 | 249020 | 82.39 | 14 / 0 / 0 |
| 25 | 1.04 | 6.48 | 100.15 | 262796 | 86.82 | 8 / 1 / 0 |
| 50 | 1.59 | 6.08 | 101.71 | 291117 | 89.25 | 85 / 1 / 0 |
| 100 | 4.90 | 9.44 | 103.90 | 347614 | 94.02 | 447 / 3 / 0 |
| 150 | 11.30 | 11.62 | 104.66 | 405198 | 92.26 | 1213 / 15 / 0 |
| 200 | 12.56 | 9.88 | 104.15 | 463828 | 86.21 | 1140 / 21 / 0 |
| 300 | 28.45 | 10.21 | 104.04 | 580375 | 102.59 | 1356 / 213 / 26 |

Final per-frame raw data: artifacts/v0.9.4.1/benchmark-final. Committed machine-readable summary including resource counts: [benchmark-final.json](evidence/v0.9.4.1/benchmark-final.json). Short optimized comparison: [benchmark-after.json](evidence/v0.9.4.1/benchmark-after.json).

## Graphics profile checks at DPR 2

These are 10-second exploratory samples after a five-second warmup; no claim of sustained 60-second validation for these specific profiles.

| Profile | Population | Drawing buffer | Mean FPS | p95 ms | p99 ms | 1% low FPS |
|---|---:|---|---:|---:|---:|---:|
| HIGH | 50 | 585×1266 | 38.44 | 33.40 | 33.60 | 23.89 |
| LOW | 50 | 390×844 | 55.21 | 33.30 | 33.40 | 29.91 |
| MEDIUM | 50 | 487×1055 | 39.07 | 33.40 | 33.50 | 23.95 |
| ULTRA | 50 | 780×1688 | 37.84 | 33.40 | 50.10 | 16.01 |
| HIGH | 150 | 585×1266 | 33.94 | 33.40 | 50.00 | 19.97 |
| LOW | 150 | 390×844 | 45.22 | 33.40 | 33.50 | 23.03 |
| MEDIUM | 150 | 487×1055 | 30.15 | 50.00 | 50.10 | 19.96 |
| ULTRA | 150 | 780×1688 | 19.57 | 66.70 | 83.20 | 12.02 |

## Additional scenarios

All were measured for about 10 seconds after warmup. Boss and transition use an explicitly primed encounter cursor before the measurement to avoid artificially replaying all historical waves at once.

| Scenario | Mean active | Mean visible or draw candidates | Mean FPS | p95 ms | p99 ms | max ms | Max projectiles | Max explosion effects |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| heavy | 24.95 | 20.26 | 53.12 | 33.40 | 33.40 | 50.00 | 2 | 3 |
| projectiles | 49.87 | 49.87 | 59.80 | 16.80 | 16.80 | 33.40 | 36 | 12 |
| explosions | 49.88 | 41.28 | 42.53 | 33.40 | 33.50 | 50.10 | 1 | 9 |
| mixed | 49.93 | 46.75 | 52.61 | 33.40 | 50.00 | 116.50 | 1 | 6 |
| dense | 49.95 | 48.24 | 60.00 | 16.80 | 16.80 | 17.20 | 1 | 6 |
| boss | 2.86 | 2.86 | 60.00 | 16.80 | 16.80 | 17.30 | 1 | 1 |
| transition | 20.80 | 20.80 | 51.81 | 16.80 | 50.00 | 750.00 | 2 | 8 |

Raw profile and additional-scenario measurements remain in their corresponding artifact directories. See [benchmark-profiles.json](evidence/v0.9.4.1/benchmark-profiles.json) and [benchmark-extras.json](evidence/v0.9.4.1/benchmark-extras.json).

At DPR 1 all four profiles have the same actual drawing buffer, 390x844. In the 60-second series, 25 drones was the largest tested load with 1% low at least 30 FPS and p95/p99 approximately 16.8 ms. At 50 the average was 58.55 FPS but 1% low 29.16 FPS. The 150 and 200 samples exceeded 30 average FPS while their 1% lows remained below 20; 300 failed even the average 30 FPS target. This identifies the tested stability budget without claiming a continuous population limit or phone performance. At DPR 2, the largest tested count reaching 30 average FPS in the short samples was 150 for LOW, MEDIUM and HIGH, and 50 for ULTRA. None of those highest short samples sustained a 30 FPS 1% low. Hardware GPU, resolution, absolute population and frame intervals are documented in the tables. The direct transition still causes a frame spike of 750 ms; The spike is measured in elapsed frame time and scene-update/render submission, while isolated shader compilation and GPU allocation costs remain unmeasured.

Every final load ran for at least 60 seconds after warmup. The committed summary contains the individual elapsed frame-time samples for both full 60-second series, allowing independent percentile recomputation. Subsequent benchmark runs default to a timestamped output folder to protect evidence. The reported screen-visible count uses projection bounds and minimum projected silhouette size, not occlusion-culling of every environmental mesh. Actual geometry/texture counts are renderer resource counts; VRAM and GPU execution times are not directly measured. No mobile performance is claimed.

## V0.9.5 sustained mixed population (pre-dedicated hull integration)

Intel UHD 620, ANGLE D3D11, 390×844, DPR 1, MEDIUM, 5-second warmup and 60 seconds of elapsed requestAnimationFrame intervals per population. Normal fixed-step path; development benchmark maintains population and prevents player death. The specialized population includes different archetypes and occasional physical payload releases. The final dedicated Blender hulls were added after this series.

| Target | Mean active | Mean visible | Frames | p50 | p95 | p99 | Max ms | FPS | 1% low |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|25|25.31|20.70|3601|16.7|16.8|16.8|17.3|60.00|58.64|
|50|50.07|42.67|3601|16.7|16.8|16.8|19.1|60.00|58.46|
|100|100.27|76.60|3601|16.7|16.8|16.8|22.3|60.00|58.43|
|150|149.91|124.02|3596|16.7|16.8|16.8|33.4|59.92|51.76|
|200|199.91|160.77|3379|16.7|33.3|33.4|50.0|56.30|29.50|

Raw per-frame evidence under `artifacts/v0.9.5/performance/mixed`. The 50-drone mixed V0.9.4.1 short sample averaged 52.61 FPS, versus 60 FPS in the 60-second V0.9.5 sample; model composition, visible counts and targeting workload differ. Do not interpret that difference as an isolated optimization benchmark. Ordinary forward-only targeting avoids target-list construction. No phone performance or GPU execution time is inferred.

Transition benchmark: 15.0166 s, 890 frames, max 133.2 ms, p50 16.7 ms, p95 16.8 ms, p99 17 ms, 59.27 average FPS. Previous max 750 ms. The <100 ms target is still unmet for this path. Staged CPU attachment was 0–0.3 ms across all boundaries. Destruction is now batched; final retest pending. Raw data under `artifacts/v0.9.5/performance/transition`.

## Final dedicated GLB renderer mixed benchmark

Same device, resolution, quality, seed, 5-second warmup and 60-second measured duration as the preceding mixed series. Seven new Blender hulls and sampled Hover clips active, with distant geometry fallback. Actual elapsed requestAnimationFrame intervals; no fixed-timestep substitution.

| Target | Mean active | Mean visible | Frames | p50 ms | p95 ms | p99 ms | Max ms | FPS | 1% low |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|25|25.19|20.65|3601|16.7|16.8|16.8|19.5|60.00|58.76|
|50|50.03|43.20|3601|16.7|16.8|16.9|19.7|60.00|57.87|
|100|99.97|77.05|3590|16.7|16.8|17.0|33.4|59.82|45.10|
|150|149.85|124.55|3590|16.7|16.8|16.8|33.4|59.82|45.48|
|200|199.81|161.45|3287|16.7|33.3|33.4|50.0|54.77|28.63|

Raw evidence: `artifacts/v0.9.5/performance/final-mixed/`. At 200 drones, mean simulation CPU time 7.69 ms, render/update submission 9.16 ms, mean 164.56 draw calls, 551879 triangles, 107.71 MB JS heap, 294.51 geometry and 143.80 texture resources. The 1% low falls below 30 FPS; 150 drones is the largest tested load with 1% low above 30 FPS. No phone benchmark is claimed.

Final transition: 15.0166 s, 891 frames, 166.7 ms max, p95/p99 16.8/16.8 ms. A subsequent smaller resource-disposal budget (4 resources or 1.5 ms per task) produced 150.1 ms max and another 133.4 ms frame later. Raw geometry counts drop across the first large frame, implicating resource destruction/driver work, but the precise GPU/GC split is not measured. The 750 ms historical maximum improved, yet the <100 ms requirement remains unmet. Data directories: `final-transition/` and `transition-disposal-budget/`.

## V0.9.6 measured performance before final LOD/rig integration

Hardware Intel UHD 620 via ANGLE D3D11, 390×844, DPR 1, MEDIUM, 60 s samples (after warmup). Background obsolete balance workers were stopped before these samples. Raw elapsed requestAnimationFrame intervals are in `artifacts/v0.9.6/performance/final-mixed/`.

| Target drones | Actual mean | FPS | p50 ms | p95 ms | p99 ms | Max ms |
|---:|---:|---:|---:|---:|---:|---:|
|25|25.19|45.77|16.7|33.4|33.6|116.6|
|50|50.00|56.48|16.7|33.3|33.4|66.6|
|100|99.96|32.57|33.3|49.9|50.1|150.1|
|150|149.83|40.47|16.7|49.9|83.4|166.7|
|200|199.83|37.81|16.7|50.0|83.2|166.7|

These are desktop hardware results, not mobile performance. The large population target regressed relative to V0.9.5. The 200-drone mean simulation time was 14.16 ms, mean rendering submission time 11.01 ms, mean draw calls 161.34 and mean triangles 543,301. A later exact neighbor-cell cache, silhouette-preserving LODs and frustum culling of ordinary heavy/missile instances are implemented; their final performance must be measured independently. The earlier concurrent-simulation benchmark was interrupted by HMR and is explicitly not comparable.

## Final rendering assets and concurrent-load measurements

The later LOD/foot-placement version was measured with the final campaign balance workers running concurrently on the same host. These are real raw elapsed rendering-frame samples, but CPU contention prevents a controlled before/after comparison. MEDIUM, Intel UHD 620/ANGLE D3D11, 390×844, DPR 1, 5 s warmup, approximately 60 s per case.

| Target drones | Actual mean | FPS | p50 ms | p95 ms | p99 ms | Max ms |
|---:|---:|---:|---:|---:|---:|---:|
|25|25.19|57.20|16.7|16.9|33.4|50.0|
|50|50.00|59.17|16.7|16.8|33.3|50.0|
|100|99.94|42.86|16.7|33.4|33.5|66.7|
|150|149.85|41.06|16.7|33.4|33.5|66.7|
|200|199.84|26.99|33.4|50.1|66.7|116.7|

Raw files: `artifacts/v0.9.6/performance/release-mixed-concurrent/`. At 200 drones: 1,620 frames, 60.0161 s, 161.66 mean visible enemies, mean draw calls 202.40, triangles 499,702, JS heap 134.89 MB. The 200-drone fallback target is not met under concurrent load. LOD preserves recognizable silhouettes with reduced triangles, while the number of GPU resources increases because more original model variants are loaded. The final per-cell neighbor cache avoids duplicate grid queries.

Transition tests under concurrent load: first 233.4 ms max, one-resource idle disposal 216.7 ms, bounded previous-sector retention 233.3 ms, then shared reward geometry and realistic offscreen prewarming 200.0 ms max. Latest p50/p95/p99 16.7/16.8/16.9 ms, 886 frames over 15.0165 s. All 14 staged boundary switches have passed Playwright. The <100 ms worst-frame target remains open; actual renderer/GPU/OS scheduling must be distinguished from the <1 ms scene swap CPU operation. Raw evidence in `release-transition-concurrent/`, `transition-idle-disposal/`, `transition-retained-sector/`, `transition-shared-rewards/`.

## Owner XZ correction benchmarks

The following actual 60-second sustained scenarios were measured at 390×844, DPR 1, MEDIUM, hardware Intel UHD 620 via ANGLE D3D11, after 5 seconds warm-up. Concurrent campaign workers were running; the data is not a controlled isolated hardware comparison.

| Target | Mean active | Frames | FPS | p50 ms | p95 ms | p99 ms | max ms |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 25 | 25.21 | 3418 | 56.95 | 16.7 | 33.2 | 33.4 | 50.0 |
| 50 | 49.98 | 3571 | 59.50 | 16.7 | 16.8 | 17.1 | 33.5 |
| 100 | 99.94 | 2712 | 45.19 | 16.7 | 33.4 | 33.4 | 66.6 |
| 150 | 149.85 | 2491 | 41.51 | 16.7 | 33.4 | 50.0 | 100.0 |
| 200 | 199.79 | 1554 | 25.89 | 33.4 | 50.1 | 116.8 | 200.0 |

At 200 enemies there were 162.03 mean visible, 194.58 draw calls, 498,965 triangles, mean simulation 22.42 ms and rendering submission 14.75 ms; heap 111.1 MB. Simulation and rendering times are CPU elapsed measurements; raw rAF intervals are independent of fixed simulation dt. Raw evidence: `artifacts/v0.9.6/performance/owner-mixed-concurrent/`. Transition scenario `owner-transition-concurrent/` had 885 frames over 15.0165 s, p50/p95/p99 16.7/16.8/16.9 ms, max 200 ms. The high-load target and worst-frame transition target remain unmet. Physical mobile measurements are unavailable.

## Isolated owner revision and instance upload optimization

All six hundred campaign workers finished before the two isolated benchmark matrices. Identical 60-second durations, 5-second warm-up, MEDIUM, 390×844, DPR 1, same hardware GPU and seeded mixed scenario. The optimization computes each instance transform once for all material batches, skips empty buffers, and updates only the active range of dynamic instance matrices. It changes no simulation rules or geometry.

| Target | V0.9.5 FPS | Owner XZ FPS before | Final FPS | Frames | p50 ms | p95 ms | p99 ms | max ms |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 25 | 60.00 | 58.37 | 59.98 | 3600 | 16.7 | 16.8 | 16.8 | 33.4 |
| 50 | 60.00 | 59.08 | 59.67 | 3581 | 16.7 | 16.8 | 16.9 | 50.0 |
| 100 | 59.82 | 49.24 | 58.93 | 3537 | 16.7 | 16.8 | 33.3 | 33.5 |
| 150 | 59.82 | 52.67 | 54.94 | 3297 | 16.7 | 33.3 | 33.4 | 50.1 |
| 200 | 54.77 | 33.29 | 44.75 | 2686 | 16.7 | 33.4 | 33.5 | 83.4 |

Final 200-drone mean population 199.79 and mean visible 162.78, mean 196.83 draw calls, 501,975 triangles, 120.33 MB JS heap. Mean CPU simulation 10.65 ms, rendering submission 10.66 ms, 1% low 21.86 FPS. The isolated 200-drone average is improved by 34.4% over the pre-optimization owner revision, but below V0.9.5 and the 1% low remains below 30 FPS. Actual workload populations and detailed render statistics are recorded with every case. The graphics asset set differs from V0.9.5, so the historical FPS comparison is not a single-variable benchmark.

Isolated transition: 887 frames over 15.0166 s, p50/p95/p99 16.7/16.8/16.8 ms, max 216.6 ms. CPU scene swap has passed the staged browser boundaries, but the user-visible frame hitch target is still unmet. Raw frame intervals and aggregated metrics are in `evidence/v0.9.6/owner-mixed-isolated.json`, `owner-batch-isolated.json` and local `artifacts/v0.9.6/performance/owner-transition-isolated/`. Full per-frame samples remain local for all cases. These are Intel UHD 620 desktop measurements, not physical phone results.

Separate software renderer spot checks (`ENIME_BENCHMARK_BACKEND=swiftshader`) at the same viewport and profile: 25 drones, 35 frames / 15.4665 s, 2.26 FPS, p50/p95/p99 433.4/483.4/516.7 ms; 100 drones, 26 frames / 15.6166 s, 1.66 FPS, p50/p95/p99 600.0/633.4/650.0 ms. Actual renderer ANGLE Google Vulkan SwiftShader Device (Subzero). These short runs cannot characterize hardware or mobile performance. Raw files `artifacts/v0.9.6/performance/owner-swiftshader/`.

## V0.9.6.1 measured results

Intel UHD 620, Chrome ANGLE D3D11, 390x844, DPR 1, MEDIUM, five seconds warm-up, 60 seconds per sustained mixed population. FPS at 25/50/100/150/200: 60.00/60.00/60.00/60.00/58.00. Previous V0.9.6: 59.98/59.67/58.93/54.94/44.75. Raw samples are stored locally under artifacts/v0.9.6.1/performance/mixed-isolated. Transition scenario: 15.0165 seconds, 887 frames, p50 16.7 ms, p95/p99 16.8 ms, maximum 200.1 ms; previous maximum 216.6 ms. Target below 100 ms remains unmet. This transition measurement ran alongside quality checks. No mobile hardware measurement was performed.

## V0.9.6.1 final profiling iterations

The first release-candidate 200-drone measurement was 44.16 FPS, average simulation submission 10.88 ms, rendering submission 10.71 ms. The candidate then eliminated redundant distance calculations in the drone grid, cached immutable archetype profiles, preserved exact contact calculations, and avoided a dynamic object spread in the threat factory. A 60-second isolated 200-drone repeat measured 47.89 FPS. Numeric spatial keys in building/road indexes, early component rejection for distant road segments, reused view-vector output and removal of unused surface-normal calculations in shadow rendering improved the next isolated repeat to 56.10 FPS (3367 frames, 60.0161 s, p50 16.7 ms, p95 33.3 ms, p99 33.4 ms, max 50.1 ms, average simulation 7.20 ms, average rendering 9.21 ms). The actual mean enemy population was 199.81 and average triangles 502,955. No reduction in scene resolution, visual quality, or simulated population was used. Full final matrix is pending in ACTIVE_TASK.md.

Transition investigation measured 200.1 ms, 216.7 ms, 150.0 ms, 166.7 ms and 182.7 ms across different warmup and compositor experiments. A separate trace-enabled run was 200.0 ms and recorded a 207.715 ms GPU-main task, including 206.672 ms in RasterDecoderImpl::DoEndRasterCHROMIUM::Flush. CPU render submission did not account for that complete delay. Default framebuffer warmup, bulk initial batch warmup, and CSS compositing experiments were removed after failing to consistently improve the hitch. The final implementation retains geometry upload outside view and asynchronous GPU readiness fencing. The 100 ms transition target is not yet demonstrated; the final repeat records actual elapsed frames and the remaining hardware/compositor limitation.

Local evidence: artifacts/v0.9.6.1/performance/optimized-200, optimized-world-200, transition-trace, transition-fenced, transition-display-warm, transition-compositor. Chromium trace is a separate instrumented diagnostic and not a clean performance result.


## V0.9.6.1 final source measurements

Source a9a18962e38024e976b9ece51b039aba64411ef1, Intel UHD 620 ANGLE D3D11, 390x844, DPR 1, MEDIUM, seeded mixed benchmark with 5 s warmup, each measured for at least 60 seconds. Actual requestAnimationFrame elapsed intervals, independent of fixed or clamped simulation steps.

| Drones | V0.9.6 FPS | V0.9.6.1 FPS | Frames | p50 ms | p95 ms | p99 ms | max ms |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 25 | 59.98 | 60.00 | 3601 | 16.7 | 16.8 | 16.8 | 17.7 |
| 50 | 59.67 | 60.00 | 3601 | 16.7 | 16.8 | 16.8 | 19.4 |
| 100 | 58.93 | 59.97 | 3599 | 16.7 | 16.8 | 16.9 | 33.4 |
| 150 | 54.94 | 59.83 | 3591 | 16.7 | 16.8 | 16.9 | 33.5 |
| 200 | 44.75 | 54.52 | 3272 | 16.7 | 33.3 | 33.4 | 33.9 |

Final transition: 15000.0 ms duration, 886 frames, p50 16.7 ms, p95 16.8 ms, p99 17.1 ms, max 183.3 ms. The target under 100 ms remains unmet; tracing and multiple optimization iterations are documented above. Prior transition max 216.6 ms. The 150- and 200-drone throughput goals are approached, with 200-drone repeat 56.10 FPS and final matrix 54.52 FPS. Actual frame intervals, draw calls, geometry, texture, entity, JS heap, low FPS and long frame counters are retained in docs/evidence/v0.9.6.1/performance-summary.json; full per-frame records and screenshots are local. No hardware phone acceptance is claimed.

## V0.9.6.2 camera and locomotion benchmark

Source implementation commit: 8cc81052c2c60292b63e0ace58682444f62af7bb. Intel UHD 620, Chrome ANGLE D3D11, 390×844, DPR 1, MEDIUM, seeded mixed benchmark with sustained populations. Each case uses five seconds of warm-up and 60 seconds of measured real requestAnimationFrame elapsed intervals. Frame time is independent of clamped simulation dt.

The historical V0.9.6.1 release averages were 60.00/60.00/59.97/59.83/54.52 FPS at 25/50/100/150/200 (check the archived per-case results for exact values). In this session the archived baseline was run independently on a fresh Vite server: 25 drones 59.98 FPS and 200 drones 40.36 FPS. The initial V0.9.6.2 measurements were slow while a long-lived development server used substantial CPU. Excluding generated evidence from Vite's watcher and restarting the server recovered the early clean run. At 25/50/100/150 the clean/retested cases observed 59.95/59.83/59.90/59.93 FPS. The viewport-cache optimization avoided repeated layout-size reads, offscreen second projections and temporary world-to-view vectors; the first 200-drone retest reached 49.79 FPS.

A complete final-source matrix, after multiple recording experiments, produced the following lower results. The cause of the later slowdown was not isolated. AC was connected and the Windows power scheme was Balanced. Both the clean and slower measurements are retained to expose repeatability limitations; no stable 60 FPS guarantee or physical-phone result is claimed.

| Drones | FPS | Measured frames | p50 ms | p95 ms | p99 ms | max ms | Mean visible | Mean calls | Mean triangles |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 25 | 36.27 | 2178 | 33.3 | 33.5 | 50.1 | 66.7 | 21.5 | 184.9 | 296152 |
| 50 | 31.97 | 1919 | 33.3 | 50.1 | 66.8 | 100.0 | 41.7 | 131.1 | 304987 |
| 100 | 22.83 | 1370 | 33.4 | 83.3 | 100.1 | 149.9 | 78.4 | 259.2 | 460582 |
| 150 | 26.28 | 1577 | 33.4 | 66.6 | 83.4 | 133.4 | 121.8 | 133.3 | 438476 |
| 200 | 16.23 | 974 | 50.1 | 100.1 | 133.3 | 183.3 | 158.5 | 201.5 | 530655 |

Final transition: 15.0331 s, 680 frames, p50/p95/p99 16.7/33.4/33.5 ms, max 333.3 ms. The previous under-100-ms compositor hitch target remains unresolved. All fourteen logical browser transitions pass.

Machine-readable summaries, actual measured populations, 1% lows, JS heap, GPU resources, raw file paths and durations: [benchmark-summary.json](evidence/v0.9.6.2/benchmark-summary.json). Raw frame records and screenshots are local under artifacts/v0.9.6.2/benchmark-final, benchmark-visibility-cache, benchmark-clean, benchmark-retest, benchmark-baseline-same-session and transition-final. Actual decoded video unique-frame counts are recorded in PRESENTATION_V0962.md. Video recording throughput is not equivalent to the unrecorded hardware benchmark.

## V0.9.7 Wawel visual workload
Intel UHD 620, Chrome ANGLE D3D11, MEDIUM, 390x844 DPR 1, 5 s warmup, real elapsed requestAnimationFrame samples, 12 sustained ISKRA-class threats. Measured initial leafy crown geometry cost 1.62 million triangles per frame. Spatially clustered foliage batches and two detail levels retain leaf silhouettes, share resources and permit camera frustum culling.

| Case | Duration ms | Frames | FPS | p50 ms | p95 ms | p99 ms | max ms | Mean triangles | Mean draws |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Initial visual iteration | 60032.8 | 2469 | 41.13 | 16.8 | 33.4 | 33.5 | 50.0 | 1622231 | 126.0 |
| Optimized foliage | 60016.3 | 3599 | 59.97 | 16.7 | 16.8 | 16.9 | 33.4 | 491973 | 143.4 |

Optimized case: mean 11.98 active, 11.38 visible, 1% low 55.24 FPS; two frames above 33 ms and none above 50 ms; JS heap 155399706 bytes, 48 textures, mean 546.91 geometries. Raw reports in artifacts/v0.9.7/performance/BENCHMARK_012-MEDIUM.json and optimized/BENCHMARK_012-MEDIUM.json. Concurrent headless balance sampling occurred during part of the optimized measurement. Physical mobile measurements remain outstanding. This is measured device performance, not a guarantee of other devices.

Final V0.9.7 source benchmark (after original river-area mesh and atmospheric dome): 60.0005 FPS over 60,016.2 ms, 3601 real elapsed frames, 5 s warmup. p50/p95/p99/max 16.7/16.8/16.8/21.6 ms, 1% low 57.80 FPS, no frame above 33 ms. Mean active/visible 11.98/11.89, mean calls 144.91, mean triangles 487334, 48 textures, mean 547.81 geometries, JS heap 150972577 bytes. Same Intel UHD 620, MEDIUM, 390x844 DPR 1. Source verification includes concurrent CPU quality checks; no phone measurement. Higher diagnostic populations now use sector 2 (dense variant uses sector 8) so the authored 12-threat Wawel limit cannot silently truncate a load test. See evidence/v0.9.7/benchmark-summary.json for the raw frame intervals and complete metadata.

Release retest after the final water-fog correction: 59.9837 FPS, 3600 samples over 60016.3 ms after five-second warmup. p50/p95/p99/max 16.7/16.8/16.9/33.3 ms; 1% low 57.01 FPS. Actual population 10–12 (mean 11.98), visible 10–12 (mean 11.89), mean 144.68 draw calls and 490503 triangles. This is the latest source measurement. Raw: artifacts/v0.9.7/performance/release/BENCHMARK_012-MEDIUM.json.

Non-Wawel regression spot check: sector 8 dense scenario with 50 sustained drones, same hardware/profile/DPR/390x844, five-second warmup and 30 s actual frames. Baseline 7fc361c archived source ran on port 5187 and release on port 5173. Baseline 59.97 FPS (1800 frames, p99 16.9 ms, max 33.3 ms); release 60.00 FPS (1801 frames, p99 16.9 ms, max 20.1 ms). Mean triangles 170675 -> 168191, mean draw calls 85.50 -> 91.58, JS heap 132.78 -> 173.50 MB. New eagerly loaded assets increase memory and remain an optimization target. No FPS regression observed in this representative later-sector scenario. Raw machine-readable data are in the same benchmark-summary.json, with local full per-frame reports.

## V0.9.7.1 — hardware benchmark
Controlled 12-ISKRA sustain, Chrome ANGLE Intel UHD Graphics 620 D3D11, MEDIUM, 390x844 DPR 1, 5 s warmup, 60 s actual requestAnimationFrame time. Population 10–12 (mean 11.98).
- Initial run on long-lived dev server: 1363 frames, 22.71 FPS, p50/95/99 49.9/66.8/100 ms, max 183.4 ms.
- Following a verified restart of the ENIME Vite server: 3566 frames, 59.42 FPS, p50/95/99 16.7/16.8/16.8 ms, max 317.7 ms. 1% low 29.95 FPS. Mean 158.82 draw calls, 514154 triangles and 11.86 visible enemies. 49 GPU textures, approx. 171 MB JS heap. Both runs preserved the same profile and population.
- Prior release result: 59.98 FPS and 490503 mean triangles. The retest is close to that mean FPS but two frames exceeded 100 ms. Stability and cold-driver or shader spikes remain open. No physical phone result is claimed.
Raw records: artifacts/v0.9.7.1/performance and performance-retest. Summary: docs/evidence/v0.9.7.1/benchmark-summary.json.

Final-source measurement after the camera-occlusion and enclosed-gable corrections: 3488 actual frame intervals over 60.0162 s, 58.12 FPS, p50/95/99 16.7/16.8/33.3 ms, max 350 ms, 1% low 16.93 FPS. Mean 11.98 physical enemies, 11.86 visible, 159.74 draw calls, 515587 triangles, 49 textures, JS heap 180.69 MB. Three frames above 100 ms. Raw sample path artifacts/v0.9.7.1/performance-final/BENCHMARK_012-MEDIUM.json. Same GPU, resolution, quality and 5 s warmup. This remains near the average 60 FPS target but has unresolved long-frame spikes.

## V0.9.8 sustained portrait benchmark

Hardware: Intel UHD 620, Chrome ANGLE D3D11, MEDIUM, 390x844, DPR 1. Each sustained run has 5 seconds warm-up and 60.0163 seconds of real elapsed animation-frame callbacks. Counts were 10–12 active and 9–12 visible, with mean 11.98 and 11.63 respectively. These measurements preceded the final purely visual sky correction.

| Run | Frames | FPS | p50/p95/p99 ms | Max ms | Mean draws | Mean triangles | Heap MB |
|---|---:|---:|---|---:|---:|---:|---:|
| 1 | 3601 | 60.00 | 16.7/16.8/16.8 | 18.2 | 159.12 | 490205 | 145.01 |
| 2 | 3601 | 60.00 | 16.7/16.8/16.8 | 21.8 | 159.57 | 490641 | 167.98 |
| 3 | 3601 | 60.00 | 16.7/16.8/16.8 | 21.1 | 159.26 | 490357 | 149.82 |

No sustained sample exceeded 33 ms. The separate staged transition scenario measured 900 callbacks in 15.0166 s, 59.93 FPS and maximum 33.3 ms. This scenario uses the actual transition but is not a continuous full-campaign benchmark. Textures fell from 49 in V0.9.7.2 to 32. The cold Vite browser context reached the enabled start button in 2.569 s, with 250 resource timing entries and 123.13 MB JS heap. Those resource timings include development module responses, not a production download-size estimate.

Machine-readable summaries and paths to raw samples: [performance-summary.json](evidence/v0.9.8/performance-summary.json). The recording separately reached 14607 callbacks in 244.6652 s (59.70 callbacks/s); this is not a decoded unique-frame count. No physical phone GPU measurement was performed.

Asset size on disk: exact menu/map v098 payload and inventory 6,771,090 bytes; eight boulevard LOD assets and manifest 272,899 bytes; Wawel-v098 GLB 8,027,156 bytes. The event window measured 121 frame callbacks over 2016.5 ms, p50/p95/p99 16.7/16.8/16.8 ms, max 17.8 ms; 176.57 mean draws and 429383 mean triangles.

Final visual inspection resolved orphaned window meshes by exporting a cathedral-only legacy survey variant (936,864 bytes), and closing the reconstructed building volumes (8,090,088 bytes). The fourth sustained check, after the continuous cloud change and before the final legacy-subset fix, recorded 60.00 FPS, p50/p95/p99 16.7/16.8/16.9 ms, maximum 17.3 ms, 158.42 mean draws and 489160 mean triangles; raw file under artifacts/v0.9.8/performance-final.

The final-code unrecorded hardware run, following the full recording, was slower (25.58 FPS, 1535 callbacks, 60.0162 s, p50/p95/p99 33.4/66.6/82.7 ms, max 333.2 ms). Active count and geometric workload were comparable (11.97 active, 491350 mean triangles, 159.57 mean draws). This result is retained; the workstation was also slower during the released video recording. A clean retest is required to distinguish machine-state effects from a persistent regression.

After restarting the same Vite project server (no graphics or scenario changes), three final-code sustained repetitions each recorded 3601 callbacks over 60.0162–60.0163 s, 60.00 FPS, p50/p95/p99 16.7/16.8/16.8 ms, and max 17.5, 17.4 and 19.3 ms. No frame exceeded 33 ms. Mean triangles 491334–491656; mean draws 158.56–158.88; 32 textures; mean geometries 507.46–507.50; JS heap 141.86–163.47 MB. The final-code cold start reached the enabled start button in 2.817 s, 132.92 MB heap. The post-capture 25.58 FPS result remains recorded: recovery was observed after restart, but the precise machine-state cause was not isolated. The user-facing frame rate is therefore not guaranteed on all devices or long-running sessions.

## V0.9.8.1 performance

See `V0981_RELEASE.md` for cold/warm production resource timings and both sustained 12-drone measurements. Clean Intel UHD 620, MEDIUM, DPR 1, 390×844: 51.99 FPS over 60.0165 s, 3120 samples, p50/p95/p99 16.7/33.4/50 ms, max 950 ms. Mobile hardware and texture-byte accounting remain unverified.

Follow-up `cf2db30`: 58.33 FPS, 60.0161 s, 3501 intervals, p50/p95/p99 16.7/16.8/16.8 ms, max 733.4 ms, JS heap 129.24 MB. Same hardware, viewport, DPR and quality. Raw samples are in `artifacts/v0.9.8.1/performance-12-fractures`. Final guardian recorded window: 54.63 FPS and p99 33.4 ms. Long startup/streaming stalls remain visible in the tail.

## V0.9.8.2

Four measured 60 s sustained 12-drone runs on Intel UHD 620: 58.47, 58.47, 23.08, 58.03 FPS (fourth after restarting Vite). p95/p99 of normal runs 16.8/16.8–17.0 ms; degraded third 66.8/100.2 ms. Long maximum frames remain. Final verified transition 316.5 ms maximum and 6.9 ms to first new-sector diagnostic. Dragon active 120 sampled intervals, maximum 16.8 ms. Cold menu 3.528 MB/1497 ms, mission 20.985 MB/8449.6 ms. See `V0982_RELEASE.md` for method and limitations.

## V0.9.8.3
The corrected full recording achieved p95/p99 16.8/16.9 ms and 33.3 ms maximum in the reward-to-fire window. The staged 12-run matrix reports p95 16.8 ms, p99 16.8–16.9 ms and maxima 38.6–83.4 ms; cold activation has separate 1.2–3.1 s startup gaps. Sustained hardware repetitions: 29.75, 31.11, 41.47 and 59.92 FPS after restarting the Vite server. All raw data are retained and no graphics settings were lowered. The origin of the restart-sensitive slowdown is not established. See V0983_RELEASE.md.

Final-code sustained repetitions 33.69 / 60.00 / 60.00 FPS, latter two after Vite restart. Clean 60 s runs each measured 3601 callbacks; max 17.3/17.4 ms, 0 intervals above 33 ms. Final full recorded critical window p95/p99 16.8/16.9 ms, max 17.3 ms, 194 decoded 100 ms video samples all differ consecutively. Complete recording p95/p99 33.3/63.6 ms and max 168.4 ms. Completion-screen transition first next-sector frame 1.49 s, max 566.6 ms. Production cold menu 3.542 MB, cumulative mission 20.987 MB. Exact results and artifact locations in V0983_RELEASE.md.

## V0.9.8.4 Golden Hour

Three consecutive 60 s runs before recording at MEDIUM, 390x844 DPR 1, Intel UHD 620 D3D11, 12 drones: 59.68, 59.70 and 59.82 FPS. p95/p99 16.8/16.8 ms on every run; maximums 165.3, 116.6 and 162.9 ms. Approximately 102 draws, 283.5k triangles, 127 geometries and 26 textures. Raw logs and subsequent capture/post-record results: V0984_RELEASE.md.

Full normal-speed sector recording: 141.749 s, 100 HP, three lives, four rewards and three Dragon kills. p95/p99 16.8/17.2 ms; critical window 16.8/16.8 ms and 150 ms maximum. Post-record 24.44 FPS, p95/p99 83.4/100.1 ms, max 483.9 ms. The restart-sensitive performance problem remains open.

Five of twelve staged critical windows exceeded 50 ms after the degraded post-record run; all six recorded staged windows remained at 17.1–33.4 ms maximum. Exactly three Dragon kills in all cases. Replay texture count regression 124/170/216 was traced to undestroyed cloned skeleton textures; explicit disposal yields 77/77/77 and constant 514 geometries. Cold menu readiness 649.7 ms, playable 5478.4 ms, cumulative 22.285 MB. See V0984_RELEASE.md.

Final-code 152.425 s normal-speed recording: 9001 rAF samples, p50/p95/p99 16.7/16.8/16.9 ms, maximum 250 ms, 14 over 50 ms. Critical window 1116 frames, maximum 17.4 ms, no sample over 50 ms. Final recording confirms three actual Dragon kills, four rewards, 100 HP and three lives.

Final-code post-record run: 60.00 FPS, 3601 frames/60.0163 s, p95/p99 16.8/16.8 ms, max 17.3 ms; prior degraded 24.44 FPS result retained. The final-code resource disposal fix prevents repeated pilot skeleton texture growth across replay sessions.

Final three identical-profile 60 s runs after the final recording and subsequent evidence inspection, without Vite restart: 60.00 FPS each, 3601 frames each, p50/p95/p99 16.7/16.8/17.0 ms, maximum 17.8/17.4/17.4 ms, no frames over 33 ms. Final production cold menu ready 341.1 ms and playable 3482.4 ms, 22.285 MB cumulative. Earlier degraded runs remain in the release evidence.

## V0.9.8.5

Intel UHD 620 (ANGLE D3D11), 390×844 DPR 1, MEDIUM, 5 sec warm-up. Three 60-second runs and immediate post-record run each measured 3601 frames at 60.00 FPS. p50/p95/p99 16.7/16.8/16.8 ms; maximum 20.0/17.6/17.3 and 17.3 ms respectively. Mean 11.98 active drones, 11.50 visible, 107.64–107.71 draws, 315829–315980 triangles, 34 textures, JS heap 81–95 MB. Normal-speed full capture p95/p99 16.8/16.8 ms, max 149.9 ms, 3 samples over 50 ms. This is hardware desktop evidence. Physical phones remain unmeasured. See V0985_RELEASE.md for raw paths and follow-up checks.

Post-atlas fix validation: 60.00 FPS, 3601 frames, maximum 18.9 ms, 97.42 MB JS heap; raw benchmark-atlas-final/BENCHMARK_012-MEDIUM.json. Final production cumulative playable timing cold/warm 8133.5/5846.4 ms including deliberate intro, encoded mission 22.690 MB (43 models). Cold/warm actual transfer 22.710/6.612 MB. The unchanged historical 15 MB budget remains unmet.

Final corrected terrace full recording: 145.383 simulation seconds, 8704 rAF samples, p50/p95/p99 16.7/16.8/16.8 ms, maximum 150.0 ms, 5 above 50 ms, all three reward pairs and three environmental kills, 100 HP and three lives. Raw video and frame intervals are in artifacts/v0.9.8.5/videos/wawel-v0985-final-real-time.*.


Final normal-speed recording followed by the sustained benchmark: 60.00 FPS, 3601 samples, p50/p95/p99 16.7/16.8/16.9 ms, max 17.3 ms, no frames over 33 ms, 107.54 draws and 315553 triangles on average, JS heap 90.93 MB. Raw benchmark-final-post-record/BENCHMARK_012-MEDIUM.json. Hardware-only evidence.

## V0.9.8.6

Identical desktop GPU, resolution, DPR, profile and five-second warmup; 12 requested drones, 60 seconds per sustained run. Actual browser frame intervals:

| Run | Frames | FPS | p50/p95/p99 ms | Maximum ms | >50 ms |
| --- | ---: | ---: | --- | ---: | ---: |
| Post-record | 1782 | 29.68 | 33.2/66.7/99.9 | 149.9 | 315 |
| 1 | 2844 | 47.39 | 16.7/50.0/99.6 | 149.8 | 133 |
| 2 | 1468 | 24.46 | 33.4/83.4/116.7 | 733.2 | 378 |
| 3 | 714 | 11.89 | 83.3/150.0/200.0 | 650.0 | 589 |

Mean geometry and texture counts remained around 126 and 34. Mean draw calls 105.65–110.10 and triangles 315171–323404; average simulation and rendering times rose substantially in degraded runs. Host process sampling showed concurrently active OneDrive CPU usage (4.59 CPU seconds in a five-second sample), but causation has not been isolated. The measured performance regresses from V0.9.8.5 clean runs. No physical phone data. Raw files and both full recordings are linked in V0986_RELEASE.md.

Production mission resources 22,697,759 encoded bytes (43 models); cold/warm transfer 22,717,859/6,611,644 bytes. Cold/warm playable 10,553/7,071.6 ms including the deliberate three-second intro. The derived survey GLB is 943,364 bytes, 6,500 bytes larger than its source. Existing mission transfer budget remains open.

After restarting the development server and correcting the landmark cue, the same controlled benchmark recovered. A final normal-speed gameplay recording was followed by four consecutive trials without restarting Vite.

| Trial | Frames | FPS | p50/p95/p99 ms | Maximum ms | >33 ms |
| --- | ---: | ---: | --- | ---: | ---: |
| Initial restarted | 3601 | 60.00 | 16.7/16.8/16.8 | 17.8 | 0 |
| Final post-record | 3601 | 60.00 | 16.7/16.8/16.9 | 17.7 | 0 |
| Final 1 | 3601 | 60.00 | 16.7/16.8/16.9 | 17.8 | 0 |
| Final 2 | 3601 | 60.00 | 16.7/16.8/16.8 | 20.0 | 0 |
| Final 3 | 3601 | 60.00 | 16.7/16.8/16.8 | 17.8 | 0 |

Each measured 60.016–60.017 s after the five-second warmup. Final runs averaged 11.98 drones, 11.35–11.39 visible, 106.62–106.87 draws and 317239–317831 triangles. JS heap 75.23–98.67 MB, texture resources 34. These measurements precede the final shield envelope dimensional follow-up, which changes only an existing mesh's scale/position. All original degraded runs are retained in the evidence. The final full recording p95/p99 was 16.8/16.8 ms, with a 283.4 ms frame at 55.37 m near the initial reward tutorial. See `V0986_RELEASE.md`.

## V0.9.8.7

Post-record 12-drone benchmark: Intel UHD 620 / ANGLE D3D11, MEDIUM, 390×844, DPR 1, 5-second warm-up. 3601 frames / 60.0166 s, 60.00 FPS, p50/p95/p99 16.7/16.9/17.0 ms, maximum 17.9 ms, zero above 33 ms. Mean 11.98 drones, 11.05 visible, 104.00 draws, 248191 triangles, 35 texture resources, 76.13 MB heap. V0986 comparable final benchmark 59.98 FPS and 317152 triangles (21.7% fewer in V0987). Actual full-game tower, Dragon and arena frame times and triangle counts are compared in V0987_RELEASE.md. Physical-phone evidence remains open.

## V0.9.8.8

The 60-second hardware benchmark holds 60.00 FPS at nominal 12 drones, p50/p95/p99/max 16.7/16.8/16.8/17.2 ms. Mean active/visible 11.98/11.15, 105.55 draw calls, 251125 triangles. Intel UHD 620, D3D11, MEDIUM, 390×844 DPR 1. Full comparison and raw paths are in `V0988_RELEASE.md`.

## V0.9.8.9

The sustained 12-drone Intel UHD 620 test reports 59.95 FPS, p50/p95/p99 16.7/16.8/16.8 ms and 49.8 ms maximum. Mean draws 106.78, triangles 248373, DPR 1, 390×844 MEDIUM. Earlier run 59.18 FPS with a 566.6 ms spike retained. See `V0989_RELEASE.md` for precise raw paths and limitations.

## V0.9.8.9 final delivery

After deferring next-sector preparation out of the guardian finale, final sustained load 60.00 FPS, 16.7/16.8/16.8/17.3 ms p50/p95/p99/max, zero frames above 33 ms. The real 390 finale had 77 frame samples and maximum 16.8 ms, compared with the earlier observed 750.1 ms preparation stall. Raw data and timing are in `V0989_RELEASE.md`.

## V0.9.8.10

Two post-record sustained 12-drone measurements: 59.83 and 59.22 FPS, p50/p95/p99 16.7/16.8/17.0 and 16.7/16.8/17.9 ms, maxima 83.1 and 116.6 ms. MEDIUM, Intel UHD 620 D3D11, 390×844 DPR 1, 5-second warm-up, 60.016 s each. Mean render geometry remains approximately 248k triangles and 106.6 calls. Sporadic long frames remain an open performance variance compared with the V0989 clean result; phone measurements remain unverified. Full raw sample paths and comparison in `V09810_RELEASE.md`.

## V0.9.9

Stage 2 uses 12-drone sustained actual elapsed frame benchmarks at 390×844, MEDIUM, DPR 1, Intel UHD 620 D3D11. Initial run: 58.30 FPS, 16.7/16.8/16.9/900 ms p50/p95/p99/max; optimized run: 58.38 FPS, 16.7/16.8/16.8/733.3 ms. Concurrent local verification contributed to variance, and long frames remain unresolved. Asset selection reduces fresh Stage 2 transfer from 38.03 MB to 22.77 MB, with an estimated 5.55 MB incremental transfer from Stage 1. See V099_RELEASE.md and artifacts/v0.9.9 for raw evidence.

The isolated final run confirms 58.45 FPS with p50/p95/p99/max 16.7/16.8/16.8/716.7 ms (3508 frames, 60.0163 s). Average active population 11.98; actual frame times are independent of fixed simulation dt. The final p99 target passes but the maximum and average 60 FPS targets remain unmet. Raw `benchmark-clean` evidence is retained locally.

## V0.9.9.1

Sustained 12/14 drone hardware measurements: 58.20/59.07 FPS, p95 16.8/16.8 ms, p99 16.8/16.9 ms, max 733.4/383.2 ms. Mean active 11.98/13.98. Same Intel UHD 620 D3D11 configuration as V0.9.9. New Stage 2 production transfer 23.56 MB versus 22.77 MB, with unchanged Stage 1 GLB transfer. Replay geometry/texture counts held at 289/52 in three samples. See V0991_RELEASE.md for methods, raw paths and limitations.

## V0.9.9.2

Sustained desktop Intel UHD 620 measurements in Aleja: 58.85 FPS (12 scouts), 59.23 FPS (14), p95 16.8 ms, p99 17.0 ms. Both scenarios use real requestAnimationFrame elapsed time, 60.016 s and 5 s warmup, MEDIUM, 390×844 DPR 1. Max 533.4 and 416.7 ms. Stage 2 transfer 23.619 MB. See V0992_RELEASE.md and compact machine-readable results; raw samples are retained locally under artifacts/v0.9.9.2/benchmark.

Final-code repeats under measured background OneDrive CPU contention: 18.04/33.69 FPS and 24.96/33.49 FPS (12/14 scouts). All three benchmark sets are retained; reliable sustained 60 FPS under concurrent load is unverified. No quality, resolution, simulation workload or system synchronization settings were altered.

After measured synchronization load subsided, the final-code quiet repeat recovered to 58.87 and 58.15 FPS, p95 16.9/16.8 ms, p99 17.1/33.3 ms, max 533.3/366.6 ms. Raw samples are under artifacts/v0.9.9.2/benchmark-quiet; all four benchmark sets are retained.

## V0.9.9.3

HUSARZ 01 quiet-host sustained 12/14-drone benchmark: 58.18/59.27 FPS (3492/3557 frames), p95 and p99 16.8 ms, maximum 733.3/333.4 ms. Actual 60.016-second elapsed frames, 5-second warm-up, MEDIUM, 390×844 DPR 1, Intel UHD 620 D3D11. Mean geometry increased to approximately 225k triangles with the new tree library. Stage 2 fresh transfer is 25.51/25.57 MB for KAI/NOVA; Stage 1 GLB transfer remained unchanged. See V0993_RELEASE.md and local raw benchmark files.

## V0.9.9.4

Aleja package 05, same Intel UHD 620/D3D11, 390×844 DPR 1 MEDIUM and 60.016 s sustained workloads: 12/14 drones 58.80/59.47 FPS versus 58.18/59.27 before. p95 16.8/16.8 ms and p99 17.0/17.0 ms; maximum 533.4/333.4 ms. Mean triangles reduced to 211504/212079. Mean draw calls 86.00/82.92. Five repeated Stage 2 entries stayed at 52 textures and 527–532 geometry buffers. Fresh transfer 26.89/26.95 MB, with unchanged GLB transfer and no new Stage 1 atlas requests. See V0994_RELEASE.md and artifacts/v0.9.9.4/benchmark for raw results.

## V0.9.9.5

Same sustained Intel UHD 620 / ANGLE D3D11 MEDIUM profile, DPR 1 and 390x844 resolution. 12/14 drones measured 56.97/58.87 FPS, p95 16.8/16.8 ms, p99 22.7/16.9 ms, max 933.4/566.7 ms. Measured rendering submission 7.25/6.84 ms, mean draw calls 95.76/92.18, mean triangles 214643/214531. The shared atlas material and 36 m batching lowered submission time relative to the first 05B integration, but peak stalls remain and 60 FPS average has not been reached. See V0995_RELEASE.md and artifacts/v0.9.9.5/benchmark. Physical phone performance is unverified.
