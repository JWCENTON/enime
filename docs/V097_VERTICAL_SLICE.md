# V0.9.7 technical notes
The Wawel policy is identified by the registered route ID krk-01. It changes the authored encounter schedule, ordinary scout HP, population limit, reward schedule and the guardian. StageOneBoosts separates transient combat effects from persistent PlayerEquipment. The first-clear ability marker travels through the existing version 2 checkpoint; the reward is idempotent. Standard XZ hit detection, fixed-step simulation, forward-only firing and geographic route are retained.

A new isolated baseline comparison exercises every sector 2 through 16 with the exact same configured seed and initial progression; its original and new digest is 78b7ec17d492fd54bb835bd94d1e046da76415ceffcacc337c2a0a369f9e4bba. This compares snapshots, existing reward definitions, geometry, enemy state and projectile events. A separate characterization now includes the approved Wawel change.

## Actual gameplay and visual evidence
One normal-speed browser run using NOVA, real keyboard steering, no invulnerability, completed 576.0478617567526 m at simulation time 270.55 s, 100 HP, 3 lives, 124 kills and gold medal. Recording lasted 271.394 s and sampled 16,185 render-frame callbacks. Recorded stream requested 30 FPS; callback count is app rendering, not encoded unique frames. Ten actual video frames were decoded and inspected, including the Dragon, guardian and early path. The observation of the stepped river water and flat sky led to a new OSM polygon surface and atmospheric dome. The full recording precedes that final presentation correction; final screenshots and a separate video cover the corrected presentation. Median reference occupancy 9.185%, range 7.545–9.823% including brief landmark framing.

- Local recordings: artifacts/v0.9.7/videos/wawel-real-time.webm and wawel-final-90s.webm.
- Local screenshots: artifacts/v0.9.7/screenshots, including kai-menu, nova-menu, stage1-start, wawel-225, iskra-swarm, reward-double, recording-end.
- Source/actual comparisons: artifacts/v0.9.7/comparisons/menu.png, wawel.png and iskra-and-capsules.png.
- Blender model previews: artifacts/v0.9.7/model-previews.
- Actual precise asset inventory: assets/v097-model-inventory.json.
- Machine-readable results: docs/evidence/v0.9.7.

The comparative images reveal significant remaining art-quality differences in anatomy, cloth and hair, architectural complexity, shoreline/ground treatment, shadow quality and the diversity of vegetation/props. User reference 02 illustrates a widened promenade. The real surveyed path remains in its mapped location, with the original 576.048 m route and building footprints. No owner visual acceptance is claimed.

Final decoded 90-second gameplay: 90.245 s, 5402 render samples, 198.623 m, 100 HP, 3 lives, zero page errors. Actual frames at 2, 12, 35, 70 and 85 seconds were decoded and inspected. That review exposed a very distant map-boundary silhouette and interpolated water-fog artifacts. A final refinement computes distance per water fragment and blends far terrain into the atmosphere; screenshots and the final sustained benchmark were repeated after the change. The final screenshots remain the most recent rendering evidence.

Observed geographic composition: the mapped Baszta Sandomierska remains over 107 m laterally from the player at the early straight portion of Stage 1. The illustrative reference places the castle much closer to the path. This is a material visual difference, and the measured building positions and route have been preserved.

Baseline captures from the original 7fc361c source: artifacts/v0.9.7/comparisons/baseline-kai-menu.png and baseline-wawel-225.png. The most recent live screenshots and owner reference comparisons are preserved in the same evidence tree. Both baseline and updated images were inspected.
