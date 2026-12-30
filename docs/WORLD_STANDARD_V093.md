# World generation standard — V0.9.3

The Wawel route follows the imported OSM pedestrian graph from Dżok through Smok Wawelski to Podzamcze. It is 580.318 m long; at 2.2 m/s, traversal takes 263.78 simulation seconds. No scaling to an authored duration is used. All 15 route lengths are recorded in route-lengths.json and checked against the source coordinates. Geodata provenance remains documented in the existing data-source records.

The near terrain uses high-frequency authored stone and grass textures classified from the orthophoto, with a distance blend to the aerial image. The continuous indexed pedestrian ribbon samples the triangulated NMT elevation. Building footprints are retained, and vegetation has deterministic instanced branch and crown detail. Later chapter terrain still uses simplified ground and requires further elevation and street-width reconstruction.

Reward models have category-dependent geometry and materials, with screen-space Polish descriptions positioned by choice lane and overlap rejection. The human pilot remains 1.7 m tall throughout Krakow. Reward effects do not change size. Long-range projectiles use a visible-range lifetime, swept collision and bounded range-dependent tolerance.

The capture-rate query parameter is available only in development builds, for accelerated visual traversal. Any capture with F9 enabled is a diagnostic traversal and does not establish combat balance or unaided completion.

## Verification
- Production build and all eight test suites passed, including source route length comparison and the 5–50 m collision checks.
- Chromium, forced SwiftShader, 390x844 and 430x932: no page errors in final visual checks. At 390x844 the final reward scene recorded 138 enemies, 86 draw calls, 1,015,756 triangles, p50 683.4 ms, p95 1416.7 ms, p99 2216.6 ms. These are software-rendered measurements and do not demonstrate acceptable phone performance.
- Full diagnostic traversal reached 580.318 m at 263.783 simulation seconds, using development captureRate=12 and F9. The video duration was 3:26.8. The separately recorded normal combat reached 58.08 m and acquired an upgraded pistol with 93 HP remaining.
- Visual evidence: artifacts/v0.9.3, including screenshots, route map, comparison and recordings. The opening route contains a sharp real bend; some distant threats and capsules are outside the camera at the first instant. Camera framing was improved while preserving geometry. Later chapter terrain, close-up mesh fidelity, hardware performance and later-sector terrain require additional validation.

Additional final verification: the entire first sector was subsequently completed without F9 or any health modification. Actual Chromium gameplay with development captureRate=12, pointer movement, NOVA, 47 HP, three lives, reinforced pistol, 580.318 m at 263.783 simulation seconds. No page errors. The unaided recording is under artifacts/v0.9.3/videos/unaided. Capture acceleration affects simulation steps per browser frame and is not a production feature.


Browser shot verification: six independently reset test scenarios on a straight mapped Wawel route section, with the target rendered before releasing the pause. All six scouts were shot down at initial distances 5, 10, 20, 30, 40 and 50 m. The 50 m target is visible in the screenshot. The development scenario hook is excluded from production builds. See shot-browser-results.json and shot-*m.png.

Selection uses separate skinned presentation meshes (KAI 13,944 source triangles, NOVA 14,232; seven exported animation clips each) and original portrait concept art. Camera obstruction checks raise the camera over mapped building footprints or terrain. Named chapter landmarks are attached to mapped footprints; arbitrary townhouse models in open areas have been removed.

The Wawel vegetation now uses fixed route-distance detail bands: branching multi-crown trees within 55 m, simplified trees through 125 m, and distant imagery beyond the band. Street lamp, bench, bin and bicycle parking meshes use instanced geometry and deterministic mapped placement. This reduces triangle workload without dynamic spawn or removal of objects close to the route.

## Measured route lengths

| Sector | OSM-derived local length (m) | Simulation length (m) | Travel time (s at 2.2 m/s) |
|---|---:|---:|---:|
| 1 Bulwar Czerwieński | 580.318 | 580.318 | 263.78 |
| 2 Smocza Jama | 283.094 | 283.094 | 128.68 |
| 3 Podzamcze | 194.064 | 194.064 | 88.21 |
| 4 Planty przy Wawelu | 121.660 | 121.660 | 55.30 |
| 5 Grodzka | 252.514 | 252.514 | 114.78 |
| 6 Plac Wszystkich Świętych | 222.280 | 222.280 | 101.04 |
| 7 Grodzka przy Rynku | 498.866 | 498.866 | 226.76 |
| 8 Rynek Główny | 343.421 | 343.421 | 156.10 |
| 9 Floriańska | 346.001 | 346.001 | 157.27 |
| 10 Barbakan | 69.326 | 69.326 | 31.51 |
| 11 Plac Matejki | 201.401 | 201.401 | 91.55 |
| 12 Warszawska | 109.073 | 109.073 | 49.58 |
| 13 Aleja 29 Listopada | 218.657 | 218.657 | 99.39 |
| 14 Prądnik Czerwony | 235.612 | 235.612 | 107.10 |
| 15 Wylot na Węgrzce | 329.862 | 329.862 | 149.94 |

The values are measured lengths of the imported local coordinate polylines, not independent cadastral surveys. Sector 1 uses the dedicated connected Wawel graph. Later sectors use the existing named-road extracts; the continuous geographic links between their end and start points still require validation.

## Final performance measurements
For 390×844, normal game speed, 140 active enemies, one player, 97 draw calls, approximately 373k triangles:
- Intel UHD Graphics 620 / ANGLE Direct3D11: p50 16.7 ms, p95 50.1 ms, p99 266.7 ms; startup 2.101 s; JS heap 86.4 MB.
- ANGLE SwiftShader: p50 366.6 ms, p95 1050.1 ms, p99 1349.9 ms; startup 5.305 s; JS heap 82.6 MB.
- Production output size: 21,252,492 bytes before HTTP compression. No mobile GPU was measured. Initial frame-time samples include startup and selection, so tail values should not be treated as steady-state GPU execution times. The desktop hardware result is evidence of a playable configuration, not a sustained mobile 60 FPS guarantee.

## Complete normal-speed hardware run
The hardware tactical recording completed the entire first sector at normal simulation speed, without F9, with three lives, 76.3 HP, armor level 1, two projectiles and a 30-point shield acquired. The endpoint was 580.318 m at 263.783 seconds; four successful enemy contacts and 19 missed attacks. No browser errors. The final rolling frame statistics were p50 16.7 ms, p95 33.4 ms and p99 50 ms, 146 draw calls, 254,169 triangles. A preceding normal-speed run using different inputs lost its first life at 267.997 m, demonstrating that completion depends on player choices and avoidance. This is a representative playthrough, not a population-wide balance study.

Evidence: artifacts/v0.9.3/videos/sector-1-real-time.webm, tactical-hardware-results.json, screenshots/tactical-264.png. The accelerated SwiftShader full-route recording is preserved separately. The production scenario controls are absent from the bundled JavaScript.
