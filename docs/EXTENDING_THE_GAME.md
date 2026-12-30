# Extending the game

## Weapons

Add a WeaponDefinition to the ordered `src/config/weapons.ts` list with its original model asset, eligibility predicate and measured muzzle length. WeaponSystem owns launch and firing cooldown, ProjectileCombatSystem resolves collisions. A new mechanic requires an explicit deterministic behavior and regression test; preserve forward-only default aiming.

## Rewards

Register one definition in RewardRegistry with category, availability, reservation policy and effect. Add the stable ID to the Reward type and its Polish label/description. Add a corresponding reward visual mapping when needed. The planner uses the central availability and reservation policy. Include a test of every choice path across caps.

## Enemies and bosses

Add an archetype to `config/enemy-archetypes.ts`, with its body profile and scalable statistics. Reuse the movement and payload behavior systems; attach a new strategy only when needed. Register original GLB/LOD assets in the render configuration and asset inventory. BossController owns multipart lifecycle and EncounterDirector schedules encounters. Add component hit/defeat and fairness regressions.

## Models

Generate original assets through the existing Blender scripts, record licenses, clips and polygon counts, load through AssetManager, and register LOD variants. Match world scale, muzzle positions and debug hulls.

## Sectors and chapters

Define a ChapterDefinition with contiguous global sector IDs, original route data, encounter timing and authored reward schedule. Register it in CampaignRegistry. Inject the registry into encounter/reward planning tests. New geography needs its own WorldFactory integration, validation through RouteValidator, guardian configuration, map data, and save migration review. Active V0.9.6.1 intentionally retains the Krakow-only world and endless arena.

## V0.9.6.1 extension contracts

The optional weapon definition `firePattern` defines count, lateral muzzle offset and spread. `projectileSpeed` and `damageMultiplier` override the standard defaults explicitly. A test weapon uses a two-projectile pattern and verifies actual swept hits on two targets. EnemyDefinition supplies health, speed, prediction, warning and impact multipliers; ThreatFactory, DroneAI and CombatCoordinator consume the same definition. A test-only enemy physically advances in the real simulation. RewardSystem.collectWith tests a registered fixture reward through exclusive acquisition and verifies subsequent actual shot damage. Chapter difficulty and checkpoint completion are injected through CampaignRegistry, with a second chapter simulation fixture. Tests must retain the default production catalog and golden characterization digest.
