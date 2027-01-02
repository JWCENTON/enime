# V0.9.9.1 — Aleja Gwiazd package 02

## Implementation

Baseline 674472c06bb6c61732e687cd02ff8b737608276c. The owner specifications LOCAL-ALEJA-02.md and PANCERZ.md were read; ALEJA-02.patch passed `git apply --check` and was applied. All fourteen supplied GLBs match the original package SHA-256, including the replaced Aleja architecture. The original Stage 1 model files and geographic route are untouched. The exact baked court texture was copied and independently reproduced byte-identically using the supplied script (Node 26 does not accept the removed `--experimental-transform-types` switch; use plain `node scripts/bake-aleja.mjs`). The material uses UV channel 1, flipY false, and sector-owned texture disposal. The original supplied generator is stored in `tools/blender/aleja02/build.py` with repository-relative export path. Neither workshop preview nor reference art is bundled.

The six-second impulse preserves firing, suspends eligible ordinary drones and prevents their contact damage. One additional group arrives after 0.35 seconds with a 0.6-second visible descent cue; a five-unit chevron is scheduled at 124 m. The existing 14-entity cap remains authoritative. The physical model and projectile eligibility become active together. The standard reward pairs are rate/armor, damage/max health, double/shield; partial-health checkpoints retain meaningful repair and existing capped-reward validation. The shared capsule renderer uses six authored icons, sphere glass, cracks and retirement. The four pistol variants use their actual Grip and muzzle nodes. Eight sampled WalkFire phases on each pilot and all four weapon variants measure at most 0.0165 m muzzle discrepancy against the deterministic launch origin. Armor uses existing pearl ceramic shoulder pieces and a visible V composed from two shared kit meshes, gated by the actual armor level; Stage 1 and other sectors keep their original silhouettes.

The existing guardian controller now stages Zadlo in krk-02. Its three supplied LODs, 195 HP, lateral and depth movement, alternating physical laser ports and separate warning/impact phases are integrated. No missiles originate in the sector. The final defeat is resolved once and presented through the existing visual finale before results. The shared XZ weapon rules, route distance, pilot locomotion, save schema, campaign map and other sectors remain compatible.

## Deterministic and browser verification

- All eleven seed-42 trials (ten three-star combinations plus skip-all) completed at the physical endpoint. Pulse exactly 360 60 Hz steps. First viable wave had up to 13 threats; all trials respected the 14 cap and had 1–2 laser attacks. Health after victory ranged 60.80–75.08, compared with skip-all 70.32. The additional wave makes the pulse a tactical opportunity, not a guaranteed health improvement.
- Twelve additional trials (two seeds 12345/2027, both pilots, early/late/skip) completed, final HP 56.04–72.70. These are deterministic strategy probes, not a measured human success rate.
- `npm run quality` passed including unit, integration, regression, architecture, strict/domain typecheck, zero-warning ESLint, Prettier, build and exclusion of diagnostics. The original Stage 1 characterization digest and isolated sectors 3–16 digest both match baseline. New tests: `tests/regression/aleja-02.mjs`, `aleja-muzzles.mjs`, extended `star-avenue.mjs`.
- Initial full Playwright run had 57/59 passed, two timeouts during development reloads; the subsequent targeted suite including both failures passed 16/16. All fourteen sector transitions, persistent checkpoint/replay and installed mobile menu cases were exercised. Final CI reruns the full suite.

## Actual game

Final-source recordings at normal speed (no invulnerability, no artificial HP) use a legitimate Stage 1 completion checkpoint; the NOVA fixture keeps identical progression and explicitly selects that pilot in the checkpoint. Both completed the 217.571 m route with three lives, three stars, guardian destruction and visible result. KAI 390x844: HP 92.578, minimum 67.578; 6,417 frames / 110.51 s, 58.07 FPS, p50/p95/p99 16.7/16.8/17.0 ms. NOVA 430x932: HP 97.219, minimum 72.219; 6,313 frames / 109.41 s, 57.70 FPS, 16.7/16.8/33.4 ms. Both recorded 13 simultaneous enemies and exactly unchanged HP throughout the pulse. An additional NOVA run choosing rate/health/shield completed with 106.98 HP and three lives. The final guardian repair is the pre-existing victory rule.

- Videos: `artifacts/v0.9.9.1/videos/release-390.webm`, `release-430.webm`, `aleja-nova-430.webm`; JSON frame telemetry accompanies each.
- Actual HUD/capture frames: `artifacts/v0.9.9.1/screenshots-final/release-{390,430}-{pair1,pair2,pair3,before,plate,pulse,reinforcement,after,plaza,guardian,laser,end}.png`. Alternate NOVA screenshots have `nova-430-` prefix.
- Source package preview inspected against actual RAVEN/old plaza and current Zadlo/court captures. The new star inlay and facade storefronts are visible in portrait; laser emanates from the side port; armor shoulders and upper back V plates are visible on both pilots. Distant environment and glass/reflection fidelity remain below the supplied artistic reference. Physical phone performance and commercial visual approval remain open.

## Performance and transfer

Actual elapsed rAF frame measurements, Intel UHD 620 Direct3D11, MEDIUM, 390x844 DPR 1, each 5 s warmup / 60.0162 s active measurement. The sustained population is configured explicitly and replenishes ordinarily through the diagnostic capability.

| Target drones | Frames | Mean active / visible | FPS | p50/p95/p99/max ms | Mean calls / triangles | JS heap |
|---|---:|---|---:|---|---|---:|
| 12 | 3493 | 11.98 / 10.34 | 58.20 | 16.7 / 16.8 / 16.8 / 733.4 | 83.41 / 199454 | 142.84 MB |
| 14 | 3545 | 13.98 / 11.97 | 59.07 | 16.7 / 16.8 / 16.9 / 383.2 | 81.95 / 200588 | 142.98 MB |

Compared with V0.9.9 12-drone 58.45 FPS / p99 16.8 ms, sustained performance is similar. Long frame spikes remain, including 4 and 3 frames above 100 ms respectively. The 14-drone run held close to the full population. Replay memory samples 128.30/116.68/130.96 MB JS heap with identical 289 GPU geometries and 52 texture resources; no monotonic growth in these three samples, not a long-term leak proof. Raw benchmark files are `artifacts/v0.9.9.1/benchmark/BENCHMARK_012-MEDIUM.json` and `BENCHMARK_014-MEDIUM.json`.

Fresh local production preview transfer measured 22,529,970 bytes Stage 1 and 23,564,995 bytes Stage 2, including 15,623,424 bytes of GLBs in Stage 2. Compared with 22,765,898 bytes in V0.9.9, the increase is 799,097 bytes (3.51%). Stage 1 GLB transfer remained exactly 12,111,216 bytes. Model GLBs and baked texture are only requested by Aleja. The historical 15 MB total transfer target remains unmet. Raw resource entries: `artifacts/v0.9.9.1/production-transfer.json`.

Source commit `8d563e16caec69785e7d8f15d746f545d8e412cc`; local quality and GitHub source Quality job passed. Final develop synchronization includes this release report and compact evidence; final CI status is recorded in the delivery report.

Additional final-code recordings `artifacts/v0.9.9.1/videos/finale-390.webm` and `finale-430.webm` retain the entire 1.25 s defeat presentation. Both pilots completed (90.198 and 104.22 HP, three lives). Decoded final frames at 109.60/109.90/110.20 s for KAI and 111.27/111.57/111.97 s for NOVA confirm the explosion before the result overlay. The final regression additionally asserts zero damage during pulse, no missiles and cap 14 on every simulation step, and alternating authored laser port origins; all eleven seed-42 trials passed. The twelve extra seed/pilot trials were repeated after the muzzle calibration and all completed.
