# Changelog

## 0.9.9.5 — Shared campaign library

- Reuse the campaign scenery catalog, vegetation atlases, surface materials and vessel modules across Wawel and Aleja.
- Relocate Aleja reward and star windows; extend the six-second pulse once per additional collected star while active.
- Link both guardian escorts to the protected hull and support independent directional and one-hit pilot shields.

## 0.9.9.4 — Aleja vegetation 05

- Integrate the supplied tree and understory atlases as static alpha-tested batches with spatial LOD and shared texture ownership.
- Present the magnetic shield as a frontal curved field; preserve one-hit Wawel presentation and damage rules.
- Move Aleja pickups to straighter route windows; keep star plates aligned to local slope and separate the terrace overlap heights.

## 0.9.9.3 — HUSARZ 01

- Integrate package 04 pilot-specific weapons and fitted armor, four tree species with LOD, and graded Aleja entry.
- Detonate surviving frozen drones on pulse release, use a 100-point guardian shield, distinct shield/hull HUD and red hit flash.
- Allow chained replays while retaining the campaign checkpoint and direct entry into Krakow from the Poland map.

## 0.9.9.2 - Aleja Gwiazd package 03

- Integrate Bastion and Wing LOD sets, pilot-specific fitted plates, four revised pistols and the final-court skyline.
- Set Aleja scout/flanker/heavy durability to 10/15/50, schedule Bastion at 184 m, and add Zadlo shield (50) and hull (170) with a single escort pair.
- Show a projected pickup reminder after opening a reward and confirm the actual projectile multiplier upon collection.
- See `docs/V0992_RELEASE.md`.

## 0.9.9.1 - Aleja Gwiazd package 02

- Integrate Zadlo, laser-only guardian, four pistols, six reward icons, rear armor plates and baked court lighting.
- Extend the star freeze to six seconds, add visible reinforcement arrivals and cap active threats at 14.
- Retain previous save and Wawel behavior; see `docs/V0991_RELEASE.md`.

## 0.9.9 — Aleja Gwiazd

- Continue physically from Wawel along a 217.57 m riverside route through mapped and artistically graded terrain.
- Add reusable architectural modules, warm-to-blue-hour lighting, five optional star plates and a three-second drone freeze.
- Preserve the existing RAVEN guardian, checkpoint schema and Stage 1 behavior.
- See `docs/V099_RELEASE.md`.

## 0.9.8.10 — Wawel junction and five guardian lights

- Regenerate the masonry connector and remove the erroneous pitched roof on the narrow wall beside Baszta Sandomierska.
- Advance the Dragon encounter by 4.4 metres, retaining the existing fire timing and scenic kills.
- Resolve single direct impacts to five guardian weak points and flash their authored LED geometry red for 180 ms.
- See `docs/V09810_RELEASE.md`.

## 0.9.8.9 — Wawel finale and campaign UI

- Make the near tower roof visible and regenerate its closed hipped roof and wall cap.
- Render the authoritative guardian defeat and eye flash before the compact result.
- Correct replay exit, country map controls and saved pilot selection.
- See `docs/V0989_RELEASE.md`.

## 0.9.8.8 — Wawel visual polish and combat fairness

- Correct masonry junctions, roof normals, corner shading and distant lamp detail.
- Separate normal waves from the Dragon event and extend the guardian's first warning window.
- Clear the court's display terrain, vary background foliage and animate the river using active simulation time.
- See `docs/V0988_RELEASE.md` for evidence.

## 0.9.8.7 — Wawel masonry and approach polish

- Advance the Dragon event and camera cue by 5.5 m; keep three scenic kills and existing combat rules.
- End promenade railing before the guardian court and improve selected distant foliage.
- Regenerate the tower masonry GLB without overlapping exterior wall surfaces, filter penetrating plants, and use an offline river mask.
- Preserve the approved menu and gameplay; see `docs/V0987_RELEASE.md`.

## 0.9.8.6 — Wawel guardian rewards and presentation

- Final timed capsule rewards activate only when the guardian eye is accessible; earlier offers remain immediate.
- Extended the first ISKRA reaction window and advanced the Dragon flyby with wider separation.
- Original Crisp menu portraits use a shared lower alpha fade; revised left-arm blending and shield envelope.
- Updated promenade lighting, brick and stone materials, and vessel presentation. See `docs/V0986_RELEASE.md` for measured results and remaining acceptance gaps.

## 0.9.7 — Wawel vertical slice
- Stage 1 capped at 12 mechanical threats, ISKRA standard and armored guardian.
- Timed rewards and a checkpointed first-clear damage bonus.
- Original pilot and ISKRA models, atmospheric menu, Wawel building reconstruction, stone paving, foliage, river-bank rails and reward holograms.
- Poland-only campaign roadmap: 100 sectors, Warsaw finale. Other surveyed sectors retained.

## 0.9.6.2 — Camera stability, movement and projectile visibility
- Stable physical-reference combat camera, bounded landmark cue and obstacle recovery.
- Directional gait blending and responsive lateral input reversal.
- Terrain-clearance projectile rendering with unchanged XZ combat and depth testing.
- Automatic graphics selection; development benchmark profiles retained.
- Verification details in docs/ACTIVE_TASK.md and docs/PERFORMANCE.md.

## 0.9.6 — development milestone
- Owner final correction: XZ combat with footprint occlusion, directional leg animation without runtime IK, geographically positioned landmark camera cue, distinct floating rewards, and chapter weapon budget.
- Route validation, corrected Wawel reversal and independent smooth view orientation.
- Slope-aware world-space firing, measured projectile hulls, impact diagnostics and authored capsule durability.
- Session and campaign map controllers, independent pilot locomotion, guardian defeat gates and explicit endless arena.
- See docs/ACTIVE_TASK.md and docs/OPEN_BLOCKERS.md for verification and open acceptance work.

## 0.9.5 — development milestone
- Forward-only standard firing, explicit targeting modes and bounded aerial collision tolerance.
- Nine configurable drone archetypes, seven new original animated GLB hulls, physical sniper/carrier payloads, bounded heavy escort waves, and independent boss component presentation.
- Configurable shield durability, transparent capsule HUD and cracks, weapon synergies, optional medals and explicit recovery choices.
- Incremental sector preparation and budgeted resource destruction; measured performance, repeated balance simulations and browser regressions. Remaining acceptance gaps are tracked in docs/ACTIVE_TASK.md.

## 0.9.4
- Independent world coordinates for ordinary projectiles, drones, capsules and static geography; swept target and obstacle collision, and aim independent of locomotion.
- Deterministic encounter director distributed across the measured route and terrain-conforming contact shadows.
- Extracted rendering, asset ownership, input, HUD, clock, AI and persistence modules; validated legacy checkpoints and retained life consumption.
- Added strict TypeScript quality gates, coverage, dependency analysis, regression scenarios, browser profiling and reproducible capture scripts.
- Preserved the Krakow chapter and pilot identity; documented outstanding geographic transitions, route/building intersections and commercial-quality work.

## 0.8.1
- New Mech Ascension game loop, pilot selection, drone swarm, missile and energy upgrades.
- Seven new Blender GLB models, development preview controls, campaign checkpoints.
- Preserved V0.7 baseline.
## 0.8.3 - OSM-derived Wawel district, campaign route, physical height data and introductory camera transition.
## 0.8.4 - Level 1 one-shot scouts, one-neighbour splash, spatial-grid separation, pilot-specific armor/exoskeleton/mech GLBs, OSM polyline navigation and footprint collision checks.
## 0.8.5 - Explicit paired capsule rewards, independent weapon/armor/height progression, regional growth limits, version 2 checkpoints, camera bounding-box framing.
## 0.8.6 - Modular pilot armor, assembly animation, two visible weapon emitters, new drone geometry and pixel-based three-tier LOD, surface textures, contact shadows, layered combat effects, delayed scout tracking.
## 0.9.0 - Krakow chapter director, fifteen OSM-derived sectors, human-only progression, multipart bosses, campaign map and radio messages.
## 0.9.1 - Swept projectile hits, lane-specific vertical aiming, planned reward pairs, drone reposition/exit, separate firearm assembly and new humanoid models.
## 0.9.2 - Actual GUGiK orthoimagery and terrain elevations, connected OSM Dżok–Smok–Podzamcze route, geographic landmark meshes and mapped street objects.

## 0.9.3
- Measure travel and sector completion in metres along the original route.
- Replace close-range aerial imagery with tiled material detail and a continuous raised pedestrian mesh.
- Remove growth rewards and preserve fixed human height; use screen-space reward cards and category-specific geometry.
- Extend projectile targeting and lifetime to the visible battlefield, with swept hit and obstruction checks.
- Improve route-aware camera tracking, terrain-relative entity positions and drone LOD projection.
- Separate presentation-only skinned pilot models and original selection portrait concept art.
- Fixed route-distance vegetation LOD, detailed street furniture and named-feature landmark placement.
- Hardware WebGL profiling and complete first-sector gameplay recordings.

## 0.9.4.1
- Correct outdoor OSM route and continuous player collision; retain valid buildings.
- Further extract movement, combat, AI, weapon, reward, campaign and checkpoint responsibilities; restrict presentation state access.
- Sustained drone-population benchmarks and expanded regression/browser verification.

## V0.9.7.1 — Wawel composition and Dragon event
Refined geographically anchored architecture, foliage, promenade, warm sector lighting and Vistula surface. New camera comparisons and a configuration-driven once-per-attempt environmental flyby/fire event. See docs/V0971_WAWEL.md and artifacts/v0.9.7.1.

## V0.9.7.2 — Wawel combat correction
- Stage 1 retains the original route, measures HUD-aware visible warning and uses a locked late charge with deliberate dodge counterplay. Verified 37 HP persistence at all 14 boundaries.

## V0.9.8 — Authored playable Wawel and owner-approved assets
- Original geography retained as a surveyed reference; offline 500.52 m playable route, wider promenade, matching moved castle/wall collisions, authored terrain and event anchors.
- Exact eight-view pilot turntable, illustrated country and four Krakow campaign maps with real progression, supplied boulevard kit and retained physical Dragon event.

## V0.9.8.1

- Lazy mission preparation and instant pilot/map interaction.
- Authored 227.978 m Wawel promenade, shared stone rail and terrain profile, owner-supplied ISKRA laser behavior and weak-point guardian, escort waves, original Dragon alpha presentation and capsule parts.
- Resized PBR maps and contextual imagery, updated castle asset, deterministic regression coverage and real-time first-sector verification.

## V0.9.8.2

- Separate ballistic and movement obstacle eligibility, expose blocker diagnostics, verify eight reachable reward choices, replace ineffective full-health repair before visibility.
- Spherical reward protection, safe label strip and Dragon clearance; textured laser warnings, pulse and fade, independent guardian heading, elevated scout approach.
- Owner-supplied WalkFire models, right-hand weapon attachment and measured shared muzzle, compact startup and portrait gradient.
- Selected Stage1 scenery, final tower and continuous paved approach, extend stone rail along the finale.

## V0.9.8.3
- Shared ISKRA engagement altitude and distant point presentation.
- Relocated Wawel reward pairs; 128 physical reaction/position/firing-phase trials.
- Stable lateral walk cadence and preserved directional control.
- Unified checkpoint resume, clean menu overlay lifetime and critical startup CSS.
- Shared capsule glow, open-mouth Dragon telegraph, narrower flame and aligned promenade rails.
- Raw frame timing and deferred next-sector preparation at Wawel completion.

## 0.9.8.4 — Golden Hour

- Integrated named Wawel, promenade, vegetation, terrace and combat effects modules from six approved asset packs.
- Added isolated completed-sector replay and persistent first-choice modal tutorial.
- Shared scout arrival gate, separated guardian armor/eye feedback, one-hit shield HUD and reserved physical Dragon formation.
- Added actual zero-metre loading frame, terrain-conforming court and reproducible verification scripts.

## V0.9.8.5

- Shared Wawel entry illustration with production skip, paused simulation and fade.
- Campaign-authoritative replay map and direct restore of the suspended or persisted campaign.
- Three authored reward pairs, off-axis initial scout, visible Dragon laser salvo and relocated final court.
- Named Wawel modules, façade details, ground lighting and vegetation improvements; constant shield envelope and revised left-arm gait.
