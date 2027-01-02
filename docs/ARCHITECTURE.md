# Architecture — V0.9.4

The composition entry point is main.ts. It creates the renderer, asset repository, world manager, simulation, input bindings and presentation controllers. SimulationClock owns the fixed 1/60 s accumulator and render-frame samples. Ascension orchestrates the session, player progression, enemy lifecycle and campaign checkpoint. It does not import Three.js or browser APIs.

| Module | Responsibility |
|---|---|
| world/world-space | Fixed sector coordinates, route tangent, terrain, collision footprint index, rigid view transform |
| world/geography | OSM/GUGiK-derived geometry and sector origin |
| physics/projectile-system | Linear integration, ordered swept impacts, obstacle ordering and piercing |
| physics/aim-controller | Limited aim cone, priority for selected capsules, target hysteresis |
| ai/drone-ai | Independent flight velocity, acquisition, telegraph, interception and exit |
| campaign/encounter-director | Deterministic encounter schedule and multipart boss completion |
| config/combat, config/difficulty | Central combat defaults and difficulty curves |
| persistence/save-game-service | Storage abstraction, versioned schema validation and explicit error reporting |
| rendering/asset-manager, world-manager | Asset repository and world lifecycle |
| rendering/batch-renderer, entity-renderer, effects-renderer | Instanced presentation, LOD, reward, projectile and impact visuals |
| rendering/character-renderer, camera-controller | Pilot animation, weapon/armor presentation, camera framing |
| rendering/shadow-system | Terrain-informed contact shadows |
| ui/hud-controller | Cached DOM references and change-based HUD updates |

The simulation receives a WorldFactory and an optional semantic readability observation. The same gameplay code runs under Node with no DOM, WebGL or camera import. A flat fixture supports isolated historical regression tests; geographic simulations inject geographicWorld. Rendering receives state and uses a rigid transform rather than remapping entities onto a path.

## Extension guide
- Weapon: define its progression attributes and socket dimensions, register the original asset and update weapon-model selection and tests. The projectile system is independent of the model.
- Drone: define a kind, health, physical radius, speed/attack profile and model, then add a flight/encounter test.
- Region: prepare licensed geography, a measured route and footprint/terrain source, register a WorldSpace factory and visual sector. No new region is added in this release.
- Reward: update the typed Reward, label, eligibility and effect in progression; add its model and an exclusive-pair regression.
- Armor module: add the skinned attachment to the kit and its assembly mapping.
- Boss: define parts in the encounter director and a model plus core completion-gate test.

Composition and typed boundaries reduce coupling. Ascension still exposes mutable state to existing fixtures and the application; further encapsulation should be incremental. Legacy Battle remains available for old regression tests.

The V0.9.4 source tree also includes InputController, SaveGameService, HUDController, CameraController, CharacterRenderer, AssetManager and the world resource owner. The active game no longer imports the obsolete military simulation for difficulty; both legacy and modern systems use the extracted difficulty configuration.

## Before / after (physical source lines, including blank lines)

| File | 7063ce0 raw | f1dd8d1 formatted baseline | V0.9.4 |
|---|---:|---:|---:|
| main.ts | 159 | 1,133 | 480 |
| ascension.ts | 131 | 805 | 810 |

Raw baseline lines are misleading because multiple statements shared single lines. main.ts now composes and coordinates services; Ascension remains an oversized session orchestrator, despite smaller step responsibilities and extracted deterministic algorithms. SRP is still incomplete: Ascension owns player, enemy and reward lifecycle together. OCP is incomplete: some reward and enemy-specific cases require modification of orchestration and presentation code. Public arrays and progression weaken encapsulation; renderer controllers consume a broad Ascension interface (ISP debt). Dependency inversion improved through WorldFactory and SaveStorage. No circular runtime dependencies were reported by dependency-cruiser. The optional readability observation gates attacks; a render-camera angle may affect visibility eligibility, but cannot rotate, translate or integrate existing world entities.

## V0.9.4.1 hardening

| File | V0.9.4 | V0.9.4.1 |
|---|---:|---:|
| main.ts | 480 | 454 |
| ascension.ts | 810 | 553 |

PlayerMovementSystem validates continuous motion. DamageSystem owns shield/armor calculations; RewardSystem owns exclusive claimed-pair state and RewardPlanner plans offers. WeaponSystem owns aim, cooldown and shot count. ProjectileCombatSystem resolves swept collisions and bounded splash. DroneMovementSystem owns spatial separation and flight update; ThreatFactory owns spawn construction. CombatResolutionSystem resolves contacts and retires entities exactly once. CampaignEncounterSystem owns encounter scheduling and multipart boss lifecycle including unsuccessful spawn retry. CheckpointService owns cloned entry snapshots. GameplayView restricts renderer/HUD access to read-only state and removes their dependency on mutable simulation commands. Developer scenarios are installed only in development. RoadSurfaceIndex accelerates repeated exact road-height membership; DroneGrid uses numeric cell keys and reuses the order map across four separation passes.

Remaining violations: Ascension still owns mutable session data, orchestrates many systems and has public fields for existing tests and development controls. It remains slightly above the review file threshold. Legacy Battle is accessed by scripts/test.mjs and scripts/balance.mjs only; shared difficulty is config/difficulty.ts. city.ts and models.ts are inactive legacy visual code. They remain preserved for compatibility/history. Large Wawel/chapter generators and legacy Battle require further responsibility extraction; complex reward/physics state transitions remain explicit. No warning suppression was added. Presentation uses a narrower view, but a fully private entity store and deeply immutable read model remain future work.

## V0.9.5 streaming

The next sector is prepared around 70% route progress in a separate staging scene. Building construction yields after groups of eight, shader compilation is asynchronous, and an offscreen render warms visible resources. At completion the prepared group is attached synchronously and outgoing geometry disposal is deferred. This reduces synchronous scene replacement cost; frame-time and GPU-resource measurements are tracked separately. Sector coordinates remain local to each geographic route and the simulation still resets local route distance at the boundary.

## V0.9.6 engineering work

A route validator, independent view heading, terrain-slope launch, measured model-sized projectile hulls, impact diagnostics, configurable sector-one capsule health, session controller, campaign registry, map controller, and guardian controller are implemented. The original GLB character rigs are retained and locomotion/upper-body layers now have independent animation clocks and hit reactions. Full foot IK, distinct guardian art and complete geographic connectivity remain acceptance work. The route audit detects 14 historic sector gaps and 12 candidate paths; two pairs lack an accessible connection in available extracts. See ROUTE_VALIDATION_V096.md and ACTIVE_TASK.md.

The original pilot rigs now include ankleL/ankleR joints and seven actual GLB animation clips. CharacterLocomotionController blends separate lower and upper layers. FootPlacementController performs bounded two-bone stance correction on sampled terrain. Drone render configuration selects model-specific LOD 0/1/2 for all ordinary flight archetypes; the old procedural variant overlays are removed. Grid neighbor cache and conservative swept hull broad phase reduce repeated work without changing collision order or physical trajectories. See asset inventory and the measured performance report.

## V0.9.6.1
See REFACTORING_V0961.md and ARCHITECTURE_DECISIONS.md. PlayerVitality and SectorPopulation own health/life and initial population behavior. RewardRegistry and WeaponDefinition unify rule configuration. CampaignRegistry accepts multiple authored chapter definitions. Explicit application lifetime and SessionMenuController own browser subscriptions; domain/presentation boundaries are checked automatically. Ascension remains an extensive coordinator with typed read access and legacy scenario adapters.

## V0.9.6.1 release candidate architecture

| File | V0.9.6 | V0.9.6.1 |
|---|---:|---:|
| main.ts | 456 | 3 |
| ascension.ts | 638 | 504 |
| battle.ts | 602 | 496 |
| application/game-application.ts | not present | 335 |

Physical line counts include comments and blank lines; the configured lint thresholds ignore those lines. The simulation owns ECMAScript-private lifecycle and scalar state, and exposes read-only typed entity views. Equipment uses a cached frozen snapshot published only after changes. Replacing entities, setting health, resetting a sector, invoking synthetic enemy spawns, forcing equipment and altering the random stream are restricted to an explicitly injected diagnostic capability. Test fixtures use that capability. The rendering layer reads live entity references with readonly nested types to avoid cloning hundreds of entities on each frame; runtime deep-freezing of moving entities is deliberately avoided.

SectorRuntime owns seeded randomness, entity IDs, world creation, cached level configuration and encounter progression. CombatCoordinator composes flight, weapons, swept projectile impacts, contact resolution and actual combat statistics. PlayerEquipment owns form updates and snapshot publication; PlayerVitality owns damage, shield and life arithmetic. SaveCoordinator and SectorTransitionCoordinator own browser checkpoint persistence and staged readiness, while DeveloperControls and frame-diagnostics isolate debug interaction and reporting. Legacy combat has separate melee, movement, projectile and casualty responsibilities. Geographic generators retain deterministic geometry, with focused construction functions.

Chapter difficulty, reward availability and checkpoint completion use the supplied campaign registry. The test-only chapter executes a real sector with custom difficulty. Weapons can inject fire-pattern, speed and damage policy through definitions; enemy variants can carry an explicit definition consumed by factory, flight and impact logic. RewardSystem applies injected definitions through the real exclusive collection path. Tests exercise actual projectile impacts, custom flight, collection and changed damage. No test-only definitions enter production campaign content. Node-only compilation and dependency-cruiser enforce domains without DOM, Three.js or rendering imports. ESLint fails on any warning.

## V0.9.6.2 presentation responsibilities

CameraController uses the 1.7 m physical reference and route-center height. CameraClearance retains an obstacle lift across frames and releases it after a delay. RouteOrientationController smooths world heading independently of camera and weapon orientation. CharacterLocomotionController blends phase-synchronized forward and lateral clips while the existing upper-body firing layer remains separate. InputController rebases a reversed keyboard or pointer direction to the achieved lateral position. EffectsRenderer samples projectile geometry against the same surface sampler as the visual world; projectileLift is a pure vertical presentation offset. Graphics quality selection is a pure policy with a development-only technical override. None of these modules changes domain projectile collision, weapon definitions, encounters, or campaign checkpoints.

## Stage 1 vertical slice (V0.9.7)
Stage-one policy is route-scoped and authored in config/stage-one.ts and the encounter director. PlayerEquipment owns StageOneBoosts, which derives the effective firing configuration while checkpoints serialize the underlying persistent equipment. A successful guardian-gated finish adds a stable first-clear ability marker, making the percentage bonus idempotent. High-population benchmark scenarios select a later authored region rather than bypassing the Stage 1 production limit. Simulation remains Node-compatible and the existing dependency rules pass.

The separate menu scene owns the fixed-outfit 3D preview, background and key/rim lights independently of the gameplay scene. Rendering selects ISKRA hulls and reward assets by sector policy; the rotor instance matrices use stable model-space pivot points. Foliage spatial cells share geometry/materials and provide independent frustum bounds. The measured route, building collisions and projectile motion are unchanged.

## V0.9.7.1 — Wawel environmental event
- SectorRuntime owns resettable, data-driven environmental events. EnvironmentalEventSystem schedules the physical formation and tests flame-volume intersection and obstacle visibility. DroneMovementSystem supports a bounded authored world-space flyby. Combat resolution handles destruction through its existing lifecycle. EnvironmentalEffectsRenderer consumes read-only event presentation state; resources are owned and disposed with the application.
- CameraController uses a stable Wawel-specific reference rig and a bounded geographic landmark cue. Other sectors retain their baseline rig.

## V0.9.8 — Authored geography and approved asset presentation
The domain consumes one offline playable route dataset containing the route, metric length, transformed castle footprints, retaining wall volumes, terrain samples, prop placement, and event anchors. The original source datasets remain unchanged. The renderer uses the same ground samples, building transform and wall descriptions. The boulevard kit uses static per-chunk instances, shared GLB geometry/materials and LOD hysteresis. PilotTurntable shows discrete original images in menu only. IllustratedCampaignMap uses route IDs from the approved JSON and current campaign state; selecting the active sector delegates to existing application/session/checkpoint operations.

## V0.9.8.1 integration

The existing domain systems own laser lock timing, XZ eye collision, near-miss resolution and guardian escort thresholds. `IskraLaserSystem`, `iskra-combat` and `iskra` configuration are independent of Three.js. `DragonPresentation`, `LaserRenderer` and `WawelCapsuleRenderer` consume simulation state and borrow original asset resources. `generate-v0981-promenade.mjs` prepares the physical path profile and prop placements offline; WorldSpace uses the same profile/footprints as rendering. MissionAssets narrows loading to the active sector, with shared AssetManager caching.

## V0.9.8.2

World footprint metadata now distinguishes ballistic and movement collision. The actual stopping blocker is exposed only through the development diagnostic capability. The reward planner handles entry health and uses the independent forward reachability calculation. Wawel prop configuration is shared by presentation and simulation. Character walk and upper-body action layers consume physical displacement and the existing shot event count. Menu background preload is deferred until the first portrait is ready. `V0982_RELEASE.md` documents the intentional behavior digest updates.

## V0.9.8.3 boundaries

The shared ISKRA altitude predicate is owned by configuration and consumed by the physics, laser and rendering modules. The renderer uses instanced approach points without creating new threats. Wawel reward positions reside in stage-one configuration and receive entry-time geometric validation. SaveCoordinator owns the resumable predicate. EntityRenderer owns the lifetime of screen-space reward overlays. WorldManager reports preparation phase timings; SectorTransitionCoordinator defers Wawel preparation until the sector completion state. The offline glow texture is shared across category-specific sprite materials. Wawel promenade geometry and rail placements share one route and width profile.

## V0.9.8.4

ReplayHistory owns entry-history persistence; ReplaySession coordinates an isolated application session and returns to the saved campaign. RewardTutorial owns modal acknowledgement. The domain owns arrival timing, environmental membership and typed impact events; GoldenCombatEffects consumes readonly views and uses a bounded atlas pool. GoldenHourKit selects named GLB modules and chunks shared instances with hysteretic LOD; generated court geometry conforms to the existing terrain sampler. MissionAssets filters replaced scenery variants. Production remains independent of references.

## V0.9.8.5

SectorIntro is an application/presentation lifecycle component shared between new entry and historical replay; it owns the wall-clock image deadline and opens the session modal only once the runtime is ready. ReplaySession exposes its suspended campaign as the authoritative live map source, while the save service supplies the checkpoint for menu-origin replays. The in-game map remains a rendering of campaign state and never commits progression. Wawel uses the existing environmental event, reward planner, terrain profile, geometry kits and independent combat systems. The extended route and court profile have matching simulation and rendering coordinates. See V0985_RELEASE.md for actual evidence.

## V0.9.8.6

StageOneBoosts owns the pending and active temporary effect lifecycle. The final reward activation policy is selected in sector population planning. PlayerEquipment supplies the pure guardian readiness predicate with the simulation's existing world geometry and previous visibility state. HUD reads the equipment snapshot. PilotShieldPresentation owns its geometry and materials, while CharacterLocomotionController blends the existing animation tracks. The menu retains the shared PilotTurntable and applies a CSS-only fade to the unchanged Crisp views. World texture preparation runs offline. No new dependency crosses the domain boundary.

## V0.9.8.7

The shared court definition owns terminal dimensions and route-relative projection. The authored prop planner and rendering court use that same coordinate frame. The existing EnvironmentalEventSystem owns the earlier Dragon timing; reward label visibility consumes the actual event phase. Masonry UV and material preparation are isolated in tower-foundation, while a development-only visual inspection mode exposes normals and generated-plinth visibility without changing domain physics. The original Blender source regenerates the revised asset offline; a geodata-derived static river mask is loaded as part of the existing terrain material. Foliage placement consults existing physical footprints during scene construction only.

## V0.9.8.8

`EncounterDirector` retains ownership of independent ordinary formations; the environmental event system retains its scenic actors and damage. StageOne configuration supplies the initial guardian readability period to IskraLaserSystem without coupling the renderer to the combat rules. `courtTerrainCap` is a pure coordinate helper used only to prepare the display mesh. `createWawel.setVisualTime` consumes the active session clock while world view updates still consume route distance. Shared authored lamp material variants and static instancing preserve LOD and resource ownership. The new asset is generated offline from the existing geography and exported with explicit open-surface orientation.

## V0.9.8.9

The Wawel finale uses an immutable simulation-owned defeat snapshot, the shared eye anchor and a separate visual time lifecycle. The gameplay clock remains fixed-step. Replay destination and saved pilot selection are explicit presentation responsibilities. See `V0989_RELEASE.md`.

## V0.9.9

`SectorRuntime` owns StarAvenue state, resetting it at sector entry; configuration lives in `config/star-avenue.ts`. The collision check uses swept route-relative player coordinates only; independent projectiles and drones retain their world-space rules. Combat receives a pulse flag, cancels eligible ordinary attack state and suppresses movement and contact damage for the duration. `StarAvenueRenderer` consumes a read-only view, using five instanced layers and one marker. The specialized Aleja world uses the existing WorldManager, AssetManager and shared static module batches, court, river, terrain and lamp components. Existing save schemas remain intact.

## V0.9.9.1

The Stage 2 star runtime owns a once-per-attempt reinforcement event after 0.35 seconds; the arrival countdown continues visually during suspension while eligible drones and their attacks remain frozen. The ordinary projectile collider rejects pending arrivals and splash excludes them in Aleja. The same renderer gate hides the physical model until arrival completes. The shared guardian and laser system use the authored Zadlo port offsets; the existing simulation-owned defeat snapshot drives the finale. Stage 2 rewards reuse Wawel's capsule/fracture renderer with new icon mappings; a damaged checkpoint can receive repair in place of maximum health. The authored WalkFire mount is calibrated separately for the supplied four weapons. Armor modules reuse the two pilot kits; additional V plates share existing geometry/material and only become visible when the corresponding physical equipment is acquired in Aleja. The scene uses a second UV channel for the owned baked emissive texture, with no added dynamic lamps.


## V0.9.9.2 Aleja integration

The threat factory selects its sector-specific durability policy, while the encounter director owns the late heavy wave. The guardian controller owns its single shield-break escort deployment. ProjectileCombatSystem resolves the shield before direct hull damage and excludes shielded units from indirect damage. AvenueShield consumes the read-only threat state, owns its geometry and shader, and disposes both. AvenuePlates attaches shared authored geometry to the existing WalkFire joints. Legacy armor is hidden while fitted plates are equipped. RewardOverlay presents a projected pickup instruction without mutating domain state. The asset manifest uses the existing mission-specific loader and shared batches for authored LODs.

## V0.9.9.3 HUSARZ 01

The presentation layer uses pilot-specific weapon selection and socket-driven flashes in WeaponAssemblySystem. StaticModuleBatches owns the tree instance buffers and reuses both authored LODs. DroneMovementSystem sets surviving frozen threats to zero HP on pulse release; the established combat resolution owns the only death, explosion and kill events. Guardian material state reads the shared hit timestamp and shield HUD reads the authoritative barrier HP. ReplaySession retains the original campaign reference and serializes preparation with its loading guard. The pure campaign-map-state helper maps validated saved progress for both menu and replay. No new combat engine or save format was introduced.

## V0.9.9.4

AlejaPlantLayout owns stable route-keyed placement and atlas orientation. AlejaVegetation groups cutouts and tree LODs in 24 m cells, reuses StaticModuleBatches and owns only generated geometry/materials. AssetManager loads both atlases once on Stage 2 mission preparation and owns their lifetime. WorldManager passes shared textures through chapter construction. The existing StarAvenueRenderer caches surface slopes by world; the simulation retains physical route distance and reward ownership. PilotShieldPresentation uses a forward curved panel for the magnetic shield while retaining the existing bubble for Wawel.

## V0.9.9.5 — Campaign object library

The pure `campaign-object-catalog.ts` defines reusable model identifiers, anchors, collision dimensions and presentation metadata. Both sectors use `CampaignVegetation`, with deterministic sector placements, atlas-derived crown layers and individually faded secondary geometry. The atlas and surface textures belong to AssetManager; shared trunk resources are reference-counted. Both sectors reuse VesselKit and the same original hull library. Unique landmark geometry remains separate. Aleja wall placement computes shared endpoints offline at scene preparation. StarAvenue owns timing and unique collection; sector guardian ownership links precisely two physical escorts to its hull damage lock. The shield presentation reads independent magnetic and one-hit protection state; directional damage resolution is domain-owned. The save format is unchanged.
