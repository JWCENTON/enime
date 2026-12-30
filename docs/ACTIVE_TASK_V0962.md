# Active task — V0.9.6.2 (implementation and verification complete)

Baseline develop dfcfea8f2fa29080b2cf4c3c562a5a14c6896cab. Preserve V0.9.6.1 architecture, simulation XZ hit detection, per-shot world velocity, campaign balance, saves, world data and FORWARD_ONLY firing. No V0.9.7.

- [x] Baseline capture and camera diagnostics (position, FOV, pitch, target, occupancy and causes).
- [x] Stable physical-reference pilot framing, constant normal combat distance/FOV/pitch, lateral invariance, terrain smoothing and collision-safe obstacle recovery.
- [x] Responsive directional locomotion, smooth heading at turns, separate weapon/body/camera presentation; no IK.
- [x] Projectile/trail presentation follows clearance above terrain, preserves trajectory XZ, depth testing and physical collision rules.
- [x] Bounded Dragon cue begins at 210 m, presents the monument around 214–230 m before fading for the turn; natural return.
- [x] Remove quality menu and select quality automatically; retain explicit technical profiles for benchmarks.
- [x] Regression scenarios at 15/30/60/120 FPS, left/right, turns, slopes, firing, camera animation independence.
- [x] Capture actual before/after screenshots and real-time recording; inspect decoded frames and count unique frames; benchmark comparable scenarios. The tested recording paths did not sustain 30 distinct captured FPS; actual measured video results and performance variability are documented separately.
- [x] Full local quality and Playwright (31/31); geographic camera audit (10,045 samples, all 15 sectors).
- [x] Exact repeat 600 campaign parity against V0.9.6.1 (600/600, zero differences).
- [x] Documentation and focused commits; develop was synchronized throughout, and GitHub Actions Quality and E2E passed on aa7b3e4, 8cc8105 and dffc93a. The final documentation-only parity closure is verified against the remote ref in the delivery report.

## Evidence

- Camera, locomotion, projectile and video: docs/PRESENTATION_V0962.md. The same turn's maximum measured reference displacement decreased from 29.60 to 0.96 pixels. Ordinary reference occupancy 8–10%; 7.77 seconds projected Dragon visibility; 10,045 legal geographic camera positions without clipping or obstruction-limit events.
- Performance: docs/PERFORMANCE.md and docs/evidence/v0.9.6.2/benchmark-summary.json. The early clean runs were near 60 FPS for 25–150 drones and 49.79 FPS at 200 after viewport caching. The later complete benchmark was slower and the transition maximum 333.3 ms; both are documented. No physical phone acceptance is claimed.
- Parity: docs/evidence/v0.9.6.2/campaign-parity.json; raw records artifacts/v0.9.6.2/parity/. Full record digest matched a06ca24f59d70420b825770449a108e38f1a240fa6f48b6bdcd28f17e668a262.
- Visual evidence: artifacts/v0.9.6.2/before/, release-30/, comparisons/ and decoded video count JSON. The video-recording limitation remains explicit; the measured captured unique FPS was 18.53–28.20 across the four final scenarios.

The completed V0.9.6.1 checklist is archived as ACTIVE_TASK_V0961.md. The commercial graphics and balance backlog and V0.9.7 are outside this release. Owner visual acceptance remains pending.
