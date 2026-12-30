# V0.9.8.2 — Wawel review

Owner specification: `references/ENIME-V0982/EnimeReview0982/LOCAL_TASK.md`, `ENIME-Stage1/EnimeStage1/LOCAL_TASK.md`, `ENIME-Heroes-Walk/Heroes/LOCAL_TASK.md`. Baseline 9d1a75e. Existing sector and save architecture retained.

## Combat and reward changes

The cause of rail-blocked shots was a planar swept footprint test that treated every prop as a full-height ballistic obstacle. Footprints now carry explicit obstacle identity, kind and ballistic eligibility. Movement still sweeps all solid props; projectile occlusion only sweeps eligible walls/buildings, with a recorded blocker identity and distance. Both projectile sweep and its auxiliary target-clear check share this rule. Stage-one curves were tested using eight separate actual simulation attempts starting 24 m before the selected offer, from the opposite/center lane with normal lateral steering and the initial pistol. No threats were staged for these isolated obtainability checks.

| Pair distance (m) | Required hits | Left opening time (s) | Right opening time (s) |
|---|---:|---:|---:|
| 71.5 | 4 | 8.78 | 8.78 |
| 112.810 | 5 | 6.92 | 7.53 |
| 147.007 | 6 | 4.45 | 4.45 |
| 159.745 | 6 | 4.45 | 4.45 |

All eight offers were physically collected. The fixed entry checkpoint health determines whether repair has any benefit; at full HP, the deterministic existing reward pool supplies an alternative, before any capsule enters view. Partial health retains repair. The old non-Wawel digest 78b7ec17d492fd54bb835bd94d1e046da76415ceffcacc337c2a0a369f9e4bba was independently reproduced by removing only the entry-health input in a temporary verification, proving the new 78049847b942bbcb3128899b9d106e95f6e65410eebe79cc0035574703 is the intended offer change. Previous characterization 83becb... is retained in `behavior-baseline-v0981.json`. The new 35841a8f6a0dce8c4f8b02187f30857b992194e7c49b0644f6c2e695ffd03a83 also reflects the approved Wawel flight/muzzle/reward/guardian changes.

The reward view now uses spherical transparent protection, existing icons/crack layers and pooled fragments. Laser rendering consumes the same domain lock and emitters, with a dashed warning, supplied beam/flare textures, bright core and 160 ms pulse plus fade, and one damage decision. Drone facing now consumes authoritative headingYaw, distinct from lateral velocity, and previous yaw is captured for eye sweeps. Guardian floating label is suppressed in favor of the HUD, and eye help disappears on first damage. Tutorial and later scouts descend from distant approaches. Wawel remains laser-only. Dragon event retains its 2 s physical attack and the last reward is before its framing cue.

## Presentation

The exact provided opening image is preloaded, with minimal initial HTML styles and a portrait gradient. Existing eight discrete menu images and validated save coordinator retained. Both supplied WalkFire GLBs have been integrated into the Wawel model selection, with displacement-driven stride, existing directional lower-body layers, independent upper-body pose and Grip_R attachment. A direct GLB sample of five phases per pilot measured pistol socket local X -0.226/-0.202 m, Y 1.364–1.385 m and forward 0.957 m. The shared simulation mount uses mean lateral 0.214, height 1.375, forward 0.6656 plus model muzzle length. This preserves immutable world velocity; actual animation-phase and pilot-specific muzzle differences remain small and are documented. Other sectors retain their previous models.

Stage1 kit comparison: selected watchtower, flower trough, maple/poplar LODs, distant river launch, pavement texture, beam and flare. Original mapped castle, river shader, lamps, rail system and remaining trees retained. The selected assets are versioned and their original manifests/scripts preserved. Low-detail generic props and duplicate river-surface models are not used. The left-side benches are removed from both presentation and collision data, retained benches face the promenade. A shared authored list places the additions beyond the playable lanes. The visible road continuation follows the earlier source route outside the physical finish. Wawel route and 15 existing sectors retain their metric length; the first sector's internal lane audit remains valid. The final environment is still stylized and substantially short of the reference's fine material/vegetation detail.

## Verified evidence so far

Local quality passed through production boundary, including the new reward test. The complete normal-speed NOVA browser recording, `artifacts/v0.9.8.2/videos/wawel-v0982-real-time.webm`, achieved 137.77 s simulation time, 140.77 s wall clock, 35.25 HP, three lives, two physical Dragon kills, no page errors, sector 2 transition and checkpoint reload. Extracted actual frames 2,12,25,35,45,70,82,84,85,100,110,125,136 s. Final design revision moved the tower further along the route into the arena view and smoothed the visible continuation; screenshots verified visually. The recording predates this last decorative revision. The final full browser suite and benchmarks remain in progress.

Final follow-up source: added guard-facing textured laser plane, phase-limited upper-body recoil, nearest-pair label strip, explicit two-open offer prompt, 4.2 m paving texture scale, extended stone railing and smoother final bend. A second full actual normal-speed recording on this version completed in 126.40 simulation seconds, 128.05 wall-clock seconds, 50 HP and three lives. The Dragon physically destroyed two drones; no runtime errors; the sequence includes sector 2 transition and checkpoint reload. `artifacts/v0.9.8.2/videos/wawel-v0982-final-real-time.webm`. Local quality passed including 161-module dependency audit, all regression/integration/domain/architecture checks, production build and diagnostic exclusion. Prior full Playwright run before this last presentation iteration was 34/34. Final benchmark and browser suite still running.
