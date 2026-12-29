# Active task — V0.9.6.2

Baseline develop dfcfea8f2fa29080b2cf4c3c562a5a14c6896cab. Preserve V0.9.6.1 architecture, simulation XZ hit detection, per-shot world velocity, campaign balance, saves, world data and FORWARD_ONLY firing. No V0.9.7.

- [x] Baseline capture and camera diagnostics (position, FOV, pitch, target, occupancy and causes), review owner observations.
- [x] Stable reference pilot framing 8–10%, constant combat distance/FOV/pitch, lateral invariance, terrain smoothing, collision-safe obstacle recovery.
- [x] Responsive directional locomotion, smooth heading at turns, separate weapon/body/camera presentation; no IK.
- [x] Projectile/trail presentation follows clearance above terrain, preserves trajectory XZ, depth testing and physical collision rules.
- [x] Subtle Dragon cue begins at 210 m, presents the monument around 214–230 m before fading for the turn; natural return.
- [x] Remove quality menu and select quality automatically; retain explicit technical profiles for benchmarks.
- [x] Regression scenarios at 15/30/60/120 FPS, left/right, turns, slopes, firing, camera animation independence.
- [x] Capture actual before/after screenshots and real-time recording; inspect and count unique frames; benchmark comparable scenarios.
- [x] Full existing quality and Playwright (31/31); additional geographic camera audit (10,045 samples, all 15 sectors).
- [ ] Complete repeat 600 campaign parity against the verified V0.9.6.1 release.
- [ ] Documentation, focused commits, remote SHA and both CI jobs verified.

The completed V0.9.6.1 engineering checklist is archived as ACTIVE_TASK_V0961.md. The previous commercial graphics and balance backlog is outside this focused release.

## In-progress verification log

- Camera and movement implementation committed as aa7b3e4; both GitHub Actions jobs passed. Final visibility-cache optimization and verification scripts committed as 8cc8105 and pushed to develop.
- Local final npm run quality passed (zero ESLint warnings, 124 modules/252 dependencies, unchanged characterization hash), and all 31 Playwright tests passed, including 14 sector boundaries.
- Real-time baseline and presentation captures exist in artifacts/v0.9.6.2/before and release. A final-code 30 FPS capture and full-resolution decoded-frame counting are running.
- Fresh isolated MEDIUM/DPR 1 mixed benchmark: 25/50/100/150 at 59.95/59.83/59.90/59.93 FPS; 200 after viewport caching 49.79 FPS. Raw evidence in benchmark-retest, benchmark-clean and benchmark-visibility-cache. Same-session baseline 25/200: 59.98/40.36 FPS. Historical long-lived Vite result was affected by a CPU-intensive development server. A transition remeasurement remains valuable.
- Pending: inspect final decoded video frames, final benchmark/transition verification, complete 600-campaign parity against V0.9.6.1 release-parity, finalize documentation and evidence, commit/push and check both CI jobs for final SHA.

- Finished final-code release-30 captures and decoded full-pixel comparison. Actual unique video frames: 280/281 presented straight (22.13 FPS), 500/500 turn (21.07), 366/366 slope (28.20), 281/281 early Dragon (18.53). Normal game benchmark remains around 60 FPS for 25–150 drones. AVC and manually requested VP9 capture produced ~20–21 unique FPS; a separate raw JPEG capture reached only 6.90 FPS. These recording limitations are documented rather than substituting display callbacks for video frames. Visual samples of decoded frames were inspected. The 30 FPS condition was not achieved by the tested capture paths.
- Final 25/50/100/150/200 mixed benchmark plus transition and 600-campaign parity are chained in command session 82114. Poll until the comparison report exists; do not mark the release complete early.

- Complete final-code benchmark matrix and transition benchmark captured. The later matrix is slower than the earlier clean runs; both sets and the same-session baseline are retained in docs/evidence/v0.9.6.2/benchmark-summary.json. The transition maximum is 333.3 ms. No physical-phone performance acceptance is claimed.
