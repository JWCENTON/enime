# Active task — V0.9.7.1 Wawel environment, camera and Dragon event
Baseline 5038fc89bb934b9ef9d6e70c51618261ed20882c. Preserve accepted gameplay models, controls, movement, XZ projectile physics, lives, rewards, campaign and OSM/NMT data. No V0.9.7.2.
- [x] Inspect AGENTS, architecture, baseline and approved ENIME-02 reference.
- [x] Capture baseline at repeatable route locations and compare FOV 44/48/52/58; choose stable 10–12% pilot occupancy and verify threat visibility.
- [x] Audit actual landmark positions, physical dimensions, camera frustum, fog and occlusion; improve Wawel architecture without changing mapped footprints.
- [x] Refine promenade, vegetation, water, street props, materials and lighting; visually inspect iterations.
- [x] Improve Dragon sculpture and rock; configure a once-per-attempt, telegraphed environmental fire event with physical incoming drone formation, 2 s flame and 2–3 real drone defeats.
- [x] Independent deterministic environmental event runtime, config, damage and presentation; second fictional event test and regression.
- [x] Record complete normal-speed sector and event, same-coordinate comparison and final visual audit.
- [x] Quality, Playwright, regression, sustained 12-drone benchmark, documentation and synchronized develop with Quality and E2E CI.

Owner follow-up: V0.9.7.2 roadmap records early visible threats, stronger final charge with deliberate evasion, preserved sector-transition HP and no extra launchers. Do not implement that release now.

Evidence: final normal-speed recording and decoded screenshots, 36 exact-coordinate camera samples, three geographic event regression seeds plus actual second-event damage, 10,045 camera position checks, final 58.12 FPS sustained hardware benchmark, local Quality pass and both GitHub jobs green on c2c194e. The release evidence commit requires a final SHA/CI check. Final visual acceptance remains with the owner.
