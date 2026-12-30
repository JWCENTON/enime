# V0.9.5 balance report

## Method

Actual Ascension simulation, HARD difficulty, geographic routes, fixed 1/30 s steps, deterministic seeds 1–100. Isolated runs start with a basic human pilot and fresh equipment; continuous campaigns preserve equipment, health, shields and three lives. Semantic headless visibility is distinct from browser visibility. All ordinary weapons use forward-only aiming.

## Initial forward-only experiment

9000 isolated attempts completed: 100 seeds × 6 strategies × 15 sectors. All 100 aggressive, defensive and advanced runs completed sector 1. Balanced completed 6/100; idle and beginner completed 0/100. No strategy completed sectors 2–15 with fresh starting equipment. This establishes that disabling aim assistance without corresponding encounter tuning created a major difficulty regression.

60 continuous attempts (10 seeds per strategy) confirmed that even retained upgrades did not solve it. Advanced, aggressive and defensive reached sector 2 on all ten seeds but none completed the chapter. The isolated fresh-pistol experiment must not be interpreted as the completion rate of a normally equipped late-sector pilot.

Raw data: `artifacts/v0.9.5/balance/isolated-1798470017988/` and `artifacts/v0.9.5/balance/continuous-1798470551032/`, with `summary.json` in each directory.

## Tuning experiments

The chapter now uses authored impact and heavy-health scaling independent of unlimited level scaling. Early simultaneous scout attack slots are reduced while the visible population and physical approach remain intact. Optional repair versus armor capsules are offered late in longer sectors, and repair versus fire rate is offered in subsequent sectors. Health and shields remain persistent; no automatic recovery or hidden targeting was introduced.

The latest 12 continuous pilot runs (two seeds per strategy, unchanged strategy policies) produced the following highest sector reached:

| Strategy | Seed 1 | Seed 2 |
| --- | ---: | ---: |
| Idle | 1 | 1 |
| Beginner | 2 | 2 |
| Aggressive | 5 | 5 |
| Defensive | 4 | 5 |
| Balanced | 3 | 3 |
| Advanced | 5 | 5 |

No pilot completed the chapter. First-sector accessibility improved and advanced play materially exceeds idle. Sector 5 remains a difficulty spike: runs often die before the boss with depleted health, even with strong weapons. Further tuning must retain forward-only shooting. The final parameter set needs the full repeated 9000-run matrix before release acceptance. Raw tuned sample: `artifacts/v0.9.5/balance/continuous-1798470966766/`.

## Reproduction

`node scripts/run-balance-v095.mjs 100 isolated`

`node scripts/run-balance-v095.mjs 10 continuous`

`node scripts/summarize-balance-v095.mjs <result-directory>`

The runner stores each seed incrementally as JSONL. It records equipment, selections, health, lives, impacts, time to first damage/upgrade, inactivity and completion. Per-archetype attribution and exact visible occupancy require additional instrumentation. No acceptance target is marked achieved from these experiments alone.

## Final authored configuration — continuous campaign

60 attempts (10 seeds per strategy) finished on the final authored damage/attack-slot tuning, preserving equipment, HP, shields and three lives. Conditional completion rates include all retries within a run.

| Strategy | S1 | S2 | S3 | S4 | S5 | Highest reached |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Idle | 0/10 | — | — | — | — | 1 |
| Beginner | 4/10 | 0/4 | — | — | — | 2 |
| Aggressive | 10/10 | 10/10 | 10/10 | 10/10 | 0/10 | 5 |
| Defensive | 10/10 | 10/10 | 10/10 | 8/10 | 0/8 | 5 |
| Balanced | 10/10 | 10/10 | 1/10 | 0/1 | — | 4 |
| Advanced | 10/10 | 10/10 | 10/10 | 10/10 | 0/10 | 5 |

Raw evidence: `artifacts/v0.9.5/balance/continuous-1798472512596/`. No S10 or S15 reached and no chapter completed. The beginner target is missed, including when retries are allowed. Advanced and aggressive tactics now materially outperform idle, but attrition remains excessive around sector 5. Boss fixtures with plausible explicit checkpoint loadouts independently completed all three physical encounters; the residual defect is reaching the encounters through ordinary campaign play with sufficient HP. Do not equate scripted fixture starting equipment with normal campaign progression.

## Final correction following source attribution

The second full isolated matrix completed another 9000 runs (`isolated-1798471469101/summary.json`). Sector 1/2 completion counts out of 100: idle 0/0, beginner 27/18, aggressive 100/100, defensive 100/99, balanced 100/100, advanced 100/100. Defensive also completed S3 100/100 and S4 86/100; all isolated strategies failed S5–15. These runs precede the subsequent authored heavy escort and early recovery corrections.

Per-attempt CombatStats instrumentation identified a concrete sector 5 defect: two diagnostic adaptive seeds lost 41–59 HP plus 16–30 shield points to heavy craft alone, with five heavy contacts and zero heavy kills in representative failed attempts. Scout impacts and missiles added further legitimate damage. Heavy attackers previously bypassed the scout attack-slot budget and regular wave selection could repeatedly introduce heavy hulls. Separate attack-slot accounting and one heavy escort lead per fourth wave now constrain commitment and preserve light crowd density. A first recovery-versus-equipment pair is visible at sector entry from sector 2, without automatic recovery or a forced choice.

Two separate adaptive diagnostic campaigns following the recovery correction completed all 15 sectors with all three lives. The adaptive policy selects actual optional healing/armor when damaged and otherwise prefers weapons, rather than automatically changing difficulty or restoring aim assist. It is an additional diagnostic; the six approved strategies remain unchanged. Raw source telemetry and successful progression: `artifacts/v0.9.5/balance/diagnostic-sources.jsonl`, `diagnostic-escort.jsonl`, `diagnostic-recovery.jsonl`.

The full repeated final configuration matrix is still required to establish statistically meaningful completion rates for this latest correction.

## Final escort/recovery correction — continuous campaign

60 additional continuous campaign runs, 10 seeds for each original strategy. Same policies and fixed time step as prior matrices. Conditional completion among runs that reached the sector (including retries):

| Strategy | S1 | S2 | S3 | S4 | S5 | S10 | S15 | Full chapter |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Idle | 0/10 | — | — | — | — | — | — | 0/10 |
| Beginner | 4/10 | 0/4 | — | — | — | — | — | 0/10 |
| Aggressive | 10/10 | 10/10 | 10/10 | 10/10 | 10/10 | 10/10 | 10/10 | 10/10 |
| Defensive | 10/10 | 10/10 | 10/10 | 9/10 | 0/9 | — | — | 0/10 |
| Balanced | 10/10 | 10/10 | 9/10 | 8/9 | 0/8 | — | — | 0/10 |
| Advanced | 10/10 | 10/10 | 10/10 | 10/10 | 10/10 | 10/10 | 10/10 | 10/10 |

All 20 successful runs retained all three lives. Raw evidence: `artifacts/v0.9.5/balance/continuous-1798473741578/`. Advanced/aggressive can now genuinely finish the chapter, but the beginner and balanced objectives remain unmet. The six baseline policies were held stable, including a sinusoidal balanced movement baseline that prefers weapon choices. The separate adaptive diagnostic exercises health-aware choices. The data indicates that sustained direct offensive lane targeting is too dominant relative to less precise or defense-oriented policies; Further balance experiments should preserve deliberate forward-only aiming and use the same strategy policies. No campaign expansion or forced losses were introduced.

## Final isolated matrix — completed

All 9000 final attempts completed in `artifacts/v0.9.5/balance/isolated-1798473718121/` (100 deterministic seeds per strategy per sector). Combined with the two earlier matrices, 27000 isolated attempts were executed. Each isolated attempt starts with a basic pistol, so late-sector results deliberately stress fresh equipment and differ from retained-progression runs.

| Strategy | S1 | S2 | S3 | S4 | S5–15 |
|---|---:|---:|---:|---:|---:|
| Idle | 0% | 0% | 0% | 0% | 0% |
| Beginner | 27% | 3% | 0% | 0% | 0% |
| Aggressive | 100% | 100% | 0% | 4% | 0% |
| Defensive | 100% | 99% | 74% | 63% | 0% |
| Balanced | 100% | 100% | 0% | 0% | 0% |
| Advanced | 100% | 100% | 0% | 9% | 0% |

S1 mean remaining health: idle 0, beginner 8.55, aggressive 100, advanced 100, defensive 137.50 (armor raises maximum), balanced 91.34. S1 mean first upgrade 10.03 s among non-idle strategies; attack damage begins on average at 26.95 s for idle and 96.67 s for advanced. Maximum no-active-entity interval for advanced 5.57 s in S1; actual visible-screen engagement gaps require separate browser analysis. Per-strategy, per-sector damage source totals, enemy kills/impacts, health/shield damage, reward selection frequencies, ability frequencies, first damage/upgrade times, remaining vitality and lives are included in [final isolated balance](evidence/v0.9.5/final-isolated-balance.json) and [final continuous balance](evidence/v0.9.5/final-continuous-balance.json). Raw JSONL remains in local artifacts.

Continuous campaigns provide the relevant evidence for normal late-sector progression: advanced and aggressive each completed 10/10 with three lives, balanced and defensive did not clear sector 5, idle did not clear sector 1. Beginner targets and strategy parity are not achieved. Keep the current forward-only mechanic; further balance work remains open.

## V0.9.6 initial evidence

The first-sector shields were increased to 30/50/60/70 HP without DPS-based scaling. An explicit actual-projectile test evaluated 224 combinations, including every reachable first-sector reward choice sequence and all nine weapon models with representative low/high damage and rate. Observed stationary aligned destruction times were 0.2–8.217 s. The desired typical 2–3 s is not universal; real travel/occlusion and missed shots add time. Raw data: `artifacts/v0.9.6/capsule-configurations.json`.

A complete browser run on the defense path reached 576.047862 m, defeated Sentinel, collected four rewards, finished at 270.25 simulation seconds with 67.982/160 HP and all three lives. Earlier weapon-focused recordings ended at 387.163 m and 427.643 m. This indicates meaningful defensive value and is not sufficient to generalize completion probabilities; seeded continuous campaigns are recorded separately.

## Vertical engagement correction

An isolated controlled approach audit used the actual Ascension simulation with all nine archetypes and missiles at 1, 3 and 5 m starting heights, on -20%, level and +20% slopes. The player remained centred and fired forward only. Before the final AI correction, 52/90 targets received damage; the downhill plane was particularly problematic. The engagement descent now follows the terrain-adjusted physical firing plane during approach and tracking, and telegraphing requires entering that plane. Shots remain independent world-space trajectories. The same test hit 90/90. This is a controlled unobstructed approach test, not a guarantee of hits in crowded or obstructed gameplay. Raw evidence: `artifacts/v0.9.6/drone-reachability.json` and `drone-reachability-after.json`. The executable test is `scripts/audit-drone-reachability.mjs`.

The first campaign balance batch was deliberately stopped after 502 unique runs because its AI snapshot preceded this correction. Four strategies reached 100 seeds, aggressive 54 and advanced 48. Aggressive won six campaigns and advanced seven. These measurements are retained in `artifacts/v0.9.6/balance/continuous-1798480496210/summary.json` as before-correction evidence, not mixed with any subsequent batch. The old background processes were terminated after the Stop-Process error using taskkill on the five verified ENIME balance worker IDs.

## Owner XZ combat and progression correction

The completed prior 600-run series returned 0/0/0/12/100/100 chapter completions (idle, beginner, defensive, balanced, aggressive, advanced; 100 per strategy). Nominal late weapon DPS was 1275.46 versus initial 15; guardians often died in under one second. A separate 60-run pilot batch after XZ collision and independent altitude behaviour yielded 0/0/0/10/10/10. Beginner reached sector 3, defensive sector 5, while all three weapon-biased approaches completed every run. The new authored chapter limits are fire rate 3.7 and projectile damage 36. Each existing upgrade still applies its published percentage, no earned value is reduced, and post-chapter limits remain unchanged. The change constrains the opportunity pool and does not scale enemies against player DPS. Capsule health remains unchanged. Raw results from the distinct revisions are in `artifacts/v0.9.6/balance/final-600/` and `owner-xz-pilot/`; the final configuration has its own `owner-final-600/` directory.

### Completed final 600 campaign attempts

All six strategies completed 100 unique deterministic seeds using actual simulation, fixed dt 1/30, with persistent equipment, health, retries and three lives. The strict summarizer passed. These strategy agents use simulation coordinates for lane decisions and therefore are approximate play styles, not human skill estimates. Percentages below are conditional on reaching the sector.

| Strategy | S1 | S2 | S3 | S4 | S5 | Highest reached | Chapter wins | Lives consumed |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Idle | 0% | — | — | — | — | 1 | 0/100 | 300 |
| Beginner | 100% | 58% | 3% | 100% | 100% | 7 | 0/100 | 300 |
| Defensive | 100% | 100% | 94% | 63% | 0% | 5 | 0/100 | 300 |
| Balanced | 100% | 100% | 100% | 100% | 100% | 15 | 99/100 | 3 |
| Aggressive | 100% | 100% | 100% | 100% | 100% | 15 | 100/100 | 0 |
| Advanced | 100% | 100% | 100% | 100% | 100% | 15 | 100/100 | 0 |

The chapter cap reduced peak median nominal weapon DPS to 393.66 (69.1% reduction from 1275.46), but aggressive and advanced still dominate these deterministic strategies. Balanced improves materially after the owner XZ change; beginner stalls sharply at sector 3 and defensive at Watcher. The balance objectives are therefore only partially met. No hidden target correction or adaptive enemy strength is used. Full per-sector completion, vitality, reward distributions, damage sources, guardian times and inactivity are in `evidence/v0.9.6/owner-final-balance-summary.json`; raw JSONL remains in `artifacts/v0.9.6/balance/owner-final-600/`.

### Final reward-planner correction and re-verification

An acceptance audit reproduced capped rate rewards being offered after their availability changed within the sector. The planner reserves the maximum possible capped upgrade usage across earlier choice pairs when planning the sector, while preserving the original first-sector four pairs and shield HP. All earlier selection paths are regression-tested. Another complete batch of 600 unique seeded campaign attempts ran on source commit `47f0615`, with the same six strategies and 100 seeds each. It returned the same conditional completion percentages, highest sectors, lives consumed, peak median nominal DPS and chapter completion totals in the table above: 0/0/0/99/100/100. Reward and damage source detail is recorded independently. The final source results are in `evidence/v0.9.6/owner-reserved-balance-summary.json`; raw files `artifacts/v0.9.6/balance/owner-reserved-600/`. This removes the unavailable-choice regression without solving the remaining strategy imbalance. No additional unverified balancing changes were mixed into that dataset.

## V0.9.6.1 behavior parity

No campaign tuning was authorized. Repeated all six 100-seed continuous campaign strategies on the final simulation source. 600/600 records deep-equal to V0.9.6; zero differences. Completed campaigns: Idle 0, Beginner 0, Defensive 0, Balanced 99, Aggressive 100, Advanced 100. Maximum reached: sectors 1, 7, 5, 15, 15, 15 respectively (chapter completion is represented by progression beyond sector 15). No balance claim beyond preservation of baseline outcomes. The intended skill and defense balance improvements remain future design work. Evidence: docs/evidence/v0.9.6.1/final-parity.json and final-parity-digests.json.

## V0.9.6.2 exact behavior parity

All 600 continuous campaign attempts were rerun with the original 100 seeds per strategy, on the actual simulation. Every complete record, including each attempt, combat event, reward, equipment state, damage, life, health, sector, and completion result, is deeply equal to the V0.9.6.1 verified baseline. There are zero differences. No balancing parameters or combat physics were modified.

| Strategy | Identical records | Chapter completions |
|---|---:|---:|
| idle | 100/100 | 0/100 |
| beginner | 100/100 | 0/100 |
| defensive | 100/100 | 0/100 |
| balanced | 100/100 | 99/100 |
| aggressive | 100/100 | 100/100 |
| advanced | 100/100 | 100/100 |

Full-record SHA-256 digests and per-strategy digests match: a06ca24f59d70420b825770449a108e38f1a240fa6f48b6bdcd28f17e668a262. Raw records: artifacts/v0.9.6.2/parity/. Machine-readable evidence: [campaign-parity.json](evidence/v0.9.6.2/campaign-parity.json).

## V0.9.7 Wawel-only tuning
Three six-strategy, six-seed rounds (108 measured sector attempts; actual geographic simulation, fixed 1/30 s). The initial 0.36 impact scale and sparse waves made idle play too safe. More frequent formations, flanking ISKRA, 2–3 simultaneous attack slots and a 130 HP guardian increased pressure. At impact scale 0.64 beginner completion fell to 0/6; reduced to 0.50 for the final candidate. All six final strategies complete 6/6; the sample is small. Idle consumes substantially more health and collects no equipment, so it remains playable but inefficient. Guardian fight median roughly 8 seconds.

| Strategy | Completion | Remaining HP median | Damage median | Kills median |
|---|---:|---:|---:|---:|
| Idle | 6/6 | 44.5 | 94.5 | 101 |
| Beginner | 6/6 | 41 | 87.5 | 98 |
| Defensive | 6/6 | 100 | 3.5 | 117 |
| Balanced | 6/6 | 93.5 | 31.5 | 120 |
| Aggressive | 6/6 | 100 | 7 | 122 |
| Advanced | 6/6 | 100 | 3.5 | 124 |

Script: node scripts/run-balance-v096.mjs 6 stage-one artifacts/v0.9.7/balance-final . Raw JSONL preserved locally (initial, tuned and final directories). None of these trials used invulnerability. The Stage 1 difficulty change is intentional. Isolated behavioral snapshots for sectors 2–16 match the baseline exactly; retained progression entering sector 2 differs by design.

## V0.9.8.1 Wawel balance

36 deterministic HARD attempts after guardian tuning: idle 0/12, beginner 12/12, experienced 12/12. Mean remaining HP 0/77.83/80.10; mean guardian time for successful policies 17.13 s and 14.80 s respectively. The physical keyboard-input run took 125.10 simulation seconds and ended at 48.5 HP and three lives. The autonomous policies are stronger than an untrained user and do not establish population-level difficulty. See `V0981_RELEASE.md` and the raw local `balance.json`.

## V0.9.8.2

Eight actual isolated offer routes tested with initial weapon and normal lateral movement; all obtained before passing. See table in `V0982_RELEASE.md`. Full normal-speed first sector completed with 50 HP and 3 lives. Full-health entry checkpoint replaces ineffective repair deterministically; partial health preserves repair. No broad campaign retuning was requested or performed.
