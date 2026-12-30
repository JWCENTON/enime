# V0.9.6.2 presentation validation

Baseline: `dfcfea8f2fa29080b2cf4c3c562a5a14c6896cab`. The release is limited to presentation, input and technical diagnostics. The deterministic domain, weapon data, damage and XZ collision rules, world-space projectile positions, routes, saves and encounter configuration have no source changes relative to the baseline. The live visibility predicate still observes the actual frustum; changed framing and improved input responsiveness can affect an individual interactive run.

## Camera

The previous implementation recomputed animated model bounds every six frames and multiplied distance and height by 1.18 or 0.88 up to five times per frame. Feedback from changing animation bounds could repeatedly resize the rig. The new controller projects a fixed 1.7 m vertical reference; the ordinary FOV is 58 degrees, pitch 22 degrees, height 10.4 m above the smoothed route anchor and longitudinal offset 11.5 m behind the route reference. Lateral input changes horizontal following only. The camera independently smooths world reference height and heading. Actual obstruction can acquire a safe lift immediately; release is delayed and eased, with no animation-based resizing.

The Wawel Dragon is presented earlier, before the close bend. The authored cue runs from 210 to 252 m and fades as the monument approaches. Maximum FOV increase is 3 degrees, lift 0.8 m, longitudinal retreat 2.4 m; yaw is bounded at 12 degrees. The projected landmark reference is inside the 390×844 frustum for 7.77 seconds in the deterministic route regression. A separate geographic-camera regression tested 10,045 legal samples along all 15 routes at 2 m intervals and five lane positions, with no projected pilot center outside the viewport or obstruction-limit event. Detailed center and lateral samples are in docs/evidence/v0.9.6.2/camera-route-audit.json and camera-lateral-route-audit.json. A screenshot and decoded video frame demonstrate the existing actual Dragon at 227 m. No geography or model position has changed.

| Scenario | Baseline maximum reference displacement per displayed frame | Final release-30 maximum | Final reference height |
|---|---:|---:|---:|
| Repeated lateral input | approximately 0 px | 8.40 px | 8.26–8.79% |
| Same Dragon turn (224 m start) | 29.60 px | 0.96 px | 7.22–8.71% |
| Slope | 0.016 px | 4.70 px | 8.66–8.78% |

The real lateral scene is uneven, so the pilot's actual ground height and position change; this is not the former animated-bounds feedback. The synthetic flat-route regression confirms constant camera height, target distance, FOV, pitch and projected reference Y through repeated reversals at 15, 30, 60 and 120 FPS. During the bounded landmark cue the projected reference is temporarily smaller than 8%. The ordinary combat range is 8–10%. No animation-based camera corrections occur in the new telemetry.

## Locomotion and projectile presentation

The KAI and NOVA GLBs contain root, thigh, shin and ankle tracks. The directional controller reuses the authored running cycle, derives left/right lower-body clips from the original thigh rotations and blends them continuously with phase-aligned forward gait. Upper-body firing and weapon orientation remain independent. Rendering faster than the fixed-step simulation retains the previous gait across frames with no new simulation movement. Keyboard reversal and pointer reversal rebase the input target to the actual reached lane, avoiding queued movement towards an obsolete target.

The physical projectile is unchanged. The renderer samples the body and trail extent against the world's terrain/road surface, then lifts both meshes together by the necessary nonnegative Y offset. XZ, velocity, collision order, physical range and depth test are unchanged. Terrain cannot bury the rendered trail, and buildings retain normal occlusion. Four-frame-rate regressions exercise slopes, turns, forward-only fire, arbitrary target elevation, intervening footprints and lateral misses.

Graphics quality is selected from the renderer, reported device memory and CPU concurrency. The old player settings menu is removed. Development benchmark profiles remain explicitly selectable; user storage does not override production graphics selection. Resize caches the viewport dimensions used by visibility projections, and rejects offscreen threats before calculating a second projected point. This avoids repeated DOM size queries during dense gameplay.

## Real-time video verification

All recordings are from actual Chromium/D3D11 gameplay at 390×844, normal simulation time and no invulnerability. The diagnostic route scenarios begin at fixed distances for matched comparisons; they are not full-sector completion recordings. HUD screenshots are separate from the canvas videos. The videos were decoded in Chromium and full-resolution pixels were compared between successive decoded callbacks. The callback count is an observed lower bound if Chromium skipped a callback; presented-frame counts are recorded as well.

| Recording | Unique observed frames | Presented frames | Video duration (s) | Unique observed FPS |
|---|---:|---:|---:|---:|
| Baseline straight | 564 | 567 | 12.493 | 45.15 |
| Baseline turn | 1209 | 1274 | 23.561 | 51.31 |
| Baseline slope | 527 | 546 | 12.628 | 41.73 |
| Final straight | 280 | 281 | 12.650 | 22.13 |
| Final turn | 500 | 500 | 23.728 | 21.07 |
| Final slope | 366 | 366 | 12.977 | 28.20 |
| Final early Dragon | 281 | 281 | 15.166 | 18.53 |

The final 30 FPS-requested capture path did not sustain 30 distinct captured frames per second despite actual render callbacks averaging 45–49 FPS. AVC, manually requested VP9 and raw JPEG readback trials did not improve this result (approximately 20.21, 21.39 and 6.90 FPS respectively). This is an observed recording-path limitation; it is not represented as a demonstrated 30 FPS video. Actual decoded frames were visually inspected, showing the stable pilot, early monument, visible bolts and terrain. The unrecorded hardware rendering benchmarks are reported separately.

Local evidence:
- `artifacts/v0.9.6.2/comparisons/` (four inspected 780×844 side-by-side HUD comparisons; baseline at left and final at right).
- `artifacts/v0.9.6.2/before/` (baseline videos, screenshots and telemetry).
- `artifacts/v0.9.6.2/release-30/` (final-code WebM videos, HUD screenshots, decoded PNG frames and telemetry).
- `artifacts/v0.9.6.2/video-analysis-before-release30.json` (decoded video counts).
- `artifacts/v0.9.6.2/release-avc/`, `release-manual/` and `frame-capture/` (additional capture experiments).
- `scripts/capture-v0962.mjs` and `scripts/analyze-v0962-video.mjs` reproduce source capture and decoded counting.

The owner retains final visual acceptance. No commercial art redesign, new campaign content or V0.9.7 implementation has started.

## Final simulation and automated verification

All six hundred continuous campaigns were rerun. Comparison of the complete records to V0.9.6.1 returned 600/600 identical, with zero differing records. The local characterization hash is unchanged. Local npm run quality passed and all 31 Playwright tests passed. The added geographic camera regression passed 10,045 samples. GitHub Actions Quality and E2E both passed on dffc93a, the implementation and evidence commit. Final synchronization of the documentation-only closure is checked against the remote ref. See docs/evidence/v0.9.6.2/campaign-parity.json.
