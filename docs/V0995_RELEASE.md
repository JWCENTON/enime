# V0.9.9.5 — 05B campaign library and Aleja combat

Baseline: `d196fc4bf0b77346c6807ca0c02c9bac6a829d1e`. Owner-approved Stage 1 visual changes; Stage 1 combat, route, camera, dragon, controls, saves and checkpoint rules retain their original contract.

## Shared library

The shared catalog identifies reusable street props, material, anchoring, physical footprint and LOD policy. Both sectors now use the same authored lamps, benches, bins, planters, river posts, railings, masonry modules, surface maps and vegetation atlases. Unique historical buildings and baked facade detail retain their individual models. Window and shop geometry is part of the authored facade assets; standalone shared glazing material/mesh variants remain an extension point. The existing windowed Aleja skyline and paved frontage are reused in the late route backdrop. The catalog is not a newly duplicated asset tree.

`CampaignVegetation` consumes separate deterministic placement layouts. Its shared two-atlas material cache and instanced tapered bark use reference counts; sector-specific static chunk geometry is disposed at retirement. The second crown layer fades per tree between 36–52 m, with edge-on fade at turns to avoid stale flat strips. No original rounded tree LOD is loaded by either mission. No change to physical prop footprints. The original owner atlases have eight species and eighteen understory/floor entries. A new original Blender GLB has 5,932 triangles and two named watercraft variants, with a foam contact ring. Modules and PBR textures remain owned by existing AssetManager. See the asset inventory and license log.

In Aleja, wall modules share exact boundaries, are pitched along the terrain and have ivy placed on the corrected wall face. More trees and a distant windowed skyline fill the open late terrain without changing road or collision. Paving extends to the finale facade footprint; the engraved star remains in place. No new gameplay sector or real city was implemented.

## Gameplay

The three reward pairs are at 72, 85 and 98 metres; all local heading changes across a 6 m window are below 0.16 radians. The first pair avoids the entry court and descent. The decision boundary used in testing is 12.5 m, or 5.68 seconds at 2.2 m/s. The first visible choice occurs later than the suggested 10–12 seconds due to the actual descent; the first fully straight window was selected. All twelve left/right choice and extreme initial-lane simulations succeeded with the ordinary pistol. The damaged-entry repair offer is retained, replacing the damage upgrade rather than the one-hit shield. No changes to Wawel reward mechanics.

Five star plates at 111/114.3/117.6/120.9/124.2 m. The third unique pickup starts six seconds; fourth and fifth during the active pulse each add one second, for eight total seconds at most. Collected plate masks, pause, expiration and no resurrection were tested across all 32 subsets, with ten actual three-plate alternate paths. Existing release/death resolution is used once. Both pilot recordings obtained all five.

After the guardian shell breaks, exactly two linked escorts block all hull damage, including splash, arcs, piercing and subsequent projectiles. Their persistent lane positions are ahead of the arena; they are immune to unrelated despawn/impact and are manually targetable. Cyan beams and remaining count reflect authoritative escort state. Final hull damage becomes possible after both die. Direct and adjacent tests at 15/30/60/120 Hz, actual combat with deliberate protected-hull fire, checkpoint reset and replay pass.

Pilot one-hit bubble and frontal magnetic panel can coexist. Frontal hits first consume magnetic capacity; any remainder may consume the bubble. Side hits consume the bubble first and leave the frontal capacity intact. Both pickup orders and front/side hits are exercised through the real RewardSystem and damage resolver. Wawel's existing one-hit-before-barrier rule remains covered by its historical actual laser regression.

## Visual evidence

- `artifacts/v0.9.9.5/views/` — portrait route positions, three lanes and two resolutions; comparison sheets `comparisons/` include 48 Aleja and 30 Wawel pairs at matched route and lane positions. Wawel baseline is the prior accepted V0.9.8.10 visual baseline.
- `artifacts/v0.9.9.5/tree-series/` — repeat views of the selected trees at route gaps 45, 30, 20, 5 m and after passing. Camera is behind the pilot, so these denote route distance, not optical depth.
- `artifacts/v0.9.9.5/final/videos/finale-390.webm` and `finale-430.webm` — real keyboard KAI and touch NOVA, both three capsules, five stars, two escorts, 217.571 m and three lives. Captured simulations 110.25 / 118.28 seconds. Screenshots include both shields and decoded video frames include both guardian protection beams. No page errors.
- `artifacts/v0.9.9.5/final/videos/wawel-390.webm`, `wawel-390-ui.webm`, `wawel-390-replay.json` — full normal Wawel run, actual map entry, dragon, guardian, completion, transition to Aleja, replay, menu and reload; 251.978 m, 100 HP, three lives, byte-identical campaign checkpoint across replay.
- An early capture logged one unspecified 404 in Chromium at 390 px; 430 px and both complete Aleja recordings reported no page errors. The model was verified through visible watercraft geometry. No physical phone GPU benchmark was performed.

## Performance

Same Intel UHD 620/ANGLE D3D11, MEDIUM, 390×844, DPR 1, 5-second warm-up, 60.016 seconds each, real elapsed requestAnimationFrame. Baseline 12/14 drones 58.80/59.47 FPS. Initial 05B 57.77/59.08 FPS. Final optimization shares atlas materials and groups 36 m cells; draw calls and CPU submission decrease, although long-tail host/driver stalls remain.

| Load | Baseline FPS | Final FPS | p95 / p99 ms | max ms | Final mean calls | Triangles |
| --- | ---: | ---: | --- | ---: | ---: | ---: |
| 12 | 58.80 | 56.97 | 16.8 / 22.7 | 933.4 | 95.76 | 214643 |
| 14 | 59.47 | 58.87 | 16.8 / 16.9 | 566.7 | 92.18 | 214531 |

Final raw samples 3419/3533 frames, mean active 11.98/13.98, visible 10.94/12.22, mean rendering submission 7.25/6.84 ms (initial 8.25/8.18 ms), 1% lows 9.69/20.60 FPS. Target 60 FPS average is missed. Full raw sample distributions and diagnostics are in `benchmark/` and `benchmark-initial/`.

## Verification

Local full quality passed on integration source, including strict/domain compilation, zero-warning ESLint, format, dependency and architecture checks, regression, build and production capability boundary. Stage 1 characterization digest `e0d28da2eefd37d0c6ad102e699683604f1caa0d8f3c02f6f09f1a9dd07adb48` unchanged, baseline sectors 3–16 unchanged. Initial E2E had stale position fixtures and a live-reload interruption; 57/64 passed initially, all eight targeted cases and menu retest succeeded with final authored positions. All fourteen boundary cases were covered. Final-source quality and CI results are recorded in the delivery workflow.

## Resource transfer and lifetime

Fresh production transfer (HTTP resource timing, bytes): Wawel KAI 24,044,247 (GLB 12,244,268), Aleja KAI 25,285,288 (GLB 15,962,492), Aleja NOVA 25,347,264 (GLB 15,982,664). Baseline 22,534,747 / 26,887,884 / 26,949,860. Wawel now loads the shared 1.375 MB atlases, while Aleja no longer downloads old round-crown GLB variants. Each of the two atlases and the shared vessel are requested once per cold session.

Five actual 1→2→3 diagnostic scene cycles used one browser context. First Wawel asset transfer 23,686,748 bytes; after the first Aleja preparation, 30,180,373 (+6,493,625 bytes, development asset requests). This is same-session development resource timing, distinct from the cold production measurement. After the first third-sector load, all later cycles stay at 39,916,477 asset bytes. The two vegetation atlases, vessel model and shared surface maps appear once each in the binary resource timing entries. Stage 2 geometry count 209 initially, stabilizing at 519 once other mission models have been uploaded, texture count 38 throughout all five entries (previous baseline 52). Stage 1 stabilizes at 507 geometry/37 textures after the first cycle. No page errors, all samples retained in extra/memory.json. The five-cycle result verifies no progressive resource count growth on this finite path; JS heap remains subject to normal collection.

The full final local quality gate passed again after atlas material sharing and the two-order shield tests. All release evidence is local under artifacts/v0.9.9.5; compact machine-readable results are versioned in docs/evidence/v0.9.9.5/summary.json.
