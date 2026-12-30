# Active task — V0.9.5 Gameplay Intelligence and Campaign Balance

Baseline: 7ad0c4f5cc3e5f2b70b00b528d5e564cd6e37026 (develop). Owner approval covers gameplay intelligence, campaign balance and gameplay review. Scope is the existing 15 Krakow sectors. Do not start V0.9.6. Maintain all AGENTS.md rules, fixed human height 1.7 m, pilot identity, world-space physics, no kill progression, physical reward choices, three lives, and geographic continuity.

## Acceptance checklist

- [ ] Sector streaming: profile the previous 750 ms transition; prepare incrementally around 70% progress, warm shaders and uploads, prevent duplicate assets/leaks, preserve pilot/equipment/health/lives/camera/motion; verify all 14 boundaries, target <100 ms, preferably <50 ms.
- [x] Nine archetypes: Scout, Flanker, Kamikaze, Heavy, Hunter, Shield, Sniper, Carrier, Elite; separate configurable movement/attack strategies, original silhouettes/models and animations, telegraphs, counterplay and tests; gradual introduction across the chapter. No rear origins, invisible damage, frozen or disappearing drones, road-following movement or unavoidable attacks.
- [x] Natural running and firing track composition; improve target acquisition with intentional capsule selection; verify bullets disappear on impact and preserve piercing.
- [x] Configurable capsule HP (remove fixed hits: 2), readable translucent descriptions, visible damage and shield break feedback.
- [x] Encounter variety: V, diagonal, split, alternating side, protective and heavy escort formations, brief recovery, distinct finals; progressive pressure against centre-only play.
- [x] Weapon, defense and technology synergy: double + piercing; explosive + fire rate; electricity + piercing; armor + shield; regeneration + shield; triple + spread. Observable gameplay and visual effects; accurate Polish descriptions; no growth or automatic progression.
- [x] Bosses in sectors 5, 10, 15: distinct attack patterns, destructible parts, phased telegraphs, counterplay, visible damage and completion gates.
- [x] Optional objectives and sector medals, independent of mandatory progression (unit verified; completion HUD implemented).
- [x] Balance measurement: idle, beginner, aggressive, defensive, balanced, advanced; 100 seeds per strategy per sector (9000 isolated runs), plus continuous campaigns with retained equipment and three lives. Report completion, remaining HP, lives, damage sources, enemy effectiveness, reward choices, synergies, maximum inactivity, first damage/upgrade and full campaign completion. Beginner target ranges S1 90–95%, S2 80–90%, S3 75–85%, S4 65–80%, S5 55–70%, S10 35–55%, S15 20–40%; evaluate honestly, identify spikes/dominant builds/ineffective rewards and compare advanced vs idle.
- [x] Sustained benchmarks at 25/50/100/150/200 mixed drones, projectiles/effects; compare with V0.9.4.1 using comparable conditions and actual elapsed frames; preserve simulation across quality profiles.
- [x] Quality checks, regression tests, all 14 transitions, actual gameplay recordings and visual inspection: sector 1, transition 1–2, mixed attacks, combinations, all bosses and late sectors.
- [x] Update architecture, gameplay, balance, performance, roadmap, debt and blockers documentation. Logical verified commits, regular pushes to develop, local/remote SHA and GitHub Actions verification. No main changes or force push.

## Historical implementation state at task creation

Worktree contained uncommitted V0.9.5 changes from earlier execution. Package and lockfile version 0.9.5. Capsule durability configuration and per-choice health implemented; sector preparation generator, staging scene and deferred disposal implemented but not benchmarked. Archetype configuration, gradual wave selection, differentiated speed/HP/impact/prediction/warning, flanking and formation offsets implemented; independent ranged/carrier behaviors and distinct visual assets still pending. Explosive/electricity/regen and triple spread implemented; visual feedback and dedicated regression tests pending. Boss reinforcement differences implemented, deeper phases pending. Health/shield checkpoint fields added with optional backward-compatible validation. Earlier quality run passed with 14 lint warnings; latest subsequent changes passed typecheck only. All other acceptance evidence remains pending until explicitly recorded here.

Update this file after each verified phase. Record exact errors and attempted recovery if blocked; continue independent work.

## Owner correction — default forward-only fire (high priority)

- [x] Automatic fire remains enabled. Default FORWARD_ONLY: zero horizontal assistance, target acquisition, locking, tracking, switching or capsule correction. New shots follow player heading from the current muzzle; existing ordinary shots retain launch velocity through movement and turns.
- [ ] Configurable modes FORWARD_ONLY, FIXED_SPREAD, AIM_ASSIST, AUTO_TARGET, HOMING, AUTONOMOUS_TURRET. Assisted and homing behavior requires explicit technology unlock; no automatic grant. Preserve vertical arcade tolerance for aerial threats with obstacle occlusion.
- [x] Regression: moving lateral drone, out-of-lane miss, in-lane hit, movement and turn independence, centre between capsules misses both, elevated in-lane hit, explicitly unlocked homing only. Repeat balance with default forward-only behavior.

Implementation: mode configuration, forward-only reset, fixed spread, explicit ability-based assisted/homing selection, bounded homing projectile steering and vertical tolerance with line-of-sight validation added. Autonomous turret is a reserved mode, not a granted or offered upgrade. Verification pending.

Forward-only regression suite executed successfully (`node tests/regression/forward-targeting.mjs`; full `npm run test:integration` PASS). Existing aim-assist characterization tests now explicitly select the assisted mode. Default weapons maintain zero horizontal correction; in-lane vertical tolerance and obstacle occlusion are covered. Balance and actual browser footage remain outstanding.

## Verified progress

- 2026-12-28: owner correction forward-only regression passes, full unit/integration/build/format/cycle checks PASS, 15 lint warnings, zero errors. Browser suite 13/13 passed. All 14 staged sector boundaries passed across initial run and targeted retry (12→13 was interrupted by Vite hot reload during concurrent source edits). Measured synchronous scene attachment 0–0.3 ms; preparation 0.63–1.64 s under concurrent workloads. These are CPU stage timings, not complete frame-time acceptance.
- Git commits 6f5e72e (task), 736dee3 (streaming), 6b80ab4 (combat), cf58776 (capsule UI) pushed. Local and remote cf587761b55a8a49678a13d5cb3259e8114c1850 matched; Actions run 52320479043 succeeded.
- Additional local work: one-shot visible sniper/carrier payload release, instanced archetype modules, optional bronze/silver/gold objectives (two rewards, 60% health), forward-only target allocation optimization, 14-boundary browser scenarios, balance runner and capture scripts. Dedicated payload, medal and targeting checks PASS; final quality pass pending.
- Screens inspected: armor acquisition, Watcher, Relay, Gatekeeper, mixed enemies, sector transition, normal-play 20 s. Capsule labels readable. Boss end-of-route view reveals missing detailed arena surroundings; Gatekeeper/mixed fixture player dies before later captures. Visual acceptance pending.
- 90-run preliminary forward-only smoke completed. Full 9000 isolated runs and 60 continuous campaign attempts in progress; preliminary result S2+ with a fresh basic pistol is excessively difficult. Tune only after results; do not restore automatic targeting.

- V0.9.5 initial forward-only balance: 9000 isolated runs and 60 retained-progression runs completed; all fresh-pistol strategies failed sectors 2–15. Authored chapter impact/health, concurrent attack slots and optional repair capsules were tuned, with 36 subsequent continuous attempts across three intermediate tuning configurations. Latest two-seed sample reached sector 5 for advanced and aggressive; no full clear. Full final parameter matrix and detailed source attribution remain pending.
- Real-time defensive browser capture ended at 465.63 m (212 s game time), before first sector completion, on the initial forward-only tuning. Video and screenshots saved locally. Staged boss footage and transitions are also captured; they are not full boss victories.

- Seven original specialized GLBs generated with Blender 5.3.1, 2976–5796 triangles each, actual Hover clip verified in GLB JSON. Revised preview camera frames the full heavy hull. Browser integration uses instanced near models, far mechanical silhouettes and sampled Hover clips. RunningFire composes existing lower-body Run and upper-body Shoot tracks. Capsule crack meshes and weapon-specific projectile colors added. Final browser and quality verification pending.
- Final authored balance matrix launched under `artifacts/v0.9.5/balance/isolated-1798471469101/`. Initial full matrix complete; final matrix running.
- Initial mixed sustained GPU benchmark complete (60 s each, 5 s warmup, Intel UHD 620, 390x844 DPR 1): 25/50/100/150/200 mean FPS 60.00/60.00/60.00/59.92/56.30; max 17.3/19.1/22.3/33.4/50.0 ms. This preceded dedicated GLB integration, so repeat needed for final renderer. Transition raw max 133.2 ms vs previous 750 ms; deferred resource destruction is now batched and requires retest.
- Commits c030a11, a37655b, a715dc8 pushed; SHA a715dc82f1f50996ec8f97751c970226a76f8cd6 matched remote and CI run 52324714281 succeeded.

- Final tuned, normal-speed browser capture: NOVA completed sector 1 at 604.212 m in 274.65 simulation seconds, 116.468 HP, dual pistol, 4 claimed reward pairs, gold optional objectives, three lives, no invulnerability, no page errors. Entered sector 2 through normal UI. Recorded under `artifacts/v0.9.5/videos/complete-sector-defensive-final/`, result JSON `gameplay-results-defensive-final.json`. Completion and transition screenshots visually inspected.
- Equipped checkpoint demonstrations (development-only starting loadouts, actual forward-only combat with manual lateral alignment and no invulnerability) physically destroyed all three bosses in sectors 5, 10 and 15 and passed the normal completion gates. Recorded `artifacts/v0.9.5/videos/boss-5`, `boss-10`, `boss-15`; result JSON `boss-capture-results.json`. This verifies boss mechanics independent of reaching them in full campaigns. Boss visual renderer now removes destroyed parts and reveals core. Separate BossController owns lifecycle and configured reinforcement patterns; existing component regression passed after extraction.
- Asset exports verified in actual raw GLB metadata: all seven specialized models contain Hover. Runtime sampling uses AnimationMixer at load then per-instance frame selection. Original pilot Run and Shoot are combined into RunningFire, observed in successful real-time capture. Full bespoke limb/rotor animation quality remains an art acceptance concern.

- Final continuous campaign sample: 60 runs, no chapter clears; aggressive and advanced 10/10 reached sector 5, defensive 8/10; beginner 4/10 completed sector 1 and none completed sector 2. See BALANCE_REPORT.md. Full final isolated matrix is near completion. Optional adaptive health-aware policy is a separate diagnostic and does not replace the six approved strategies.

- Second full isolated matrix completed 9000 more runs (`isolated-1798471469101`). Source attribution identified excessive heavy contacts and late recovery in S5. Separate AttackSlots, periodic heavy escort leaders and earlier selectable repair capsules from sector 2 implemented and tested. Two adaptive full chapter diagnostics completed all 15 sectors with all three lives and no invulnerability. The six approved strategy policies remain unchanged. Final full repeated matrix and sustained performance retest pending.
- Final quality after balance/telemetry changes: typecheck, lint (16 warnings, zero errors), format, dependency cycles, unit/integration and production build all PASS. Browser 27/27 including all 14 boundaries passed on immediately preceding rendering revision. Final retest pending after latest pacing adjustments.

- The final dedicated GLB mixed benchmark completed 25/50/100/150/200 drone samples, 60 s each: 60.00/60.00/59.82/59.82/54.77 FPS; p99 16.8/16.9/17.0/16.8/33.4 ms. Final transition max 166.7 ms, resource-budget retest 150.1 ms; target below 100 ms remains unmet. See PERFORMANCE.md. No GPU or mobile target fabricated.
- Actual video frames extracted from completed normal-speed recording at 20, 120, 240 and 278 seconds, and all three boss recordings at 7 seconds. First-sector video duration 4:47.60. Screen and video evidence reviewed; visual limitations include sparse background geometry and endpoint arena framing.
- Third isolated matrix and final continuous series launched under `isolated-1798473718121` and `continuous-1798473741578`, respectively. They use final heavy escort and early recovery rules, with per-attempt source telemetry. Do not mark complete until all records are collected.

- Final browser revision completed all 27 scenarios (27/27), including staged transition across every one of the 14 boundaries. Dedicated six-combination regression passes. Final code refactoring CI run 52333310399 succeeded at 16ad8ff38a0a99c63789f6d6028dc875eb020291, local and remote matched.

- Final continuous series completed all 60 runs: aggressive and advanced 10/10 each cleared all 15 sectors with all three lives; idle 0, beginner 4/10 completed S1 and none S2; balanced and defensive reach S5 but no clears. Raw data and conditional results in BALANCE_REPORT.md. Beginner targets and strategy parity remain unmet. The final isolated 9000-run series is still executing.

- Final repeated isolated matrix finished 9000/9000. Total completed isolated attempts over three tuning matrices: 27000. Final detailed JSON summary includes enemy damage sources, reward/ability counts, deaths/timeouts, health/lives and encounter timing. Continuous final 60/60 completed; 20 full clears. All raw files retained locally, aggregate evidence committed to docs/evidence/v0.9.5. Beginner acceptance targets and strategy parity remain open. No running balance jobs remain.

## Remaining acceptance gaps

- [ ] Achieve the <100 ms full elapsed transition frame target; current retest 150.1 ms, while staged attachment remains 0–0.3 ms. Establish GPU/GC and long-term resource retention evidence and seamless geographic/camera continuity.
- [ ] Improve beginner completion and balance strategy parity; final data recorded, objectives remain unmet.
- [ ] Further natural bespoke character/rotor animation, art quality and explicit recovery interval tuning. The current model/clip integrations and original mechanical silhouettes are verified; commercial visual acceptance belongs to the owner.
- [ ] Independent future autonomous turret mode; currently reserved and never offered. The existing opt-in aim/homing paths are tested.
- [ ] Verify physical mobile hardware and higher DPR/quality load, plus long-term architectural debt. V0.9.6 remains unstarted.

Final source cleanup separates ordered swept hits from penetration resolution. Targeting and world-physics regressions PASS after extraction, lint now 12 warnings and zero errors, matching the V0.9.4.1 warning count. The release has verified implementation evidence but the remaining numerical performance and balance acceptance targets are explicitly open.
