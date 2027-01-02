# Current status

V0.9.9.5 integrates the 05B shared library across Wawel and Aleja, revised reward and star windows, two-link escort protection and directional dual shields. The Stage 1 characterization digest is unchanged. See V0995_RELEASE.md for actual evidence and performance limitations.

V0.9.9.4 Aleja vegetation 05 is documented in V0994_RELEASE.md. Owner-approved atlases, frontal magnetic shield, straight pickup windows and pavement/plate presentation corrections are integrated. Both pilots completed Stage 2, five scene switching cycles were sampled, and comparable 12/14 drone hardware measurements completed.

V0.9.9.3 HUSARZ 01 source and release evidence are tracked in `V0993_RELEASE.md` and `ACTIVE_TASK.md`. Package 04 adds pilot-specific armor and weapons, instanced tree LOD, the two-phase guardian, pulse destruction and checkpoint-preserving replay chains. Local quality and 64/64 browser cases passed; both pilots completed Stage 2 in normal-speed recordings. Wawel and the save format remain compatible.

The V0.9.4.1 material below is historical; current release evidence and scope are tracked in ACTIVE_TASK.md.

The active game uses world-space simulation and a rigid camera-space view transform. Ordinary bullets retain their launch velocity and physical range. Drones keep their own positions and velocities; the player tangent is used for fair forward acquisition. The world, rendering and fixed simulation clock are independently owned. The campaign still covers Krakow's fifteen existing sectors. Save schema version 2 and legacy migration remain supported.

## V0.9.4 historical verification

- Production build, strict TypeScript, lint (complexity warnings), formatting, dependency-cycle check, nine existing/new regression suites and Playwright pilot selection/active gameplay passed locally. The package and root lockfile version are 0.9.4.
- The first sector completed at 580.318 m after approximately 263.78 simulation seconds in a real-time hardware-rendered browser recording, without invulnerability. A separate accelerated browser capture reached sector 2 through the normal completion UI while retaining NOVA, equipment and three lives. The acceleration is development-only.
- After the final camera correction, a real-time retest ended in defeat at 514.91 m (234.05 simulation seconds), with exactly two lives remaining. A subsequent final-code 4x retest completed all 580.318 m with 22.15 HP and three lives, then entered Smocza Jama with the same pilot, armor and dual pistol. All three recordings had no page errors. This verifies both defeat and progression; it does not establish a guaranteed completion rate. [Recorded gameplay metrics](evidence/v0.9.4/gameplay-results.json).
- Actual browser projectile hit tests succeeded at 5, 10, 20, 30, 40 and 50 m. The headless tests exercise straight, 45-degree, 90-degree and S-shaped routes and the four required step rates; they also test moving targets, piercing, solid walls, camera transform, terrain shadow sampling, checkpoint life consumption and shared resource ownership.
- Six seeded geographic pacing simulations completed; see ENCOUNTER_DIRECTOR.md. Measured frame-time results and methodology are in PERFORMANCE.md.
- Browser screenshots are stored locally under artifacts/v0.9.4/screenshots; recordings are under artifacts/v0.9.4/videos. The evidence includes a real turn around 32.6 m, reward choice, heavy-drone approach, terrain positions, and sector transition. Browser resolutions: 390x844, 430x932 and 1920x1080. The evidence directory is excluded from Git to avoid committing bulky recordings.

## V0.9.4 historical limitations

See OPEN_BLOCKERS.md and TECHNICAL_DEBT.md for route/building intersections, discontinuous sector geography, visual limitations, mobile hardware validation, coverage and architectural debt. The release has verified engineering improvements; final visual and commercial acceptance belongs to the owner. V0.9.5 implementation has not started.

## V0.9.4.1 verification

- Original OSM underground passage and cathedral endpoint conflicts resolved through a new connected outdoor route, 604.212 m. All existing buildings retained. Continuous swept player movement, all fifteen centerlines traversable, old route and thin-wall regressions pass.
- Ascension reduced from 810 to 553 physical lines, main.ts from 480 to 454. New responsibility owners and read-only presentation interface documented in ARCHITECTURE.md. Legacy Battle is called only by two historical scripts. Twelve ESLint warnings, zero errors; no cycle violations. Strict TypeScript, formatting, build and all eleven Node test suites passed. Browser tests: 13/13 on final route, including actual shield destruction/reward collection, armor and weapon, death, reload/retry, turn, drone movement, corrected route, completion and Watcher. The npm SemVer representation is 0.9.4+1 in package.json and the root lockfile; owner-facing milestone is V0.9.4.1.
- Real-time defensive run completed all 604.212 m with 71.8 HP, two armor upgrades, three lives and then entered sector 2, without invulnerability. The preceding balanced run failed at 416.57 m, with two lives remaining. Both had zero page errors. A separate normal-speed scenario recording captures the turn, bypass, corrected endpoint, armor/weapon acquisition and Watcher. Local evidence paths: artifacts/v0.9.4.1/videos/sector-1-real-time.webm and scenario-review.webm; screenshots in artifacts/v0.9.4.1/screenshots; metrics in docs/evidence/v0.9.4.1/gameplay-results.json. Three defensive and two of three balanced headless trials completed, using the actual geographic simulation, with no invulnerability. Full campaign balance is not claimed.
- Coverage: 48.91% lines, 81.37% branches overall; physics 99.29% lines, AI 96.91%, new systems 98.93%, persistence 98.01%. See evidence/v0.9.4.1/coverage-summary.json. Rendering has separate actual browser verification and remains low in Node coverage.
- All eight sustained final populations completed 60-second measurements after warm-up, all four profiles received DPR 2 spot checks, and seven additional benchmark scenarios completed. Raw frame intervals are committed in compact form; full per-frame resource samples are local. The performance acceptance gaps (high-load lows and sector-transition hitch) are documented in PERFORMANCE.md. V0.9.5 has not started.

## V0.9.5 active implementation

Package and lockfile 0.9.5. The authoritative checklist is ACTIVE_TASK.md. Forward-only automatic firing is verified and default horizontal targeting is removed. Special targeting requires an explicit ability. Initial 9000-run balance and sustained mixed benchmark complete; final tuned verification and boss/visual acceptance remain open. No V0.9.6 work has begun.

## V0.9.6 development checkpoint

See ACTIVE_TASK.md for current verification. The first sector has a corrected physical route length of 576.047862 m. Standard weapon aim remains FORWARD_ONLY. Model-size hit volumes and terrain slope-aware launch are implemented. First-sector reward shields use 30/50/60/70 HP. All 12 non-chapter-boss sectors have guardian completion gates. The remaining geographic connector and balance gaps are explicitly documented. Owner acceptance remains open.

Owner follow-up: damage uses swept XZ target hulls independently of flight altitude, with solid mapped footprint occlusion and independent immutable launch velocity. Runtime foot IK has been removed in favour of directional leg animation. Original weapon GLBs are displayed inside reward capsules, and the Dragon camera cue preserves the original OSM location. A normal-speed defensive first-sector run completed with 140 HP and all three lives. All 600 final continuous campaign attempts, five isolated 60-second load scenarios and all 29 final browser tests completed. The peak median nominal weapon DPS fell from 1275.46 to 393.66; active strategy completion is still 99–100%, defensive and beginner completion 0%. Final isolated FPS 59.98, 59.67, 58.93, 54.94 and 44.75 at 25–200 drones. Worst transition frame 216.6 ms. These are engineering and verification results; gameplay balance, geographic connector clearance, full commercial art and phone performance remain open. No V0.9.7 implementation has started.

Final reward-planner audit: unavailable capped equipment choices corrected before scene preparation. All 600 final campaign attempts were repeated on the corrected source, with unchanged headline completion outcomes and separate evidence. Strict type checking, production build, formatting, dependency independence, unit/integration and 29 browser scenarios passed; ESLint has 15 warnings and zero errors.

## V0.9.6.1 release candidate

The review implementation is in source commits through 073aec1. Scalar state and controlled scenario authority are private, weapon/enemy/reward extension behavior is tested, the campaign registry injects chapter difficulty and progression policies, and code-quality gates require zero ESLint warnings and Node-only domain compilation. Final full campaign parity, browser, performance and CI are tracked in ACTIVE_TASK.md. No V0.9.7 implementation has started.

The final source a9a18962e38024e976b9ece51b039aba64411ef1 passed both remote jobs (quality and e2e) in GitHub Actions run 52505197512. Final local benchmark matrix: 60.00/60.00/59.97/59.83/54.52 FPS at 25/50/100/150/200 mixed drones. The last transition maximum was 183.3 ms, down from 216.6 ms at V0.9.6, still above the requested 100 ms. The 25/200-drone and sector-two benchmark screenshots were visually inspected in portrait; they display the expected existing world and assets. The 200-drone stress scenario intentionally uses diagnostic invulnerability, and the transition fixture uses diagnostic firepower. Neither is a normal campaign playthrough or visual product acceptance. Full elapsed sample intervals and summaries are available in docs/evidence/v0.9.6.1/performance-summary.json.

Local Chromium final optimized result: 29/29 passed, all 14 boundary scenarios passed. Production bundle isolation additionally checks that diagnostic scenarios, benchmark entry points, shot scenarios and the diagnostic capability access implementation are absent from production JavaScript. The follow-up application guard does not change the simulation being exercised by the 600-campaign batch. All complete current checks and outstanding final evidence are listed in ACTIVE_TASK.md.

## V0.9.6.1 engineering verification complete

Final simulation source a9a1896 reproduced all 600 V0.9.6 campaign records exactly. Final domain and production bundle quality checks pass, ESLint zero errors and warnings, 29/29 local Playwright and both source GitHub Actions jobs passed. Final sustained performance 60.00/60.00/59.97/59.83/54.52 FPS at 25/50/100/150/200 mixed drones. Actual peak transition frame 183.3 ms remains above the 100 ms goal and is recorded as performance debt. The release preserves behavior, geography, pilot identity, art, saves and difficulty. No new gameplay or art release has begun.

## V0.9.6.2 presentation engineering

Package and root lockfile versions are 0.9.6+2. The existing camera now uses a stable 1.7 m reference, with independent directional gait, responsive reversal, route orientation, terrain-aware visual projectile clearance and bounded obstacle recovery. The Dragon is visible in the earlier landmark cue. Player graphics quality is selected automatically and technical profiles are available only in development. The simulation domain is unchanged.

Local quality passed (strict TypeScript, lint with zero warnings, Prettier, 124 modules/252 dependencies, unit/integration/regression/architecture, production build and production diagnostic boundary). All 31 Playwright tests passed, including 14 sector boundaries. The matching final-code hardware screenshots, videos, side-by-side comparisons, decoded unique frame counts and benchmark results are documented in PRESENTATION_V0962.md and PERFORMANCE.md. The recording path did not reach 30 unique FPS consistently; current high-load and transition measurements remain variable. Six hundred continuous campaigns were rerun, with 600/600 deeply identical complete records and zero differences. GitHub Actions quality and e2e succeeded on dffc93a. The final closure commit contains the exact parity evidence. V0.9.7 is outside scope.

## V0.9.7
Wawel-only playable vertical slice with 12-threat limit, fixed pilot height, ISKRA and armored guardian, temporary choices and one-time +5% first-clear reward. New live rotatable pilot previews, original GLBs and licensed CC0 PBR maps. Real 576.048 m route and other stages preserved. The 100-sector Poland-only story plan ends in Warsaw. Full 31-browser suite passed with all 14 boundaries; the added first-clear UI assertion and physical replay regression also passed. All strict quality checks and production build pass; isolated 2–16 characterization matches the baseline. Final hardware 12-drone benchmark 60.00 FPS. A genuine complete-sector recording and comparison art are available locally. Commercial visual and physical mobile-device acceptance remain open. See V097_VERTICAL_SLICE.md.

V0.9.7.1 adds a configuration-driven environmental event runtime, refined Wawel reconstruction, 52-degree portrait camera and local visual evidence. Accepted controls, motion, pilots and XZ combat remain in place. See docs/V0971_WAWEL.md for actual evidence and limitations.

## V0.9.8
Implemented the offline authored Wawel variant, supplied boulevard kit, shared cached pilot turntable and illustrated campaign map. The actual normal-speed sector recording completes at 500.515292 m with all three lives; the Dragon event destroys three drones and the checkpoint resumes sector 2 after reload. See V098_WORLD_AND_MENU.md and evidence/v0.9.8.

Final qualification: quality and 33/33 browser tests succeeded, including all 14 sector transitions. The final full recording and clean three-run hardware matrix are documented in V098_WORLD_AND_MENU.md and PERFORMANCE.md. The server was restarted and returned HTTP 200 on port 5173. The post-capture slowdown remains recorded alongside the successful clean retests.

## V0.9.8.1 status

Source commit 49b5baf was pushed to develop, matched remote SHA and passed local quality. First sector completed in actual browser with three lives; the source browser suite passed 34/34 and both source CI jobs passed; follow-up presentation quality passed and the final follow-up browser suite passed 34/34, and GitHub Actions run 52640730996 passed both quality and e2e. See `V0981_RELEASE.md` for the verified measurements and remaining scope.

## V0.9.8.2

Full actual Wawel recording passed, six portrait/desktop pilot checks passed, 36/36 local browser tests, and four sustained 12-drone measurements (including the degraded third run). Detailed verified results, startup and transition timing are in `V0982_RELEASE.md`. Source CI for 505c299 passed both jobs; final follow-up CI 52651925614 passed both quality and e2e.


## V0.9.8.3
Source commit 3b9eab2 is on develop. Full quality passed, 37/37 browser tests and 2/2 additional touch/keyboard cases passed. All eight rewards accessible from both starting sides across eight firing phases. Corrected full Wawel run completed with 100 HP and three lives; the 12-case pre-Dragon matrix and four sustained benchmark logs are retained. The final visual iteration, final full recording, 194 decoded frame samples and source CI are verified; both GitHub jobs succeeded on 3b9eab2. See V0983_RELEASE.md.

## V0.9.8.4

The owner-approved Golden Hour modules are integrated into the existing first-sector scene. The active campaign checkpoint is separated from replay history and replay sessions. See V0984_RELEASE.md for measured evidence, remaining art and performance gaps, and Git verification.

## V0.9.8.5

Shared production intro, isolated replay with explicit campaign return, three achievable reward pairs, scenic laser-to-Dragon response, extended finale and selected Golden Hour architecture improvements are implemented. The live Wawel scene still differs materially from the supplied image. No V0.9.9 work is included. See V0985_RELEASE.md for release evidence.

## V0.9.8.7

See V0987_RELEASE.md for actual Wawel geometry, gameplay, performance and verification evidence. Current implementation retains the V0986 accepted Crisp menu, save schema, ordinary weapon and reward parameters, and all other sectors.

## V0.9.9

Aleja Gwiazd has a validated continuous entry from Wawel, original offline architecture, dedicated terrain, shared riverside modules, and optional three-of-five star pulse. Full normal-speed Wawel and Aleja gameplay was recorded. Local quality and targeted browser regression passed. See V099_RELEASE.md for actual evidence, performance variance, remaining art fidelity and CI details.

## V0.9.9.1

Stage 2 package 02 is integrated and physically playable with the new six-second event, reward/weapon models, visible V armor, laser-only Zadlo, and offline court bake. All ten combinations and no-star route tested. Normal portrait recordings and hardware benchmark evidence are in V0991_RELEASE.md. Existing Stage 1 characterization and sectors 3–16 match baseline.

## V0.9.9.2

The Aleja package 03 combat and visual implementation is documented in V0992_RELEASE.md, with measured results and evidence in `evidence/v0.9.9.2/summary.json`. The two pilots' normal-speed runs completed, including touch-based control, physical reward pickups and the new shielded guardian. Stage 1 characterization and existing authored sectors remain intact.
