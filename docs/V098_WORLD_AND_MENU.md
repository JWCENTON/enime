# V0.9.8 — Authored Wawel stage and approved presentation assets

## Data and scope

Owner-approved LOCAL_TASK.md was read from ENIME-Bulwary-01.zip and its extracted copy. The follow-up scope authorizes exact owner-provided menu and campaign-map assets. The workspace scan found 28 files in references, including the extracted contents of the only ZIP present. The four named pilot/map/Dragon archives are absent. The two Crisp HTML files contain 8 PNG frames each; Krakow-15 HTML includes all five approved map backgrounds and the complete route-ID JSON. Exact binary payloads are exported with SHA-256 provenance, without importing the demonstration JavaScript. The older map HTML is an archival visual reference. The Dragon video was opened and decoded for visual comparison; the separate transparent frames and manifest were unavailable.

## Offline playable geometry

Source OSM and NMT are preserved. tools/geography/generate-playable-wawel.mjs generates the variant from source geometry, removing redundant sections at the start, near the Dragon and at the final approach while keeping the source start/end points. Measured route length changed from 576.0478617567526 to 500.51529208042786 metres. The variant is not a survey record. The first path is artistically widened to 6.8 m. Camera and world-space combat retain their previous contract.

The castle group retains the 33 existing mapped building footprints, with rigid rotation -30 degrees around local (-50,-100), translation (10,-12,30) metres. Local terrain values are blended offline from the transformed elevations and untouched source terrain outside the building zone; 1799 grid samples differ. The original source NMT remains intact. 280 mapped wall segments survive the same transform and have matching physical footprints. 30 obstructing or close-to-Dragon wall segments are omitted in the playable art variant; source wall data remains available. The Dragon is relocated about 3.4 metres from its original point to preserve the clear flame space. It remains a three-dimensional statue. The event triggers around 178.2 m and fires for two seconds. The generic runtime schedules the three approaching drones using independent world-space movement.

The path regression verifies both source endpoints, no self intersections, all three lanes at 0.5 m intervals, no water/solid collision, and collision of rendered retaining walls. Camera regression covers 9855 legal samples across 15 sectors. Three seeded Dragon regressions still defeat three physical drones. The new stage-one characterization digest is an intentional geometry change; V0.9.7.2 digest is preserved in docs/behavior-baseline-v0972.json, and sectors 2–16 remain byte-for-byte identical in the isolated simulation regression.

Both the original and new strict route audits identify the same 14 existing geographic boundary gaps (19.9–2465.9 m); there are no individual route issues. This was not suppressed. Remaining Krakow routes are outside the approved geometry-edit scope. The existing logical transition tests remain the runtime continuity check. Actual map positions and authored route IDs remain distinct from world-space placement.

## Art assets and presentation

108 offline placements in the first 150 m: 23 lamps, 14 benches, 12 bins and 59 rail segments. Original kit geometry is instanced by kind and 24 m chunk, distant meshes use the supplied low-detail GLBs with 12% hysteresis and 36 m threshold. No per-lamp dynamic light or shadow map. Existing procedural props are kept where the new kit has no replacement and excluded from the play corridor. The candidate asset comparison favored the supplied kit for near benches, bins, lights and railings. The castle GLB is regenerated from the previous original Blender reconstruction without the wall segments, which now share render/collision data. The Vistula surface uses a low-cost varying normal and Fresnel-like sky contribution; full physical environment reflections are still future art work.

PilotTurntable uses exact eight angles per pilot, pointer drag and keyboard buttons, with separate visual identity and the independent gameplay rigs. The illustrated campaign map uses only authentic route IDs, the existing campaign registry, actual HP/lives and current checkpoint/sector status. Locked cities and completed sectors are informational; only the currently available real sector is activated. No demo-completion logic. The menu-to-map-to-game and checkpoint reload test exercises the actual application.

## Evidence

- artifacts/v0.9.8/route-comparison.png and .svg (source/variant geographic diagram).
- artifacts/v0.9.8/screenshots (actual menu, country, four Krakow areas, first sector, Dragon, before/after and transition/resume).
- artifacts/v0.9.8/videos (normal-speed real gameplay).
- docs/evidence/v0.9.8 (reference inventory, audits, asset and landmark information).
- Original-source contract remains metric; the art variant clearly departs from source positions and lengths.
- No physical mobile device was available for validation; desktop portrait GPU measurements are explicitly separated from mobile performance.
- Professional art acceptance remains owner-controlled. The architecture and detailing of the Wawel skyline, shoreline, foliage and realistic atmospheric rendering still differ from the approved illustrated benchmark.

## Final gameplay and measurement evidence

The normal-speed sector recording reaches completion after 244.0167 simulation seconds and 244.6652 elapsed recording seconds, with 100 HP, three lives and three Dragon eliminations. The recorded active event spans 2.0 seconds; the actual video was decoded at twelve timestamps including the fire sequence. Character occupancy median was 11.25% (range 10.33–11.68%). The flow screenshots show completion of sector 1, active sector 2, actual transition and resume after browser reload. The video precedes the final continuous-cloud shader adjustment.

Three sustained 60-second runs each recorded 3601 frames at 60.00 FPS; p95/p99 were 16.8/16.8 ms, maximum 18.2–21.8 ms. The staged transition reached 33.3 ms maximum. Full configuration, raw paths and limitations are in PERFORMANCE.md and evidence/v0.9.8/performance-summary.json. The cold development context reached the start button in 2.569 seconds. Assets, source reconstructions and approved images remain independently versioned.

Visual iteration after video review removed discrete cloud seams using a continuous analytic field, corrected generic facade/roof elevations on sloping terrain, and exported a cathedral-only legacy landmark variant. The previous survey GLB contained independently named window meshes left visible after its parent building meshes were hidden; the new offline subset eliminates the orphan windows and duplicate castle assets. The captured 480 m view confirms the correction. The initial local and remote browser runs detected an obsolete route-end assertion waiting for 569 m. The revised test traverses the actual 292.8 m equivalent of the former 337 m and the final 490–498 m approach; its isolated rerun passed. The previous full run had 32/33 passing before that correction.

| Geographic observation | Playable route distance | Frame / evidence | Visibility assessment |
|---|---:|---|---|
| Dżok start area | 0 m | screenshots/route-0.png | Riverside promenade; the monument itself is not clearly identifiable. |
| Bulwar Czerwieński | 50–150 m | screenshots/route-50.png, route-100.png, route-150.png | River at the left; castle tower enters from the right, but the complete roofline remains outside the portrait frame. |
| Dragon / cave landmark | 178.2 m trigger; 169.2–211.2 m camera cue | videos/decoded-82.4.png, screenshots/route-185.png | Statue and flame are simultaneously visible during the attack; cue spans about 19 s of movement, while actual flame lasts 2 s. |
| Podzamcze endpoint | 500.515 m | screenshots/route-480.png, flow-sector-2.png | Authored endpoint approach and logical sector transition verified. Adjacent geographic connection remains an audit gap. |

World coordinates of the sampled points are preserved in `evidence/v0.9.8/landmark-positions.json`. Planty is a subsequent sector; no distinct Planty entry is fabricated inside the Wawel mission. The remaining sector map identifiers correspond to the real campaign registry, but their existing disconnected geographic boundaries and individual visual landmark observation intervals have not been independently re-authored.

Final released-code recording: `artifacts/v0.9.8/videos/wawel-release-real-time.webm`, 245.022 s elapsed, 244.017 simulation seconds, 9,739 frame callbacks (39.75/s during capture), 100 HP, three lives, three physical Dragon kills, no JavaScript errors. The recorded active event lasted 1.9999 seconds. Decoded actual frames at 2, 35, 82.4 and 240 seconds confirm the sky correction and the physical fire event. See `evidence/v0.9.8/full-sector-release.json`. The final menu/map checkpoint flow is recorded in separate screenshot evidence. The unrecorded final-code benchmark had a significant machine-state slowdown; all raw runs and the clean retest are reported in PERFORMANCE.md.

Final verification: `npm run quality` succeeded and all 33 Playwright scenarios passed on the final source, including all 14 logical boundaries. GitHub Actions Quality and E2E both succeeded for source commit a66599cb2008edc564238edb222c118ead2bed59 (run 52602089938). Three clean final-code sustained repetitions after restarting Vite reached 60.00 FPS with p99 16.8 ms; the earlier 25.58 FPS post-capture run remains in the raw evidence. The final cold context reached ready in 2.817 s. Full visual comparisons: `artifacts/v0.9.8/screenshots/comparison-menu.png`, `comparison-wawel.png` and `comparison-dragon.png`. The approved artwork comparison makes the remaining environment and statue art differences explicit.
