# Active task — V0.9.7 Commercial Quality Vertical Slice
Baseline develop 7fc361c370a8e523de8ffa2bbb3f9d71eb1d5cfd.
Scope: Wawel Stage 1 only. Preserve existing other sectors and saves. No V0.9.8.
- [x] Inspect approved references ENIME-01-Menu-KAI-NOVA.png, ENIME-02-Rozgrywka-Wawel.png, ENIME-03-ISKRA-Wawel.png, AGENTS.md and architecture.
- [x] Stage 1 authored ISKRA population <=12, one-hit scouts, formation and ranged telegraphs; armored finale and no surprise spawns.
- [x] Stage 1 exclusive one-hit shield, +30% rate for 10 seconds, double shot for 8 seconds, +5% permanent damage once on first clear; preserve checkpoint and old saves.
- [x] Polish-only planned 100-sector campaign ending in Warsaw; remove Moscow direction in presentation.
- [x] Original KAI/NOVA menu models, fixed base outfit/pistol, selectable 360° preview, cyan/violet accents, Polish patches, dragon emblem, Wawel background.
- [x] Original Blender ISKRA four animated ducted rotors, panelled armored hull, orange sensor, armored variant, impact/attack VFX; reward capsule models and readability.
- [x] Wawel real OSM route/footprints preserved; detailed brick, roofs, promenade, natural foliage, river, street props, lighting/shadows, camera and compact HUD.
- [x] Inspect actual screenshots and compare all three references; iterate.
- [x] Quality, regression Stage 2+, existing save tests, Playwright, 12-drone hardware benchmark, gameplay recordings and actual visual evidence.
- [x] Asset provenance/licences, documentation, logical commits.
- [x] Push develop, CI quality/e2e and matching SHA. Verified implementation SHA 11cabe047f7f70a6d969ec9a330ea7ebe11d358c, workflow run 52571213684 (Quality and E2E success).

References reviewed: 01 dark industrial hangar framing at sunset, bust-length detailed human pilots with dark tactical fabric and silver armor, cyan/purple piping, Poland patch, stylized dragon crest; 02 lit river promenade, stone paving and balustrade, Wawel masonry/roof silhouettes, substantial foliage, compact angled HUD, vivid low-volume tracers; 03 graphite four ducted rotors with polished metal rings and orange emissive sensor, clear cylindrical silver-ended capsules with colored holographic icons. Reference art is guidance, rendering will use original models. Note that requested physical occupancy 8–10% overrides the larger figure in the illustrative image.

Verified: isolated stage 2–16 snapshots identical to baseline, 108 stage-one trials over three iterations, final 12-drone hardware benchmark 59.98 FPS. Visual acceptance remains owner-controlled; 31 browser scenarios passed, two focused final browser retests passed, and physical first-clear replay regression passed. The full normal-speed sector recording and final 90-second recording are decoded and inspected. GitHub Quality and E2E succeeded on the pushed implementation SHA. Sector 8 dense 50-drone regression measured 59.97 baseline / 60.00 release FPS. This checklist records the verified implementation; final docs-only synchronization follows.
