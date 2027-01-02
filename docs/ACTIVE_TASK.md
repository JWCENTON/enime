# Active task — V0.9.9.5 / 05B (baseline d196fc4)

- [x] Read ENIME-Stage2-05B.md and owner override permitting Wawel visual improvements.
- [x] Shared campaign object catalog and hybrid vegetation in both sectors; vessels, wall and scenery.
- [x] Straight pickup windows, five unique stars and bounded pulse extensions; all 32 subsets, 12 choice/lane combinations.
- [x] Guardian escort lock, shared shield visuals and directional protection; both normal runs completed with all five stars.
- [x] Quality, regression, E2E initial plus targeted retests, both pilot recordings, Wawel completion/replay, matched visual comparisons, 12/14 GPU benchmark, five resource cycles and cold transfer.
- [x] Documentation and final source synchronization completed. Final remote SHA and both CI job results are verified in the delivery report.
# Active task — V0.9.9.4 Aleja vegetation 05 (baseline 22f7bf3)

- [x] Read package instructions, verify atlas hashes and package geometry test, inspect both reference sheets, capture 48 baseline views.
- [x] Integrate shared atlas loading, deterministic placements, static batches and spatial tree LOD; isolate Stage 2.
- [x] Owner corrections: frontal magnetic shield, entry terrace overlap and relocate pickup locations out of bends; verify all paths.
- [x] 48 matched visual pairs, both real-time gameplay completions, five scene-switching cycles, production transfer, 12/14 sustained hardware benchmark, local quality and source CI Quality.
- [x] Release report and compact evidence prepared; source synchronized. Final SHA and CI verified in the delivery report.

# Active task — V0.9.9.3 HUSARZ 01 (baseline 5e9f06c)

- [x] Clean develop; read LOCAL, inspect reference renders and patch check passed.
- [x] Integrate all eleven byte-identical GLBs, entry geometry, eight tree modules, pilot-specific weapons and effects; strict/lint/format/build passed on integrated source.
- [x] Pulse release clears 3–9 frozen units in ten paths without damage; two-phase guardian, 100 shield HP, hit flashes, escorts, both pilot socket fits, shield colors and manifest pass. Three real replay chains pass after correcting the test to compare semantic save state on resume; byte identity during replays verified.
- [x] Full quality, 64/64 Playwright including 14 boundaries, both normal-speed pilot recordings, replay chain, decoded visual review, matching comparisons, final 12/14 sustained hardware benchmark and production transfer complete.
- [x] Source synchronized; release documentation, additional regression tests and compact evidence prepared. Final SHA and both CI results verified in the delivery report.

# Active task — V0.9.9.2 Aleja Gwiazd (baseline d7fee23)

- [x] Clean baseline; read package instructions; patch check passed.
- [x] Integrate patch, 13 byte-identical GLBs, asset loading and reward pickup feedback.
- [x] Combat shield and overkill at four frame rates; both rigs and all four weapons, six fitted parts per pilot, all three enemy LODs inspected, eleven star paths and 24 further full probes completed. Browser pickup and skip pass; final prompt layout inspected at both portrait sizes.
- [x] Local full quality PASS and baseline digests intact; 61/61 browser tests including all 14 transitions. Both normal pilot recordings complete (KAI keyboard, NOVA touch), 12/14 hardware benchmark, production requests for all 13 GLBs, decoded review and comparison done. Final notice correction passed the full quality gate and focused browser tests; isolated Blender generator check passed with matching model topology counts. Two contended final-code benchmark repeats and one quiet repeat completed; quiet performance recovered to 58.87/58.15 FPS. All raw samples and host contention are documented.
- [x] Release source and compact evidence prepared; source SHA synchronized and both CI jobs succeeded. Two follow-up runs hit the inherited replay aggregate timeout while 60/61 tests passed. The scenario-only time budget was corrected and both replay cases passed locally. Final SHA and both CI results are verified in the delivery report.

# Active task — V0.9.9.1 Aleja Gwiazd (baseline 674472c)

- [x] Read LOCAL-ALEJA-02.md and PANCERZ.md; clean develop baseline; patch check passes.
- [x] Apply patch; integrate 14 GLBs (including architecture replacement), exact baked court texture, generator and export path. Re-bake byte-identical.
- [x] Six-second pulse and arrival, 14 cap, no missiles, revised rewards including repair for damaged checkpoints, new weapon mounts (both rigs max 1.65 cm error), shared armor kit V plates, ŻĄDŁO laser ports and finale. All ten combinations and 12 extra seeded trials completed.
- [x] Local quality PASS; 57/59 initial browser cases, both timeouts recovered in 16/16 targeted suite; all 14 transitions. Final simulation and authored muzzle/armor tests, both pilots normal full recordings including explosion, 12/14 hardware benchmark and production transfer complete.
- [x] Source commit 8d563e1 pushed; GitHub source Quality succeeded. Release documentation and compact evidence prepared; final remote and CI verification recorded in delivery report.

# Active task — V0.9.9 Stage 2 / Aleja Gwiazd (base a5d0328)

- [x] Read LOCAL-ALEJA-01.md, inspect approved reference, check and apply ALEJA-01.patch. Preserve krk-02 and Stage 1.
- [x] Separate Cloudflare preview config commit fa3a787, build and Wrangler dry-run passed after workspace-cache/esbuild permission recovery. No manual deployment or merge to main.
- [x] Offline geographical candidate: 217.57 m from exact Wawel endpoint, shared OSM/NMT coordinates, zero route validator issues across three lanes. Route data and original geographic inputs retained.
- [x] Integrate independent terrain/promenade/plaza, existing reusable modules, river, scenery and blue-hour lighting. Confirm actual geographic continuity, collision and visual quality.
- [x] Five stars and optional three-second pulse, all ten combinations, no duplicate activation, no damage from stopped drones, safe resume, pause/retry/replay, and a physically approaching wave for early/late activation. Preserve existing guardian.
- [x] Local quality and production build; all ten physical steering combinations, normal Stage 1 -> 2 and Stage 2 footage at 390/430 without invulnerability; inspected video frames. Sustained hardware benchmark recorded.
- [x] Full browser run 58/59, isolated failing startup and all 18 relevant scenarios passed on final source (19/19). Final production transfer and quality verified. Source commit 2a48f23 pushed.
- [x] Isolated final 12-drone benchmark 58.45 FPS, decoded final recordings reviewed, final release report and evidence prepared. Source Quality CI successful.
- [x] Release source, documentation and compact evidence are prepared for final develop synchronization. Final remote SHA and CI result are verified in the delivery report.

# Active task — iPhone installed menu hotfix (base 0a89090)

- [x] Check and apply `references/IPHONE-MENU.patch`, with menu-only dynamic viewport sizing extended to normal browser mode.
- [x] Cover installed-mode CSS, safe-area insets, dynamic screen heights, existing checkpoint, and clickable campaign map in browser regression tests.
- [x] Local quality and 11/11 relevant E2E scenarios, including Chromium and WebKit, passed; screenshots inspected. Commit/push and CI verification complete the delivery workflow.

# Active task — V0.9.8.10 (base 79f77a5)

- [x] Read owner package and apply checked WAWEL-09810.patch.
- [x] Regenerated full-material GLB via Blender 5.3.1; raycast isolated the actual roof on footprint 295381707; corrected the wall cap and compared 30 exact views.
- [x] Dragon timing and fairness regression; normal KAI run shows telegraph 186.12 m, fire 190.96 m, 3 scenic kills, complete 195.36 m.
- [x] Five separate direct collisions 240 -> 230 at four frame rates, armor stays 240, material flash all five arcs across LOD. Browser diagnostics show the actual red LED geometry.
- [x] Final-source quality, 51/52 initial E2E + successful isolated boundary retry, 14 boundaries, two full normal-speed KAI runs, inspected decoded frames, 30 comparison pairs and five-light diagnostics; 2 sustained hardware benchmarks.
- [x] Implementation and release verification documented; source pushed to develop at 2b11e20 and remote matched. Final evidence commit and CI completion are the remaining delivery checks. No sector 2 expansion.

# Active task — V0.9.8.9 (base 1a421ac)

- [x] Read LOCAL-WAWEL-0989.md, check and apply WAWEL-0989.patch.
- [x] Correct tower silhouette offline, closed hipped roof, retaining-wall connector cap, metric footprint; 74 portrait comparison sheets inspected.
- [x] Authoritative guardian defeat and eye anchor, elapsed visual clock, compact result, replay menu exit, country map and pilot identity. Full local E2E 52/52 passed; final preparation gate verified in six additional targeted tests.
- [x] Quality, Playwright, actual full sector recording, 430 finale, map/replay/selection, decoded visual evidence and sustained 60 FPS benchmark completed.
- [x] Documented implementation and evidence; final release evidence commit and CI closure follow the standard develop workflow. No V0.9.9.

# Active task — V0.9.8.8 (base e6a190f)

Owner LOCAL-WAWEL-0988.md and WAWEL-0988.patch read; check and application succeeded. Baseline 390/430 portrait comparisons captured at exact route and lane positions. Preserve Crisp menu, map, weapons, XZ controls, rewards and previous sectors. No V0.9.9.

- [x] Tower geometry, materials, normals, UVs and joints; actual camera comparison and offline correction.
- [x] Lamp LOD and emissive readability on both sides; mobile-friendly shared materials.
- [x] Wawel ordinary wave separation, scenic event protection, all lanes and imperfect aiming; guardian entry warning and full final reward duration.
- [x] Court terrain/vegetation clearance, distant background, sky and active visual water time.
- [x] Quality, all 49 browser scenarios including 14 transitions, actual normal-speed recording, comparisons and sustained 12-drone benchmark passed. Timed event comparison complete in both portrait sizes; actual lane samples confirm zero ordinary threats and three scenic kills.
- [x] Documentation and evidence complete; implementation commit pushed with both Quality and E2E successful. Final evidence commit follows the same develop workflow.
# Active task — V0.9.8.7 (base 38c8e27)

- [x] Verify applied patch: advance the encounter by 5.5 m at 2.2 m/s. Camera lane checks, 15/30/60/120 FPS, pause, restart and three scenic kills passed.
- [x] Verify applied patch: stop railing and collisions before the court. Terminal post centre clearance 0.507 m. Use fuller foliage behind the arena and separate masonry treatment for tower foundations.
- [x] Inspect tower with/without generated plinth and normals; source GLB reconstructed in Blender 5.3.1. Regression detects 976 original overlapping same-facing brick/limestone triangle pairs and zero after. Filter foliage penetrating mapped footprints, offline river mask corrects terrain intrusion. Capture 390/430 and all four Dragon lanes. Local quality passed; source pushed.
- [x] Complete normal-speed recording with sector 2 transition and checkpoint-preserving replay; inspected ordinary drones do not obscure the event; comparable 12-drone benchmark 60 FPS; local Quality and Playwright 49/49, including 14 boundaries. Evidence and documentation complete; final develop CI verification follows the release commit.

# Active task — V0.9.8.6

Baseline 3e6f90eb7375877a04e988a77c40fb077730ed24. Read owner ENIME-V0986-LOCAL.md, AGENTS and current architecture. Existing source portraits are cropped at thighs; owner video absent (only Dragon and FX videos locally). Baseline first scout active 0.75 s, warning 0.917 s, pulse 2.117 s (1.367 s after active, headless visible predicate).

- [x] Deferred final reward and physical guardian eligibility, lifecycle and HUD tests; 2/2 browser reward scenarios passed.
- [x] First scout reaction time 2.933 s, warning 1.217 s; earlier Dragon and all four actual lane checks plus camera regression, each with three kills.
- [x] Owner final menu correction: exact original Crisp images, CSS bottom 24% alpha fade, all sixteen angles tested and visually inspected. Arm animation and shield presentation implemented and inspected in decoded gameplay. All PNG hashes match approved Crisp HTML.
- [x] Golden hour material, lamps, drone lights, masonry and shoreline refinements; actual 390/430/360 evidence and BEFORE/AFTER comparison inspected, remaining fidelity/flicker limitations recorded.
- [x] Quality, full CI E2E on implementation + camera source, local 48/49 and targeted 6/6 after restart, both normal-speed reward choices, final camera recording, benchmark repetitions, loading profile and documentation. Both pilots separately inspected with final shield envelope. Final evidence and source closure follow the same develop CI workflow.

Open acceptance gaps: user-video flicker not reproducible, visible Wawel fidelity below reference, first reward tutorial isolated long frames, restart-sensitive desktop performance, physical-phone measurements and inherited geography gaps. Clean final sustained runs 60 FPS. No V0.9.9. See V0986_RELEASE.md.

# Active task — V0.9.8.5

Baseline 60ef2f7; authoritative V0985 local specification read. Reproduced replay map bug: active 01 instead of 02 in actual browser. Existing V0984 normal-speed evidence is visual baseline.

- [x] Replay map and direct restore, completion results, saves; baseline bug reproduced and corrected browser scenario passed.
- [x] Shared intro and pause/skip in both phone sizes; production video verification passed for natural end, skip and checkpoint return.
- [x] Offset first scout, three physical reward pairs, remove repeated shield from later offers; all six offers reachable in physical regression.
- [x] Scenic laser salvo, later Dragon event with three physical kills, 251.978 m route extension and terrace; regression passed.
- [x] Shield envelope, left-arm gait, named modules, facade frames, left-bank lamp rhythm, sky and canopy mask. Visual iterations reviewed; remaining visual gaps pending owner acceptance.
- [x] Actual normal-speed complete sector and replay recording; 100 HP, three lives, gold, three Dragon kills. Four 60-second sustained runs all 60 FPS. Source pushed, source quality CI pass.
- [x] Court atlas bleed diagnosed from GLB UVs and corrected; actual 390/430 finale screenshots inspected. Comparison sheets, decoded video frames, final loading profile and five sustained benchmark results saved.
- [x] Full final local 46/46 (repeated after observer correction), timing subset 26/26, additional first-Scout and 15/30/60/120 FPS Dragon pause/restart tests. Final quality passed and source synchronized.
- [x] Final-source full 145.383 s gameplay (three rewards, 100 HP, three lives, gold), actual production intro/replay, decoded event/finale and final post-record 60 FPS benchmark.
- [x] Final implementation SHA 2af022a: GitHub Actions run 52765098907 Quality and E2E both succeeded. Documentation closure prepared for develop and subject to the same CI.

Open acceptance gaps: visible Wawel fidelity (especially start skyline, wall detailing and distant shore), some shield-rim poses, no reliable reproduction of the named owner-video flicker, physical phone measurements, 22.690 MB mission assets and inherited 14 sector geography gaps. No V0.9.9. See V0985_RELEASE.md.
# Active task — V0.9.8.4 Golden Hour

Baseline 351cf89. All six packages and master specification read. Original reference artwork and baseline V0983 evidence retained.

- [x] Combat arrival, Dragon three-kill regression, guardian impact categories, shield HUD and atlas effects implemented; tutorial browser test passed.
- [x] Replay history and isolated session implemented; three real map returns and reload preserve the checkpoint; skeleton texture leak fixed and 77/77/77 textures verified.
- [x] Golden Hour 01 sky/water/lamp assets and 02/03 named-module architecture integrated; actual 390px screenshots inspected; sky and skyline iterated.
- [x] 04 named tree/shrub batches, 05 conforming rosace and terrace props, 06 atlas overlays integrated; final terrace floating plate corrected after screenshots.
- [x] Actual 390/430 visual comparisons, 12 staged timing cases, three 60 s runs plus post-record run, load measurements, two full recordings and replay recording. Final-code quality and 3 session tests passed; all 14 transitions passed on the first implementation. Source commit 383a296 pushed; full local quality and 42/42 E2E passed. Final three sustained runs and post-record run all reached 60 FPS; final code loading retested; strict audit logged inherited gaps. Both source CI jobs passed on 383a296; final CSS-only follow-up 07a22dc built and recorded.
- [x] Final artifact inspection and documentation closure: decoded full/replay recordings reviewed, shield acquisition/consumption recorded, actual sector 2-to-1 replay and campaign restore verified byte-identical. Source GitHub Quality and E2E passed; documentation closure follows the same develop workflow.

Remaining acceptance gaps: intermittent long-frame regression outside clean runs, simplified architecture and reflections, physical-phone measurements, inherited 14 geography gaps, and owner visual approval. No V0.9.9. See V0984_RELEASE.md and OPEN_BLOCKERS.md.

# Active task — V0.9.8.3

Baseline 21b55cb, develop; authoritative ENIME-V0983-LOCAL.md read, original references 01–03 reviewed. No V0.9.9.

- [x] Frame timing: final full recording max 17.3 ms in reward-to-fire window; 12 cold/warm and recording/no-recording staged cases completed. Six miss the 50 ms target; raw evidence retained, exact owner video absent.
- [x] Shared ISKRA engagement eligibility and approach presentation; slope/threshold/occlusion test passed.
- [x] Capsule locations 57/91/123/155 m; 128 physical reaction/position/firing-phase trials passed, all eight offers accessible.
- [x] Startup, resume and overlay lifetime; actual sector 2 exit/reload and browser regressions pass.
- [x] Shared category glow, narrower Dragon stream, shared promenade edge, terrain/foundations and soft tree shadows; comparisons and actual 390/430 visual inspection completed. Art gaps documented.
- [x] Quality and 39 browser tests passed (37+2); final full recording, decoded sample inspection, seven sustained benchmark runs and strict route audit collected. Source commit 3b9eab2 pushed; CI 52725462193 quality and e2e succeeded.
- [x] Final evidence package prepared; source SHA and both source CI jobs confirmed. The evidence follow-up is subject to the same develop workflow.

Open acceptance gaps: some staged maximum frames exceed 50 ms; long-running hardware slowdown remains restart-sensitive; completion transition waits for prepared resources; physical phone performance, visual reference fidelity and the inherited 14 sector geography gaps remain unaccepted. See V0983_RELEASE.md.

## Prior release record
# Active task — V0.9.8.2

Baseline develop 9d1a75e. Read authoritative EnimeReview0982/LOCAL_TASK.md and Stage1/Heroes LOCAL_TASK.md. No V0.9.9.

- [x] Ballistic vs movement footprints, blocker diagnostics, reachable reward pairs and useful health rewards.
- [x] Capsule bubble, safe labels, pause and Dragon separation.
- [x] Drone descent, guardian orientation/eye and laser effects, event frame timings.
- [x] Fast startup, valid resume, intro and menu framing.
- [x] Compare Stage1 and Heroes assets, walk and muzzle agreement, terrain and finale art.
- [x] Quality, regression, browser, 14 transitions, full video, three benchmarks, documentation and Git/CI.

## Prior release record
# Active task — V0.9.8.1

Baseline a1356e72e04d19a1d32f7a0149858617976f74f4, develop. Authoritative `references/ENIME-V0981-LOCAL.md` was located and read in full. Preserve earlier accepted behavior except explicitly approved changes. No new cities.

- [x] Baseline status, AGENTS, architecture, reference inventory; baseline quality passes.
- [x] 1. Immediate menu; lazy sector load, hidden angles, requested views, retry/progress, save resume, production network timing and held GLB test.
- [x] 2. Integrate exact Dragon idle/fire assets with world anchors and existing physical event; supplied capsule shell/glass/icons/crack layers and no duplicates.
- [x] 3. Offline promenade profile, walkable width, terrain blend, full-route furniture, inward benches, rail anchors, physical lamp/prop clearance, open paved finale and route validation.
- [x] 4. Sequential tutorial scouts, first choice after tutorial, static 4/5–6 shot HP, clear mutually exclusive collection and fracture effects.
- [x] 5. Visible laser origins/telegraphs, remove Wawel missiles, aerial eligibility, committed evasive attacks/near misses, armored ISKRA eye-only damage and encounter timing.
- [x] 6. Reusable reference-driven scenery modules, surface and vegetation LOD, architectural landmarks, asset contract and measured transfer/memory.
- [x] 7. Quality, route/obstacle/laser/reward/guardian/persistence regressions, Playwright both pilots and 14 boundaries, seeded strategies, benchmarks, full real-time video and visual comparison, documentation and Git/CI.

Previous release record:

# Active task — V0.9.7.2 and V0.9.8
Baseline 2e7c5a151bd9f7ba31504e6728ce2ca73dfafde9. Owner-approved LOCAL_TASK.md and subsequent reference integration extend scope. No V0.9.8.1.
- [x] Inventory references recursively, ZIP entries and embedded images; read LOCAL_TASK.
- [x] V0.9.7.2 baseline visibility of heavy/missile, committed attacks and avoidance, HP continuity all boundaries, tests, recordings, benchmark and separate commit.
- [x] V0.9.8 offline playable route variant and castle/landmark alignment, collision/render synchronization, route and event schedules, original data retained, 14 route audit.
- [x] Integrate supplied boulevard GLBs with instancing, LOD and baked placement; compare variants.
- [x] Eight discrete original KAI/NOVA views using shared turntable; no 3D menu model.
- [x] Latest Krakow-15 and country map assets and real campaign state, HP/lives, navigation/save/reload, no demo progression.
- [x] Dragon source inventory, compare supplied video and existing 3D event; use hybrid where available, preserve physical event.
- [x] Actual visual checks, full normal-speed recording, three sustained benchmark repetitions, load/memory, source/playable route audit and quality verification.
- [x] Final cloud and facade correction, full released-code video and decoded frames, 33/33 local E2E, source commit CI quality and e2e.
- [x] Clean sustained benchmark repetitions (three 60 FPS final-code runs), final evidence and documentation.
- [x] Final implementation verified on develop (both GitHub jobs succeeded; documentation closure commit to be checked after push).
Missing ZIPs at initial inspection: Pilot/map/Dragon asset archives. HTML contains eight images per pilot and map assets. Use exact embedded artwork; no reconstruction of absent transparent Dragon frames. Bulwary archive already extracted by owner.

V0.9.7.2 CI succeeded on 0a8d4ed. V0.9.8 final route 500.515292 m; all three lanes and 280+ mapped walls verified, source endpoints preserved. Strict route audit reports identical pre-existing sector-boundary gaps on both source and playable data. The normal-speed run completed with 100 HP, three lives, and three event kills. Quality passed. The first 33-test browser run had one obsolete distance assertion, corrected and individually rerun successfully on 7e49340. Final source a66599c passed both GitHub jobs and 33/33 local Playwright. Released-code recording completes in 245.022 s, 100 HP, three lives, three physical Dragon kills. The final-code unrecorded post-capture run was 25.58 FPS, retained in evidence; three clean repetitions after restarting Vite each achieved 60.00 FPS and p99 16.8 ms. Source CI run 52602089938 passed quality and e2e; final local quality and 33/33 browser tests succeeded. Remaining limitations are documented in OPEN_BLOCKERS.md.

Owner follow-up: read `references/ENIME-ISKRA/ISKRA/LOCAL_TASK.md` and `references/ENIME-Wisla-Wawel/Wawel/LOCAL_TASK.md` in full. ISKRA and the Wawel comparison take priority. Actual supplied six ISKRA GLBs, pure laser/eye helpers, eye-only damage, alternating beam sockets and threshold escorts are integrated. Supplied helper tests 6/6; production-path eye/armor/dodge test passed and actual 1/6/12 drone and guardian screenshots reviewed. The legacy finale was obstructed, so the authored variant relocates the end to 227.978 m with 24 m of paved continuation and a longitudinal profile, exact prior/source data retained; the original 500.515 m route was reviewed at 250/280/300/330/350/380/420/450/480/500. New capsule modules and anchored Dragon images integrated; the Dragon is visible in the actual 185 m screenshot after relocation. Stone balustrade and selected linden modules are in the gameplay scene; existing river shader and original castle reconstruction retained. Tutorial and durability changes integrated. Current verification is running, remaining eye/laser edge cases, full actual gameplay, asset performance and documentation pending. The newest source changes have not yet been committed; stage 1 commit eaa4c1d is pushed.


V0.9.8.1 verification: source commit 49b5baf was pushed, remote SHA matched. CI 52638916320 quality and e2e succeeded; local quality and 34/34 browser tests passed. Full normal-speed recording completed with 48.5 HP, 3 lives, and 2 physical Dragon kills. Both pilots in 390x844, 430x932 and 1920x1080 were started successfully. Fracture pool and dimmed unchosen capsule added in follow-up; integration test passed. Final follow-up quality passed; 34/34 local Playwright, actual full recording, and CI 52640730996 quality/e2e passed. First-sector laser and scenery phase completed with documented deviations: other-sector laser conversion, 14 geographic boundary gaps, 60 FPS/15 MB targets and full cache eviction remain open. See V0981_RELEASE.md.

Open release deviations (not marked completed):
- [ ] Convert missile-capable legacy non-Wawel drone archetypes to lasers without removing independent missile encounters.
- [ ] Resolve the fourteen existing geographical boundary gaps.
- [ ] Meet the additional 15 MB transfer budget and eliminate long frame spikes; verify actual mobile hardware.
- [ ] Implement safe cross-sector cache eviction and measure GPU texture bytes.
- [ ] Commercial visual acceptance and additional architectural detail remain open.


V0.9.8.2: local quality passed on first implementation; eight actual reward trials succeeded; full recording and inspected decoded frames succeeded. Final browser/benchmark and Git verification pending. See V0982_RELEASE.md for deviations.


Final V0.9.8.2 source 59e33a2: quality, 36/36 local browser tests, all 14 transitions, two full recordings, four sustained benchmarks and GitHub Actions run 52651925614 both jobs passed. Final evidence is documented in V0982_RELEASE.md and docs/evidence/v0.9.8.2. Open quality deviations remain explicit in OPEN_BLOCKERS.md: exact animation-phase muzzle agreement, fine Wawel art details and lamp-specific baked glow, long frame spikes/transfer, GPU cache eviction, physical mobile measurement and prior geographical gaps. No V0.9.9.
