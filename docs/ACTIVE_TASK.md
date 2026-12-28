# Active task — V0.9.5 Gameplay Intelligence and Campaign Balance

Baseline: 7ad0c4f5cc3e5f2b70b00b528d5e564cd6e37026 (develop). Owner approval covers gameplay intelligence, campaign balance and gameplay review. Scope is the existing 15 Krakow sectors. Do not start V0.9.6. Maintain all AGENTS.md rules, fixed human height 1.7 m, pilot identity, world-space physics, no kill progression, physical reward choices, three lives, and geographic continuity.

## Acceptance checklist

- [ ] Sector streaming: profile the previous 750 ms transition; prepare incrementally around 70% progress, warm shaders and uploads, prevent duplicate assets/leaks, preserve pilot/equipment/health/lives/camera/motion; verify all 14 boundaries, target <100 ms, preferably <50 ms.
- [ ] Nine archetypes: Scout, Flanker, Kamikaze, Heavy, Hunter, Shield, Sniper, Carrier, Elite; separate configurable movement/attack strategies, original silhouettes/models and animations, telegraphs, counterplay and tests; gradual introduction across the chapter. No rear origins, invisible damage, frozen or disappearing drones, road-following movement or unavoidable attacks.
- [ ] Natural running, aiming and firing animations; improve target acquisition with intentional capsule selection; verify bullets disappear on impact and preserve piercing.
- [ ] Configurable capsule HP (remove fixed hits: 2), readable translucent descriptions, visible damage and shield break feedback.
- [ ] Encounter variety: V, diagonal, split, alternating side, protective and heavy escort formations, brief recovery, distinct finals; progressive pressure against centre-only play.
- [ ] Weapon, defense and technology synergy: double + piercing; explosive + fire rate; electricity + piercing; armor + shield; regeneration + shield; triple + spread. Observable gameplay and visual effects; accurate Polish descriptions; no growth or automatic progression.
- [ ] Bosses in sectors 5, 10, 15: distinct attack patterns, destructible parts, phased telegraphs, counterplay, visible damage and completion gates.
- [ ] Optional objectives and sector medals, independent of mandatory progression.
- [ ] Balance: idle, beginner, aggressive, defensive, balanced, advanced; 100 seeds per strategy per sector (9000 isolated runs), plus continuous campaigns with retained equipment and three lives. Report completion, remaining HP, lives, damage sources, enemy effectiveness, reward choices, synergies, maximum inactivity, first damage/upgrade and full campaign completion. Beginner target ranges S1 90–95%, S2 80–90%, S3 75–85%, S4 65–80%, S5 55–70%, S10 35–55%, S15 20–40%; evaluate honestly, identify spikes/dominant builds/ineffective rewards and compare advanced vs idle.
- [ ] Sustained benchmarks at 25/50/100/150/200 mixed drones, projectiles/effects; compare with V0.9.4.1 using comparable conditions and actual elapsed frames; preserve simulation across quality profiles.
- [ ] Quality checks, regression tests, all 14 transitions, actual gameplay recordings and visual inspection: sector 1, transition 1–2, mixed attacks, combinations, all bosses and late sectors.
- [ ] Update architecture, gameplay, balance, performance, roadmap, debt and blockers documentation. Logical verified commits, regular pushes to develop, local/remote SHA and GitHub Actions verification. No main changes or force push.

## Current implementation state

Worktree contains uncommitted V0.9.5 changes from earlier execution. Package and lockfile version 0.9.5. Capsule durability configuration and per-choice health implemented; sector preparation generator, staging scene and deferred disposal implemented but not benchmarked. Archetype configuration, gradual wave selection, differentiated speed/HP/impact/prediction/warning, flanking and formation offsets implemented; independent ranged/carrier behaviors and distinct visual assets still pending. Explosive/electricity/regen and triple spread implemented; visual feedback and dedicated regression tests pending. Boss reinforcement differences implemented, deeper phases pending. Health/shield checkpoint fields added with optional backward-compatible validation. Earlier quality run passed with 14 lint warnings; latest subsequent changes passed typecheck only. All other acceptance evidence remains pending until explicitly recorded here.

Update this file after each verified phase. Record exact errors and attempted recovery if blocked; continue independent work.

## Owner correction — default forward-only fire (high priority)

- [ ] Automatic fire remains enabled. Default FORWARD_ONLY: zero horizontal assistance, target acquisition, locking, tracking, switching or capsule correction. New shots follow player heading from the current muzzle; existing ordinary shots retain launch velocity through movement and turns.
- [ ] Configurable modes FORWARD_ONLY, FIXED_SPREAD, AIM_ASSIST, AUTO_TARGET, HOMING, AUTONOMOUS_TURRET. Assisted and homing behavior requires explicit technology unlock; no automatic grant. Preserve vertical arcade tolerance for aerial threats with obstacle occlusion.
- [ ] Regression: moving lateral drone, out-of-lane miss, in-lane hit, movement and turn independence, centre between capsules misses both, elevated in-lane hit, explicitly unlocked homing only. Repeat balance with default forward-only behavior.

Implementation: mode configuration, forward-only reset, fixed spread, explicit ability-based assisted/homing selection, bounded homing projectile steering and vertical tolerance with line-of-sight validation added. Autonomous turret is a reserved mode, not a granted or offered upgrade. Verification pending.

Forward-only regression suite executed successfully (`node tests/regression/forward-targeting.mjs`; full `npm run test:integration` PASS). Existing aim-assist characterization tests now explicitly select the assisted mode. Default weapons maintain zero horizontal correction; in-lane vertical tolerance and obstacle occlusion are covered. Balance and actual browser footage remain outstanding.
