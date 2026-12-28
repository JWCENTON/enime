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
