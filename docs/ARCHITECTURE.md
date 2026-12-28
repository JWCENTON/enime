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
