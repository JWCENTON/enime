# Technical debt — baseline
- main.ts and Ascension.step are oversized, mutate broad state and allocate per frame/step.
- Projectile and drone positions are road-relative; terrain and renderer callbacks transform them again.
- The chapter director releases waves much farther away than the closing speed and remaining route duration support.
- Contact shadows use fixed horizontal planes and approximate terrain offsets.
- Save parsing accepts weakly validated values and silently catches failures.
- Asset and texture disposal is inconsistent; geometry/material cloning and HUD text replacement allocate repeatedly.
- Legacy Battle is retained for compatibility; the active simulation depends on its level configuration.
- No lint, coverage, dependency cycle or CI quality gate currently configured.
- Later chapter geographic boundaries remain separate local routes from V0.9.3.

## V0.9.4 remediation
Independent world physics, indexed collision footprints, world-space flight, dedicated encounter/aim/projectile/save systems, rendering controllers, fixed clock and quality tooling replace the most critical coupling. UI cards update in place. Sector disposal deduplicates owned geometry, materials and textures.

Remaining: legacy Battle complexity; some Ascension public mutable state and high-complexity state machines; large procedural geographic generators; exact per-weapon muzzle skeletal calibration; common geographic frame linking all sector boundaries; complex gate openings and terrain-conforming shadow patches on sharp discontinuities; mobile GPU and full campaign balancing validation. Complexity warnings remain visible in ESLint.

Historical baseline: at approximately 347–355 m the old authored OSM path crossed footprint 295376289 and a steep NMT depression; the pilot can be occluded by this solid placeholder. The old endpoint also intersected cathedral footprint 85151350 near 580 m. Preserve the measured route; reconcile building passages and elevation against licensed survey data. Camera line-of-sight checks improve obstruction handling but cannot expose a pilot located inside a solid. Remaining SOLID limitations and source counts are recorded in ARCHITECTURE.md.

## V0.9.4.1

The two documented building intersections have been resolved for the active surface route by correcting the OSM graph and destination. The underground stair and cave are intentionally not reconstructed without measured interior data. Continuous player movement validates full proposed progress. See GEOGRAPHIC_COLLISION_REVIEW.md. Ascension is 553 physical lines (810 at the previous milestone); rendering consumes GameplayView, and damage, rewards, weapons, drone movement, spawn, combat resolution, checkpoint and encounter state were extracted. The 12 remaining lint warnings include legacy Battle, large world generators, the still-oversized simulation coordinator and explicit state-machine complexity. No suppression was introduced. Legacy Battle is isolated by its call graph (two historical scripts) and shares only the central difficulty configuration. Complete state encapsulation, mobile GPU validation and continuous intersector geography remain open.

### Lint review

The V0.9.4 review identified 15 warnings. V0.9.4.1 replaces high-complexity Ascension encounter, drone, contact and reward orchestration with responsibility-specific modules; splits approach/attack flight logic; extracts save metadata validation; and moves the development scenarios out of main.ts. The final gate retains 12 warnings, zero errors. Remaining warnings are: drone-movement advance (16), Ascension constructor (16) and file size, legacy Battle step (88) and file size, createChapterSector (31), inactive createCity (18), main render (16), advanceProjectile (19), applyReward (19), updateThreats (21) with explicit screen projection checks, and createWawel (42). The state machines and procedural geometry are still covered by regression or browser scenarios; the warnings identify review work and remain visible. Legacy Battle is not imported by the active game. Its shared difficulty dependency was already extracted in V0.9.4; removal would discard historical test coverage.

## V0.9.5 current debt

Ascension remains an oversized coordinator and new payload dispatch increases its responsibilities. Extract physical launch construction and equipment-target preparation into the relevant systems. The current archetypes share base meshes with procedural modules; full independent production models and animation clips remain asset work. The asynchronous scene builder amortizes building geometry but other geometry and texture operations can still cause frame spikes. No final release acceptance until full repeatable benchmark and balance evidence is available.

The asset pipeline now includes seven independent original GLB hulls with Hover clips, and BossController, AttackSlots, CombatStats and prepareAimTargets own specific state/behavior. Earlier statements about missing full variant assets are historical. The architecture still has an oversized Ascension coordinator and existing complexity warnings; final quality reported 16 warnings (zero errors). More extraction remains valuable, particularly projectile collision, reward application, developer scenarios and renderer visibility.

Final cleanup reduced lint warnings to 12 with zero errors, matching V0.9.4.1. Ordered projectile collision collection and application have separate responsibilities, as do target selection and direction, optional save vitality validation, boss component presentation, and attack-slot accounting. This does not eliminate remaining large coordinator and rendering methods.

## V0.9.6

The session and map controllers reduce UI orchestration in main.ts. Guardian lifecycle and movement, measured projectile hull data, slope sampling and route auditing are separated by responsibility. Existing Ascension public state and size remain architectural debt. The rendering pipeline still uses approximate ellipsoidal collision hulls, and heavy model component-level collision and exact animation deformation are not fully represented. Three.js remains excluded from the simulation modules. No new framework was introduced.

## V0.9.6 final resource ownership

Resource retirement uses individual idle tasks, one detached sector is retained for immediate revisit/restart and older sectors are retired explicitly. Reward meshes share a bounded template cache and HP labels reuse a bounded pool. Upcoming scene warmup uses the mobile render size. The benchmark still observed a 200 ms worst transition frame during concurrent balance work. Retaining one previous sector is a bounded memory tradeoff, not proof of achieving the latency target. No phone GPU benchmark is claimed.

Owner revision removes the per-frame foot IK system and keeps directional animation as a presentation layer. Batch rendering now calculates a shared transform per instance and uploads only the active dynamic matrix range. The software renderer is below usable frame rate and the Intel UHD 620 isolated 200-drone scenario reaches 44.75 average FPS after this optimization. Exact individual art mesh hulls, the large simulation coordinator, resource lifecycle audit across long sessions and geographically continuous connector scenes remain architectural work. The previous vertical hull tolerance remains relevant to visual debug representation; ordinary arcade attacks use the XZ footprint. Complexity warnings are recorded rather than suppressed.

## V0.9.6.1 release candidate

The previous nine lint warnings have been resolved by decomposing actual responsibilities, including the archived Battle runtime and geographic construction. CI rejects warnings. Remaining architectural debt includes the shared live entity read references (typed nested readonly, not runtime frozen), root-level legacy APIs retained for history, and local-coordinate geographic connectors. A new national chapter still requires original surveyed geography and presentation assets; no new city was introduced. A Node-only TypeScript build explicitly excludes DOM types and dependency-cruiser rejects domain-to-presentation imports. Further optional-index migration remains planned; the final independent counts will be recorded after verification.

Strictness audit on the final source: `noUncheckedIndexedAccess` 201 diagnostics, `exactOptionalPropertyTypes` 36 diagnostics, tracked separately. The first is slightly lower than the independent review count (203); the second increased from 31 due to newer optional-field contexts. See CODING_STANDARDS.md for the staged migration. The existing strict configuration passes.

## V0.9.6.2

Presentation rules are isolated from the domain. The camera uses a constant physical reference, the gait uses authored lower-body tracks, and vertical projectile clearance is a pure rendering calculation. Viewport visibility avoids repeated DOM queries. The rendering path still depends on a live frustum as the fairness observation adapter. The high-load benchmark and capture path exhibit substantial machine-state variance, and the 100 ms transition compositor frame budget remains unmet. These are measurable open performance issues; there has been no reduction of enemy populations, resolution or art to conceal them.

## V0.9.7
- The initial 12-ISKRA hardware run exposed foliage submission cost; spatial tile batches and distance detail reduced mean triangles by ~70% and measured average reached 59.97 FPS.
- Current visually authored Wawel is based on existing survey data. Roof silhouettes, historic surfaces, humanoid proportions, hair, cloth, atmospheric lighting, mechanical materials, vegetation and detailed small props still differ visibly from the polished illustrative owner references. The 3D assets are actual rendered work and remain subject to artistic iteration/owner acceptance.
- Further physical-device testing and asset compression/load-on-demand remain open; the production bundle emits the existing large-chunk warning.

## V0.9.7.1
Environment events are generic but the flyby currently supports a fixed world-space authored trajectory and a volume-shaped fire effect only. Future events may need additional effect strategies. Camera/foliage and distant landmark composition must continue to be reviewed in the actual game. The restart-sensitive performance variation and isolated long frame are documented in PERFORMANCE.md.

## V0.9.8
The offline playable route variant intentionally differs from the original survey. Both datasets and transformation provenance are maintained. The strict chapter audit continues to report pre-existing geographic boundary gaps; addressing these requires an authorized wider route revision. Wawel facade/skyline detailing, shoreline and foliage realism remain below the supplied illustrative reference. Supplied boulevard assets share cached GLB geometry and bounded instance chunks. Future production asset compression and mobile-device verification remain outstanding.

## V0.9.8.3
Keep the shared capsule/ISKRA presentation and collision contract. The observed performance instability may involve browser/graphics/scheduling state; isolate with hardware tracing instead of assuming a scope-based optimization. Deferred Wawel scene preparation prevents active-combat interference at the expense of completion-screen wait. Rendered terrain now samples the longitudinal profile, but fine terrain clipping and architectural detail remain a visual backlog.

## V0.9.8.4

Full architectural reconstruction and surveyed surface joins remain art debt. Shared named modules reduce repeated resources; safe cross-sector cache eviction and accurate GPU texture byte accounting are still open. The first reward modal additionally detects early long-range shield damage before opening, and pauses on the next fixed step. Existing geography boundary gaps remain unchanged.


## V0.9.8.5 remaining visual and technical debt

The visible castle profile and long defensive wall still require art refinement against the approved image; some terrace joins and the distant shoreline block remain noticeable. The colored atlas patch was corrected by excluding vertical side UVs. The intro uses the exact supplied illustration, so the transition exposes the remaining live-rendering fidelity gap. Existing cross-sector geographic gaps and physical-device profiling remain open. No reliable reproduction of the specific owner-video flicker was established in the available recordings.

## V0.9.8.6

Offline UV reconstruction and reuse of the boat assets improve visible surfaces. The castle roof seam, simplified long wall, limited foliage variety and distant shore remain visual debt. Sustained load tests showed higher simulation and rendering times under the recorded workstation conditions; a controlled performance investigation and physical-device verification remain necessary.


## V0.9.8.7

The overlapping exterior masonry and visible vegetation penetration were corrected. The distinct dark tower corner is normal-based architectural shading. Remaining environmental debt includes detailed distant architecture, static vegetation selection outside the terminal corridor, water reflections and finer terrain joins. The river mask adds one texture resource with no measured GPU byte count. The first reward can still produce an isolated long browser frame; no timing regression was seen around the earlier scenic event or arena.

## V0.9.8.8

The active tower asset has explicit upward roof faces and outward gable winding. Runtime shared local fill keeps the shaded tower facade readable. Distant path/architecture, foliage silhouettes, finer terrain contacts and physical-device profiling remain art/performance debt. No new gameplay or campaign architecture is necessary for these improvements.

## V0.9.9

The second sector reuses the established WorldManager and AssetManager. The offline buildings are grouped by material; detailed static architecture, plant LOD and quay geometries remain candidates for further art polish. The new stage-specific asset list avoids loading unrelated legacy models. Remaining global resource eviction, thirteen geographic gaps, exact GPU bytes and physical mobile profiling are inherited debt.

## V0.9.9.1

Stage 2 new presentation uses shared lifetime ownership and no new dynamic light sources. Map and simulation remain separate. Remaining art and performance debt includes distant scene fidelity, renderer preparation spikes, global cache eviction and physical-device profiling. The first rear armor variant remains only the existing human scale and should be expanded by configuration in future releases.

## V0.9.9.2

The authored enemy silhouettes and shield share the measured XZ hull dimensions, pilot armor uses existing joint attachments, and the skyline is static and batched. Long frame spikes and distant architecture simplification remain debt; physical-phone performance and the inherited thirteen route boundary gaps remain unverified. No new chapter development is in scope.

## V0.9.9.3

The HUSARZ package reuses existing attachments, lifecycle, spatial tree batches and save services. Remaining debt includes intermittent long frame spikes, larger Stage 2 asset transfer, distant visual fidelity and inherited geographic boundary gaps. Physical-device and GPU byte-level memory measurements remain outstanding.
