# Active task — V0.9.6

Baseline develop b7d9348269526cb78d9039b19337226df6777f0e. Preserve V0.9.5 evidence in ACTIVE_TASK_V095.md; all outstanding requirements remain carried forward except where explicitly superseded. No V0.9.7.

## Checklist

- [ ] OOP/SOLID: extract real responsibilities, avoid Ascension/main growth; simulation independent of browser and rendering.
- [ ] Combat: accurate GLB-sized swept hit volumes, forward-only immutable launch, first impact/piercing, separate damage/destruction/terrain/expiry effects, diagnostic causes DRONE_HIT/CAPSULE_HIT/BUILDING_HIT/TERRAIN_HIT/RANGE_EXPIRED/PIERCING_CONTINUE, visual alignment.
- [x] TerrainSlopeSampler: smoothed launch slope, immutable trajectory, real footprint occlusion. Owner correction: terrain does not absorb ordinary shots.
- [x] Wawel Dragon turn: audited OSM nodes, tangents and view transforms; removed exact reversal; normal/slow capture and additional landmark framing review.
- [x] KAI/NOVA locomotion: independent animated legs and upper body, lateral stepping, gait speed, recoil/hit transitions. Owner correction: lightweight locomotion without runtime IK. Human 1.7 m.
- [ ] Capsule durability sector 1 30/50/60/70 HP, tune for 2–3 s typical focused fire; readable Polish labels, glass, reward icons, cracks, bar and exclusive pair collection. No automatic progression.
- [x] Session controller: MAIN_MENU, CHARACTER_SELECTION, READY, PLAYING, PAUSED, GUARDIAN_FIGHT, SECTOR_COMPLETED, GAME_OVER; main/pause menu, confirmed restart, checkpoint integrity, map returns to prior state, blur pause, settings.
- [x] HUD: labeled health/route progress/shield/lives, guardian health, mobile readability.
- [ ] Guardian each sector: unique elite/miniboss except full bosses 5/10/15; visible approach, distinct behavior/silhouette/weakness, defeat gate, first fight 8–12 s, dodge space, victory/medal/stats.
- [x] CampaignRegistry: authored chapters/sectors/routes/encounters/rewards/guardians/progress; central authored boundary, map/completion, explicit separate endless mode; no new city geometry.
- [x] Balance verification: 100 full campaign attempts per six approved strategies with seeds, sector outcomes, equipment, guardian timing and lives. Balance acceptance remains open because the scripted strategy results are still polarized.
- [ ] Strict quality, unit/integration/regressions including 15/30/60/120 FPS, slope/turn/capsule/boss/session/save, Playwright, dependency cycles, performance and <100 ms transition target.
- [ ] Actual videos: full first sector without invulnerability, dragon turn real/slow, slow hits, all capsule pairs, both pilots, guardians, transitions, pause/restart/menu; inspect and correct.
- [ ] Docs, evidence artifacts/v0.9.6, logical commits/push develop, matching local/remote SHA and CI. Preserve earlier unmet acceptance targets.

- [x] RouteValidator: audit all 15 routes, duplicates, reversals, orientation, building collisions and geographic connections; validate future generated routes.
- [x] Reachability of drones at different altitudes and slopes without automatic targeting (90/90); 224 capsule configurations across nine weapon models.

## Progress

Baseline clean and verified against owner SHA. Initial audit: 4 m vertical collision tolerance is substantially larger than scout radius; world forward has zero pitch; exact collision/terrain and route/view separation need review. Implementation underway. Route audit identified an exact 14.082 m out-and-back spur in sector 1. Removed only the redundant traversal; corrected length 576.0478617567526 m. All 15 centreline audits pass building checks; all 14 geographic boundaries still have gaps. Evidence in artifacts/v0.9.6/route-audit*.json.

## Verification log

- RouteValidator implemented and invoked by all three route generators. All 15 route interiors audited; 14 real geographic gaps remain. Python connector audit found 12 candidates and two missing connections. `docs/ROUTE_VALIDATION_V096.md` records provenance and limitations.
- Typecheck, lint (warnings remain), formatting, dependency cycles, existing unit and integration suites and production build passed during development. New regression suite passed 15 route interiors, four frame rates on three slopes, 32 capsule trials, modal restoration and all 12 guardian gates.
- The first complete-browser test run was 25/27; guardian transition and a boss test interrupted by HMR need final rerun. All 14 staged scene boundaries passed. First actual recording ended in defeat at 387.163 m; sampled frames exposed accumulated character lean, corrected by restoration of the animated bone quaternion before each mixer update.
- 600 continuous campaigns requested and launched. No completion claim until results collected. Full sector recording and final performance measurements still outstanding.

- Expanded capsule audit: 224 trials across all nine weapon models, 0.2–8.217 s. All reachable first-sector reward sequences and representative minimum/maximum rate/damage combinations exercised. The 2–3 s target is not universal. Four targeted browser regressions pass; three equipped boss scenarios and first guardian scenario were won. Final full suite and normal-speed defensive run are ongoing.

- Normal-speed defensive browser run completed sector 1 without invulnerability: NOVA 576.047862 m, simulation time 270.25 s, 67.982 HP, all four reward pairs collected, all three lives preserved. Sector 2 loaded. Exact evidence: artifacts/v0.9.6/gameplay-results-defensive-final.json, videos/complete-sector-defensive-final/page@9b5ced3044272306db213c067557e87b.webm, screenshots/final-video-*.png and sector-2-transition.png. Three boss-equipped test encounters won with no script errors. Sampled video frames verified upright pilot after the bank correction.

## After the reachability correction

- 90 controlled drone approaches on three slopes and three initial flight heights: 52/90 hits before, 90/90 after the slope-aware AI change. Standard weapon horizontal aim assistance remains zero. Raw files under artifacts/v0.9.6/drone-reachability*.json.
- 502 unique continuous campaign runs in the pre-correction batch were collected. Old workers stopped to prevent mixing revisions. Final batch must be run separately.
- All 29 browser scenarios passed across the complete run (28/29) and isolated re-run of the one interrupted 12→13 case (1/1). This predates the final vertical AI correction; repeat final checks.
- Quality gate passed TypeScript, lint 0 errors/12 warnings, Prettier, 100-module dependency check, tests and build. Coverage 49.84% lines overall; physics 96.35%, AI 91.24%, campaign 83.50%, persistence 98.17%, systems 95.82%, rendering 1.92% (headless tests). Final coverage must be re-measured after the final AI change.
- Published verified intermediate commits to develop at 88ead9a56702bb9bade1214adeb1ebd999c69669, remote matched and GitHub Actions Quality passed run 52359494677. Final AI and grid optimization uncommitted at the time of this log.

- Blender 5.3.1 successfully generated both original pilot rigs with ankle bones and seven animation clips, and 18 original drone LOD assets. The two-bone stance foot correction samples the same physical terrain. Integrated in actual gameplay; preview and gameplay screenshots inspected. Inventory assets/v096-model-inventory.json.
- Three new licensed OSM extracts acquired; all 14 boundary pairs now have network-path candidates. Geographically continuous rendering and collision of these candidate connectors remain unimplemented; their lengths materially change the existing authored campaign. See docs/ROUTE_VALIDATION_V096.md.

- Final AI/rig/LOD normal-speed defense run: 576.047862 m, 270.25 s simulation elapsed, 138.89 HP, 3 lives, four collected rewards, no errors. Recording and real/half-speed dragon turn clips inspected, paths in VISUAL_REVIEW_V096.md. The final 600-run batch is separate from the 502 earlier runs and is active.
- The current save schema retains explicit Krakow completion at sector 15 after reload until the player chooses the endless arena; inverse view transform roundtrip and chapter completion checkpoint regressions passed.

- Final Playwright suite: 29/29 PASS (3.9 minutes), including all 14 staged sector boundaries, checkpoint restart, map/pause restoration, both pilot identities and the guardian gate. Final equipped browser scenarios won all three bosses; actual captures under artifacts/v0.9.6/final-scenes/. Desktop LOD 0/1/2 visual samples retain recognizable drone silhouettes.
- Candidate connectors: 12 of 14 clear the conservative mapped footprint model; Brama Floriańska and an elevated roof require route passage verification. Details in ROUTE_VALIDATION_V096.md. The active 15 sector interiors are clear.

- Final rendering performance under concurrent load recorded at 25/50/100/150/200 drones. Actual FPS 57.20/59.17/42.86/41.06/26.99, desktop UHD 620 at 390×844/DPR 1. See docs/PERFORMANCE.md. Transition variants measured 233.4/216.7/233.3/200.0 ms max; worst-frame target remains unmet. Final isolated rerun after simulations is still required.

## Owner final correction

- [x] Swept XZ target hulls with building footprint occlusion, no terrain absorption, immutable launch and altitude-correct impact presentation. 90/90 approach cases and new ridge/wall regression pass.
- [x] Lightweight lateral leg animation and independent upper-body firing. Runtime IK removed.
- [x] Landmark camera cue at the original OSM Dragon coordinates. Closest point 13.647 m at route metre 262.5. Corrected camera capture shows both monument and pilot; scenic cue temporarily reduces pilot screen occupancy.
- [x] Distinct single/dual/triple pistol, ammunition, vest and shield reward displays, periodic float, cached meshes. Actual weapon GLBs change when rewards are acquired.
- [x] Previous 600 campaign results collected; separate XZ pilot batch 60/60 completed: idle/beginner/defensive 0, balanced/aggressive/advanced 10 each. Chapter-only rate and damage upgrade ceilings reduce cumulative DPS; previously earned equipment is retained.
- [x] Final 600 campaign attempts collected, 100 unique seeds per strategy. Complete chapter wins 0/0/0/99/100/100. Peak median nominal DPS 393.66; remaining strategy imbalance documented.
- [x] Isolated 5×60-second mixed-load benchmarks completed both before and after instance upload optimization. Final FPS 59.98/59.67/58.93/54.94/44.75 at 25/50/100/150/200 drones. Transition max 216.6 ms; target remains open.
- [x] Final optimized renderer quality gate passed (15 ESLint warnings, zero errors, strict TS, format, dependency cycles, tests and build), 29/29 browser scenarios passed again. Source commit `9b7e48e17e386afa5c1bd4eb00de4468d273b92f`, verified remote SHA and GitHub Actions Quality 52416146655 success. Final evidence and documentation prepared for delivery.
- Previous 600 campaign results: 0/0/0/12/100/100 completions, 100 per strategy. Previous quality and 29 browser tests passed.
- Normal-speed XZ defensive browser run completed 576.047862 m at 269.58 simulation seconds, 140 HP, 3 lives, all 4 choices, 251 drone hits, 22 capsule hits, 23 building hits, zero terrain hits. Report `artifacts/v0.9.6/gameplay-results-defensive-owner-xz.json`, video `artifacts/v0.9.6/videos/complete-sector-defensive-owner-xz/page@525b45c3fd9b18af62a0c76cc639cdc2.webm`.
- Browser suite 28 passed, one interrupted by reload during edit; isolated rerun of both V0.9.6 scenarios passed 2/2.
- Full rerun after final reward GLB integration: 29/29 PASS, including all fourteen scene boundaries. Coverage 49.98% lines / 84.04% branches for the owner XZ revision. Original weapon assets tested in the capsule and after actual acquisition. Intermediate remote and local SHA match `9b5f87856894cb150e0798d5126b54dc39a99e76`; GitHub Actions Quality run 52408833525 passed.
- [x] Late acceptance audit reproduced unavailable planned rate rewards after the chapter cap was reached in an earlier pair. The planner reserves maximum capped weapon acquisition across previous mutually exclusive choices before the sector starts, preserving authored shield health and avoiding reward replacement/pop-in. Regression enumerates all reachable earlier choice paths in each of the fifteen sectors and passes.
- [x] All 600 campaign attempts on the corrected reward planner finished; strict unique seed count verified, 100 per strategy. Chapter wins 0/0/0/99/100/100. Raw `artifacts/v0.9.6/balance/owner-reserved-600/`; committed summary `evidence/v0.9.6/owner-reserved-balance-summary.json`. Earlier 600-run evidence is separate. Source SHA `47f06158178318cde04dd554a9a5614ccd163ccd` matched remote, GitHub Actions Quality 52417131486 success, local quality and 29/29 final Playwright scenarios passed.

## Release acceptance status

Owner-requested XZ combat, directional locomotion, camera cue, distinct reward models, reward validity, all route audits, complete campaign simulation and automated/browser verification are implemented and backed by evidence. Remaining acceptance gaps are not marked completed: exact individual guardian collision silhouettes and weak-point art, balance parity and beginner sector 3 difficulty, capsule timing target for every loadout, verified physical geographic connector clearances and continuous route integration, high-load/transition performance targets and physical phone tests. The active chapter is playable and the final V0.9.6 engineering delivery is synchronized on develop; commercial visual and gameplay acceptance remains with the owner. No V0.9.7 implementation has started.
