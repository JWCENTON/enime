# ENIME project instructions

Owner language: Polish. Source and technical documentation: English.

Permanent direction: ENIME — MECH ASCENSION, original science-fiction evolution shooter. One pilot (Kai or Nova), robotic enemies, gradually earned equipment and mech transformations, 100 planned Polish campaign sectors plus optional survival, three persistent campaign lives. Threats must originate in the visible forward hemisphere, remain observable before damage, and disengage after passing the player. Preserve the V0.7 military baseline under artifacts/baseline-v0.7. Use original assets and Blender scripts. Do not publish, purchase or introduce third-party protected assets. Verify builds and actual gameplay before claiming completion.
World direction: Krakow Wawel through Poland only, 100 planned sectors ending in Warsaw, year 2087. Fictional NEXUS machine invasion. One world unit equals one metre; preserve physical evolution scale and geodata provenance.
Chapter 1: the 15 Krakow sectors in src/krakow.ts are authoritative. Human pilot only, maximum height 2 m through Krakow. Bosses must be defeated physically before sector completion.

World generation standard (V0.9.3): geographic route distance in metres drives travel and completion; preserve mapped footprints, open areas, landmarks and river. Use deterministic procedural detail and near-camera material textures; orthophotos are context, not close-range surface art. Human height is fixed at 1.7 m. No growth rewards. Weapon and armor upgrades remain independent. Rewards use physical 3D representations and readable Polish screen-space labels.

## Permanent engineering standards (V0.9.4)

Apply SOLID, Clean Code, DRY, KISS, YAGNI, object-oriented and component-based design, encapsulation, abstraction, separation of concerns, composition over inheritance and dependency inversion. Prefer explicit state ownership, deterministic fixed-step simulation, maintainability, testability and extensibility. Use pure functions for calculations and meaningful classes for state and lifecycle. Avoid unnecessary patterns, inheritance, frameworks and speculative abstractions.

Use strict TypeScript and typed interfaces. Avoid explicit any, implicit any, unexplained constants, minified source, uncontrolled mutable global state, circular dependencies, duplicated gameplay rules, dead code and silently swallowed exceptions. Prefer immutable configuration, descriptive English identifiers, clear error handling, resource ownership and disposal. Document the reasons for complex behaviour. Review source lines near 100 characters, functions near 50 lines, classes near 300 lines and files near 500 lines. Justify exceptions by architecture or measured performance. Generated data is excluded. Split responsibilities by behaviour, not merely by moving oversized functions.

Simulation is independent of Three.js, DOM, WebGL, camera and storage. Geographic route distance controls player progress; independent world-space entities never follow road curvature. Maintain fixed-step deterministic tests, regression protection, save compatibility and verified build evidence. Work on develop with focused commits, no force push or changes to main.

When the owner explicitly requests implementation, begin execution immediately. Do not terminate the turn with an acknowledgement, implementation plan or unchanged status report. Continue until the approved work is completed or a concrete blocker prevents further authorized progress.

## Active release continuity

Read `docs/ACTIVE_TASK.md` after context compaction and before resuming an active release. Preserve all earlier approved requirements and update the checklist after each completed and verified phase. Continue subsequent phases without waiting for another owner instruction. Report the exact technical blocker, failed command, error and attempted recovery if no further authorized progress is possible; continue independent work whenever possible.

## Geographic route validation

Validate every newly generated or edited geographic route with RouteValidator before replacing the active dataset. Record exact backtracks, duplicate nodes, suspicious turns, abrupt heading discontinuities, swept building intersections and geographic boundary gaps. Preserve genuine OSM turns and measured distances. A candidate route must not be presented as playable until collision and continuity checks pass.

## Behavioral parity

Architecture-only releases must preserve gameplay values, random consumption, event ordering, save schema and observable outcomes. Characterize before refactoring, compare individual seeded results, enforce module boundaries and document independent defects separately. Single source of truth for rules; use composition and pure calculations where appropriate.

## Domain capability boundary (V0.9.6.1)

Simulation state mutation belongs to domain mechanisms. Scenario staging, forced rewards, synthetic spawns, arbitrary sector resets and random-stream access are available only through an explicitly injected test/development capability. Keep immutable cached equipment snapshots and typed readonly moving-entity views. The quality gate must reject ESLint warnings and compile the domain without DOM types.

## Combat presentation stability (V0.9.6.2)

Use a fixed physical reference for camera framing. Never resize the combat camera from animated model bounds. Treat terrain clearance for projectiles as presentation-only; preserve XZ collision and launch velocity. Keep technical quality profiles available to development benchmarks, and select the player-facing graphics profile automatically.

## V0.9.7 owner art and gameplay direction

The Stage 1 vertical slice is governed by references/ENIME-01-Menu-KAI-NOVA.png, ENIME-02-Rozgrywka-Wawel.png and ENIME-03-ISKRA-Wawel.png. Scope is Wawel only; preserve existing sectors and saves. ISKRA crowd cap 12; one-hit shield and timed weapon rewards; exclusive first-clear +5% damage. The planned story ends in Warsaw. Keep original assets, explicit licensing and the stable camera/XZ combat contract.

## V0.9.7.1
Preserve accepted gameplay models, controls and XZ physics. Environment event definitions are route-keyed and should use the existing independent world-coordinate simulation, bounded threat population, resource ownership and read-only presentation. The V0.9.7.2 owner corrections are roadmap items until explicitly activated.

## V0.9.8 playable geography policy
Preserve original OSM/NMT data and provenance. The approved offline playable variant may artistically reposition coherent structures and straighten redundant loops for readable gameplay, with matching collision and rendering transforms. Keep metric scale and landmark order; validate candidate route and document divergences. Use pre-existing approved reference assets where available; production must not depend on references.

## V0.9.8.1 approved Wawel direction

The real geography remains the design foundation. Owner-approved artistic route shortening and landmark placement are allowed for gameplay and visibility. Preserve the source data, document the playable variant and validate its internal geometry. Wawel ISKRA variants use explicit visible laser warnings and shared eye/socket anchors. The armored guardian only accepts direct frontal eye damage. Keep the existing event system and use the exact approved Dragon and capsule assets. Production assets remain independent of references.

## V0.9.8.2 owner corrections

Movement-only props such as low promenade railings must not block ballistic XZ shots. Use the shared footprint eligibility and earliest collision rule, retain physical player/drone obstacles, and preserve the original launch vector. Plan reward offers at sector entry using known checkpoint HP; verify both options with ordinary weapon and legal steering. For the Wawel pilot, use the authored WalkFire grip and position-derived gait. Guardian rendering and collision must share the authoritative heading independent from velocity. Maintain readable, locked laser warnings and one damage decision, with no Wawel missile payload. Production art uses the owner-approved assets and preserves source geography.

## V0.9.8.3 owner corrections

Wawel ISKRA recognizability and direct/splash/laser eligibility share the same world-altitude predicate. High approach drones use distant point presentation. Reserve a visible reward decision window, including reaction, lateral movement, worst first-shot delay and projectile travel, without modifying ordinary weapon aim or capsule HP. Keep resume validity in one checkpoint policy and clear world overlays on exit. Do not prepare heavyweight next-sector resources during the Wawel reward-to-Dragon fight. Record raw rAF intervals independently of fixed-step simulation. Preserve the existing open-mouth Dragon image, physical fire event, and offline geometry provenance.

## V0.9.8.4 Golden Hour

Use named modules from the approved Golden Hour libraries, not their complete workshop scenes. Keep replay sessions isolated from campaign saves. Wawel arrival presentation and collision eligibility share an explicit timer; the reserved Dragon formation is excluded from all player combat resolution until the environmental event resolves it. Distinguish shield consumption, guardian armor contact and actual eye damage. Preserve the physical route, stable camera, accepted controls and offline asset provenance.

## V0.9.8.5 sector entry and replay

Sector entry presentation is shared by new missions and Wawel replay. It gates fixed-step simulation until both the scene and the skippable presentation are ready. Active campaign map state comes from the suspended campaign or saved checkpoint, never the historic battle. The authored Wawel route extension uses the already sampled promenade profile, keeps source geography and has a validated open terrace foundation. Scenic drone laser effects cannot damage the pilot. Preserve original art and independent XZ combat.

## V0.9.8.6 owner menu correction

Use the exact original V0.9.8.5 Crisp pilot images for all eight angles per pilot. The accepted mid-thigh framing uses a shared CSS alpha gradient over the bottom 24% of the image element. Do not modify the source images, generate replacement models or render a 3D menu scene. The final guardian reward activation policy lives in the simulation and its countdown starts only once the visible guardian has a reachable frontal shot lane.

## V0.9.8.7 Wawel polish

Keep the final court dimensions and terminal route frame shared by geometry and promenade collisions. The earlier Wawel Dragon event is configured at 190.5 m, with physical damage owned by the existing environment event. Preserve original geographic inputs and the offline river mask provenance. Masonry bands must use non-overlapping exterior surfaces. Decorative foliage must not intersect mapped structures; retain bounded scene detail and the accepted Crisp menu.

## V0.9.9 Aleja Gwiazd

Stage 2 uses the same metric origin as Wawel and starts at its exact endpoint. Preserve route ID krk-02, the original checkpoint schema, existing RAVEN guardian and approved Stage 1 behavior. Five route-keyed stars permit an optional three-second freeze after any three are collected. Only ordinary eligible drones are suspended, including attack eligibility; player firing continues and the freeze grants no immunity from unrelated threats. The sector can be cleared without stars. Use shared world, rendering and asset components and offline generation; the reference image is design guidance, not a runtime texture.

## V0.9.9.1

Stage 2 supersedes the earlier three-second pulse: any three plates activate six seconds and one visible approaching reinforcement group after 0.35 s; a separate five-drone formation is scheduled at 124 m. Cap 14. Do not grant contact damage during suspension; arrival presentation gates damage eligibility. Zadlo replaces RAVEN in krk-02 only, using authored alternating laser ports and no missiles. Stage 2 uses the supplied reward and pistol variants and the existing rig/armor-kit modules, with first rear V plates at the first physical armor upgrade. Keep Stage 1 and other sectors unchanged. The court bake is reproduced offline and owned by the sector renderer.

## V0.9.9.2 Aleja production direction

Preserve Stage 1 and existing campaign saves. Aleja uses owner-supplied Wing and Bastion LODs, pilot-specific fitted armor, revised pistols and skyline. Standard shots remain forward-only. A guardian shield absorbs the entire breaking shot and prevents indirect hull damage; one escort pair follows shield collapse. Opening a reward never grants equipment until physical pickup. Present the pickup instruction and confirmed effect from simulation state.

## V0.9.9.3 — HUSARZ 01 Aleja direction

Preserve Wawel, accepted menus and checkpoints. Use the owner-supplied HUSARZ pilot-specific fitted kits and weapons, instanced tree library and gradual court/promenade join. Shielded Zadlo has 100 shield HP and 170 hull HP; LED flash follows the simulation hit event. Surviving suspended drones resolve once through the common death lifecycle when the six-second pulse expires. The map permits direct Krakow entry and completed-sector replay chains while retaining the original campaign state. No Stage 3 development.

## V0.9.9.4 Aleja vegetation and collection direction

Use the exact owner package 05 atlases with shared AssetManager lifetime and static spatial batches. Keep near-camera authored tree geometry, matching far silhouettes, and stable cutout orientation. No vegetation or geometry changes in Wawel. The Stage 2 magnetic shield is a directional visual field ahead of the pilot; gameplay damage and prior one-hit shield rules are unchanged. Plan all collectible stars and capsules on straight route windows before or after turns, preserving physical pickup and forward fire.

## Shared campaign object policy (V0.9.9.5)

Reuse the campaign street-object catalog, vegetation renderer, material cache, vessel modules and static batches across sectors. Sector definitions own placement and lighting; landmark geometry may remain unique. Preserve source geography and accepted Stage 1 simulation. Avoid group-wide vegetation LOD swaps and release shared resources only after their final consumer.
