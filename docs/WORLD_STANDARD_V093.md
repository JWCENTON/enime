# World generation standard — V0.9.3

The Wawel route follows the imported OSM pedestrian graph from Dżok through Smok Wawelski to Podzamcze. It is 580.318 m long; at 2.2 m/s, traversal takes 263.78 simulation seconds. No scaling to an authored duration is used. All 15 route lengths are recorded in route-lengths.json and checked against the source coordinates. Geodata provenance remains documented in the existing data-source records.

The near terrain uses high-frequency authored stone and grass textures classified from the orthophoto, with a distance blend to the aerial image. The continuous indexed pedestrian ribbon samples the triangulated NMT elevation. Building footprints are retained, and vegetation has deterministic instanced branch and crown detail. Later chapter terrain still uses simplified ground and requires further elevation and street-width reconstruction.

Reward models have category-dependent geometry and materials, with projected screen-space Polish descriptions and overlap rejection. The human pilot remains 1.7 m tall throughout Krakow. Reward effects do not change size. Long-range projectiles use a visible-range lifetime, swept collision and bounded range-dependent tolerance.

The capture-rate query parameter is available only in development builds, for accelerated visual traversal. Any capture with F9 enabled is a diagnostic traversal and does not establish combat balance or unaided completion.

## Verification
- Production build and all eight test suites passed, including source route length comparison and the 5–50 m collision checks.
- Chromium, forced SwiftShader, 390x844 and 430x932: no page errors in final visual checks. At 390x844 the final reward scene recorded 138 enemies, 86 draw calls, 1,015,756 triangles, p50 683.4 ms, p95 1416.7 ms, p99 2216.6 ms. These are software-rendered measurements and do not demonstrate acceptable phone performance.
- Full diagnostic traversal reached 580.318 m at 263.783 simulation seconds, using development captureRate=12 and F9. The video duration was 3:26.8. The separately recorded normal combat reached 58.08 m and acquired an upgraded pistol with 93 HP remaining.
- Visual evidence: artifacts/v0.9.3, including screenshots, route map, comparison and recordings. The opening route contains a sharp real bend; some distant threats and capsules are outside the camera at the first instant. Camera framing was improved while preserving geometry. Later chapter terrain, close-up mesh fidelity, full unassisted traversal and hardware performance require additional validation.
