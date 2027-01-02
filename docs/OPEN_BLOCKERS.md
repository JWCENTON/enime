# Open blockers and limitations
No known blocker prevents local development. The game uses existing Krakow geography and does not expand the chapter. True continuous geography between all later sector boundaries, complex building gates, detailed muzzle skeletal calibration, additional mobile-device measurements and production visual acceptance remain outstanding. Review measured pacing and gameplay evidence before release. The hardware desktop and SwiftShader benchmarks are not phone measurements.

- Historical V0.9.4 finding (resolved for surface gameplay in V0.9.4.1): footprint 295376289 intersected the old path from roughly 347 to 355 m, and footprint 85151350 intersected its endpoint near 580 m.
- Later sectors use independent local route frames and flat terrain where elevation data is unavailable. Equipment, pilot and lives transition successfully; seamless geographically continuous streaming across all boundaries is still unverified.
- Render-derived visibility is an intentional fairness input. Headless simulation supplies deterministic semantic visibility; it does not verify every screen occlusion.
- Physical-device performance, full chapter campaign balancing and commercial visual approval remain outstanding.

## V0.9.4.1 resolution

The old first-sector route/building intersections are closed for surface gameplay. The verified OSM underground stair/cave is bypassed and the mislocated cathedral endpoint is replaced with the real street entry. No footprint was removed. All 15 centerlines pass continuous movement regression. Interior tunnel reconstruction would require licensed measured passage geometry and elevation; it is outside this surface correction. See GEOGRAPHIC_COLLISION_REVIEW.md.

Remaining: full state encapsulation, complexity warnings, mobile hardware validation, larger crowd performance, continuous geographic streaming between sectors and commercial graphics approval. No known technical blocker prevents local development or GitHub synchronization.

The final load tests expose significant 1% lows above 25 drones at DPR 1 and a 750 ms frame during sector transition. Profile caps at native/high-DPR displays require physical-device validation. These are measured performance acceptance gaps; the benchmark tooling and raw evidence are complete.

## V0.9.5 current acceptance gaps

Forward-only default aiming is verified. Full chapter balance is not accepted: initial 9000-run matrix exposes a severe early difficulty spike, and the most recent tuning sample reaches sector 5 but never completes the chapter. Distinct full Blender models and natural character animation improvements remain pending; instanced mechanical variants are currently used. Boss arena surroundings at surveyed route endpoints require further visual treatment. Staged scene attachment is fast, but full transition frame time, resource retention and absolute geography continuity still need verification.

The latest adaptive diagnostic completes the chapter twice without consuming a life after heavy escort and early recovery adjustments. This removes the previously observed hard block at sector 5 for those seeds; the required final six-strategy statistical series remains the acceptance gate.

Final statistical series has completed (27000 isolated runs over three tuning iterations and final 60 continuous attempts), including source attribution. Advanced/aggressive cleared 10/10 each; beginner completion and strategy parity remain below desired levels. Final transition max 150.1 ms remains above 100 ms. These are measured acceptance gaps, not filesystem/network blockers. See BALANCE_REPORT.md and PERFORMANCE.md.

## V0.9.6 remaining geographic and visual gaps

All fifteen route interiors pass the current validator after correcting the exact Wawel reversal. Fourteen separate geographic endpoints remain; 12 network connectors were found but require terrain, building and rendering verification. No connected pedestrian path was found in the local source extracts between sectors 12–13 and 14–15. The strict route audit intentionally reports a failure. The first recorded unassisted run ended at 387.163 m; it is failure evidence, not proof of full completion. The original rigs lack ankle bones; full foot IK requires a rig extension. Distinct guardian hull variants and weapon telegraphs require visual acceptance. See ACTIVE_TASK.md for ongoing validation.

Supplemental OSM coverage is now available for both previously missing network connections. Clearance-filtered audit found 12 of 14 connector paths that avoid all full footprints. The two unresolved architectural obstacles are Brama Floriańska (OSM 39357538, real city gate) and an elevated roof (OSM 365404293, layer 1). Passage clearances must be validated before enabling the continuous connector routes. The first-level route itself and all 15 active route interiors pass swept collision checks.

## Owner XZ correction acceptance

The requested arcade XZ collision rule and terrain transparency are verified. Projected ellipses remain an approximation of the individual model silhouettes; some scaled guardian variants still reuse heavy-class extent configuration. A separate exact mesh footprint calibration remains valuable. The user explicitly superseded runtime IK with lightweight directional animation. The landmark cue temporarily zooms out to show the original position of the Dragon, whose closest distance from the playable path is 13.647 m. The existing model remains provisional art. Route connector activation requires verified passage clearance and integration of the additional physical travel distances; the 14 staged scene transitions work but are not geographically continuous.

The initial 60-run XZ sample and 600-run chapter-limited sample still show very strong weapon-focused scripted strategies. The chapter budget reduces late nominal DPS from 1275.46 to 393.66 without removing previous purchases. Defense-only and beginner strategies reach sectors 5 and 7 respectively, while balanced/aggressive/advanced achieve 99/100/100 chapter wins. Further skill/reward/encounter tuning is required for the proposed balance targets. The audit reproduced an unavailable rate reward after reaching the chapter cap during a sector; this has been corrected by reserving capped upgrade opportunities at sector planning, and the exhaustive prior-choice regression passes. A complete separate 600-run final campaign batch on that correction has the same headline balance results. GPU and physical-device performance targets remain open: final isolated 200-drone average 44.75 FPS, 1% low 21.86 FPS, transition max 216.6 ms. No GitHub synchronization or build blocker remains.

## V0.9.6.1 candidate

All previous gameplay and geographical acceptance gaps are deliberately preserved by this behavior-only refactoring release. The remaining performance investigation concerns the sector transition compositor/GPU hitch, not synchronous WorldManager.switch duration alone. Chromium tracing isolated an approximately 207 ms GPU raster flush in a separate traced run. The shipping candidate keeps early asynchronous geometry upload, frustum-independent staging and a WebGL2 fence. Art direction, balance changes and new cities remain out of scope for this release. Final measured results and evidence are pending in ACTIVE_TASK.md.

Final candidate benchmark 183.3 ms maximum transition frame; 100 ms remains unmet on Intel UHD 620 with the tested Chromium GPU path. No regression in the actual deterministic campaign is expected; full parity is being checked independently. The final Node type audit has 201 and 36 diagnostics for the two optional strictness flags, respectively. Version V0.9.7 remains outside this release.

## V0.9.6.2 presentation limitations

The ruin/landmark art and geographic/visual acceptance remain separate owner decisions. The new Dragon cue is visible for 7.77 seconds in the reference-frustum test. The requested recording minimum of 30 distinct captured FPS was not sustained by the tested MediaRecorder codecs/manual-frame or raw readback paths on this workstation, even when ordinary unrecorded rendering ran near 60 FPS. The four final video files and decoded pixel counts are preserved. The final benchmark matrix includes a substantial inconsistent slowdown relative to the earlier clean runs; there is no verified physical phone result. The final transition maximum is 333.3 ms, exceeding the earlier 100 ms target. See PRESENTATION_V0962.md and PERFORMANCE.md.

## V0.9.7 visual acceptance
The Stage 1 implementation has an actual original animated four-rotor drone, separate pilot previews, PBR terrain and mapped building reconstruction. The artistic benchmark remains materially higher than the current procedural real-time stylization. The reference shows a wider promenade and different composition than the surveyed pedestrian route. Physical mobile GPU verification, art refinement and owner acceptance remain open. No new regions were generated.

V0.9.7.1: commercial visual acceptance remains with the owner. Real mapped landmark visibility is limited by the terrain and narrow portrait framing. Physically based reflection capture, fully surveyed architectural heights and more realistic vegetation/facade art remain future art tasks. Device-level mobile FPS is not certified.

## V0.9.8
Four named ZIPs were absent from the reference inventory. Exact approved pilot and map imagery was recoverable from supplied HTML; transparent Dragon frames and their manifest were not. The 3D statue and physical event remain active. Both source and playable strict geographical audits retain 14 pre-existing chapter-boundary gaps. The owner-approved first-sector variant passes internal route and collision validation. Physical mobile measurements and commercial environment-art acceptance remain open. The next release is outside scope.

## V0.9.8.1 remaining checks

- Strict geographic inter-sector continuity still reports fourteen gaps; the Wawel endpoint change is approved, but the boundary gap is not eliminated.
- Physical-device mobile FPS and memory are unverified.
- Legacy non-Wawel missile-capable archetypes still require laser conversion. Pooled glass shards and a dimming retirement visual are now implemented and covered by an integration test.
- Visual acceptance remains with the owner. The supplied Wawel modules were compared; the mapped castle and animated river were retained and selected stone rail, vegetation and spire modules integrated.

## V0.9.8.2

Open: strict geographical sector gaps, physical-phone measurements, intermittent workstation slowdown and transition/preparation long frames, incremental transfer budget, exact animation-phase muzzle agreement, remaining fine environment details (including baked lamp glow and additional shoreline modules). Owner visual acceptance is pending. See `V0982_RELEASE.md` for actual evidence.

## V0.9.8.3
Wawel active combat no longer prepares the next sector concurrently; completion may wait for the next scene. The owner recording was not available locally. Corrected actual and staged recordings show the former multi-hundred-ms late preparation stalls removed from active combat, but the 50 ms maximum is missed in some cold/recorded cases. The commercial art benchmark, physical phone checks, geographical boundary gaps and restart-sensitive performance remain open. See V0983_RELEASE.md.

## V0.9.8.4

The named owner video was unavailable. The authored Golden Hour scenery is still below the reference in distant architecture, reflections and terrain joins. Stairs were omitted from the sloped terrace to protect movement. Physical-phone verification and actual GPU memory bytes remain open. See V0984_RELEASE.md for measured performance and test deviations.

## V0.9.8.5

The exact owner recording at 13:47 (3:41) was not located by filename. The prior baseline captures and supplied references are available. Commercial art acceptance, physical-phone measurements and inherited inter-sector geographic gaps remain open; see V0985_RELEASE.md. These do not prevent local development.

## V0.9.8.6

The named owner recording could not be inspected locally. Recreated normal-speed recordings confirm both reward timers, the event kills and changes in shield/arm presentation. Exact source flicker remains unresolved. Sustained hardware measurements were degraded in the initial four runs; after restarting Vite the subsequent five runs recovered to 60 FPS. The intermittent degraded state and the isolated first-reward long frame remain open. Physical-phone evidence, simplified walls and distant shore, inherited geography gaps and owner visual approval remain open.

## V0.9.8.7

The owner 17:08 video was unavailable locally. Recreated captures and source analysis identify and correct the overlapping exterior masonry, plant penetration and terrain-grid shoreline teeth. The normal-speed video verifies the earlier event and court approach, but the original reference art still exceeds the live scene's detail. Physical-phone verification and the isolated first-reward long frame remain open. No new geographical regions were introduced.

## V0.9.8.8

Wawel's dark masonry corner, inverted open-roof normals and court terrain intrusions were addressed and checked in actual portrait screenshots. The hardware desktop target is met in a sustained 12-drone run. Remaining visual fidelity, distant geography, and physical-device profiling remain owner acceptance items. See `V0988_RELEASE.md`.

## V0.9.8.9

The near tower has a closed roof and an appropriate capped connector; the final visual model is artistically reduced relative to the source measurement. Distant landscape, facade fidelity and actual phone hardware measurement remain acceptance limitations. The guardian preparation stall was addressed and verified in a real full-sector recording. See `V0989_RELEASE.md`.

## V0.9.9

Remaining limitations: the painted Aleja reference has richer glazing, reflected lighting, foliage and skyline than the actual scene. The plaza is still architecturally sparse. Thirteen legacy geographic boundary gaps remain outside this release; physical mobile performance and exact GPU memory remain unverified. Fresh production loading is 22.77 MB for Stage 2 after asset selection optimization, exceeding the historical 15 MB target. The measured hardware frame-time spikes still require investigation.

## V0.9.9.1

Aleja visual art still has simplified distant facades, foliage/horizon and glass reflections compared with the owner reference. Fresh production loading increased to 23.56 MB (3.51% above V0.9.9); long rendering spikes persist on Intel UHD 620 despite p99 near 16.8 ms. Physical-phone and GPU byte-level memory measurements remain unverified. Inherited thirteen geographic boundary gaps are outside this release.

## V0.9.9.2

The package integration has no known blocking gameplay defect from the completed deterministic trials and two real-time browser runs. The visual benchmark remains subject to owner approval. Actual phone hardware measurements are unavailable; desktop results include intermittent long frames. Distant landscape and facade quality remain less detailed than the owner art. The final browser suite and synchronized CI result are tracked in release evidence and the delivery report.

Final-code repeat benchmarks showed substantial host-load sensitivity during OneDrive synchronization, with 18–34 FPS despite the earlier 58.85–59.23 FPS quiet run. A repeat outside the synchronized directory did not restore quiet-host performance. A later repeat after the measured sync load subsided recovered to 58.87/58.15 FPS. Long frames and performance under system contention remain unresolved; further isolated physical-phone measurements remain necessary for performance acceptance.

## V0.9.9.3

No implementation blocker was identified in the verified HUSARZ 01 paths. Commercial visual acceptance and physical-phone performance remain pending. The 60 FPS average target was narrowly missed on desktop and isolated long frames persist. Distant landscape, foliage and architecture are less detailed than the supplied reference art.
