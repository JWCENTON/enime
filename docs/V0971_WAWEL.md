# V0.9.7.1 — Wawel composition and environmental events

## Scope and geography

The measured Stage 1 route remains 576.0478617567526 m. OSM footprints, NMT elevation, collision geometry, weapons, pilots, controls, checkpoints and the existing chapter remain in place. The visible paving is a 3.8 m stylized surface following the actual route; it is not an authoritative surveyed width. Near-camera pavement is a tiled CC0 PBR material. Water uses the original OSM polygon and a multi-directional reflection shader, not a physical image-based reflection capture.

The physical landmark audit places the Dragon at local (39.567, -51.695) m. Its base elevation is 8.333 m. At route distance 225 m the statue is roughly 19 m to the right and 32 m ahead. The Sandomierska tower lies far outside the portrait view during much of the riverside approach. The Złodziejska and cathedral towers become more accessible from other sections. The Zygmuntowska tower was selected for the final 492–570 m presentation cue. No landmark has been relocated to improve framing. Buildings remain on mapped footprints. The art treatment follows the owner's supplied reference, whose composition and stylized broad promenade differ from the actual route.

## Camera

Four presentations at 44, 48, 52 and 58 degrees are captured at nominal route positions 60, 152, 200, 225, 250, 350, 480 and 540 m. At ordinary center-lane sample locations the physical 1.7 m pilot spans respectively 13.58%, 12.32%, 11.25% and 9.90% of portrait height. Selected 52 degrees, height 6.6 m, rear distance 14 m, pitch 9 degrees. A bounded landmark cue adds up to 1.5 degrees FOV, 0.3 m lift and 0.6 m retreat. The cathedral cue gradually raises the viewing direction by up to 7 degrees. The camera remains independent of animated mesh bounds. The diagnostic camera comparison query is development-only.

The geographic camera test uses actual sector definitions and samples 10,045 legal positions across 15 sectors. Wawel's measured occupancy at extreme lateral terrain and turns is approximately 10.1–12.7%; the nominal range is 10–12%. The original 6–12% all-sector safety assertion remains for sectors 2–15. The first attempt to widen the visual path by varying each vertex independently created visible discontinuities. The visual iteration restored a continuous fixed-width terrain-conforming strip.

## Asset production

Blender 5.3.1 generated wawel-v0971.glb and smok-v0971.glb using repeatable scripts in tools/blender. Existing castle footprint selection (33 buildings) and 310 mapped wall segments are retained. The rebuilding adds continuous gables across triangulated footprint surfaces, stone window reveals, foundations, cornices and tower string courses. Bronze sculpture improvements include a faceted weathered limestone rock, cast teeth and neck ornament. Original CC0 Poly Haven brick surfaces are reused. The scene uses new procedural leaf texture cards, tapered trunks, slatted benches, lamp hardware and stronger terrain-conforming foliage shadows. Lighting is warmer and sector-specific, with the original profile restored outside Wawel.

## Environmental events

SectorRuntime owns an EnvironmentalEventSystem reset on each attempt. A route-keyed definition describes the landmark, flyby, trigger, warm-up, duration and volume. The generic system creates a physical formation via the existing capped spawn port, then assigns world-space velocity for the scripted flyby. The generic drone movement system advances this velocity in independent world coordinates; separation and solid collision remain active. At ignition, only actual surviving formation members intersecting the bounded flame volume and clear of obstacles receive lethal damage. Existing combat resolution processes the resulting destruction and score once. The presentation reads the event state through GameplayView using a bounded reusable particle buffer. No automatic progression is awarded. Generic simulation and rendering modules contain no reference to the Dragon landmark.

The environmental-event regression runs three geographic seeds and verifies a physical three-drone flyby, 12-drone population cap, three defeats, approximately two seconds of fire and a once-per-attempt completion state. It additionally registers a fictional foundry event with a distinct ID and duration in a standalone instance of the same runtime.

## Visual evidence and remaining limits

Local evidence: artifacts/v0.9.7.1/before, comparison, screenshots, videos, performance. The castle remains remote or obscured by real hill geometry along some sections; material detail, realistic atmospheric lighting, true water reflections and commercial-quality vegetation remain artistic work. The original owner reference is a quality/composition target. This release does not claim visual acceptance.

## Final visual iteration and normal-speed verification

Inspection of the initial full recording revealed a near-camera tree crown blocking the view at approximately 2 s. The final implementation uses MSAA alpha-to-coverage near-camera foliage fading, including trunks and branches. The final paused screenshot at exactly 4.4 m confirms that the pilot and path are visible. Also closed the gable facade openings in the Blender generator and inspected the corrected final 540 m screenshot. This preserves building footprints and tree coordinates.

Final 36 identical-coordinate FOV samples are under artifacts/v0.9.7.1/comparison-final and camera-comparison.json. Exact nominal comparison locations include 4.4, 60, 152, 200, 225, 250, 350, 480, 540 m. Baseline screenshots were captured at the corresponding nominal locations with live travel, so the baseline distance can differ by up to roughly two metres.

The final normal-speed NOVA run used ordinary keyboard steering and no invulnerability. It reached 576.0478617567526 m, guardian defeated, 100 HP, 3 lives, in 269.883 s simulation time / 271.535 s elapsed capture time. 15,666 rendering callbacks (57.69 per elapsed second), video requested 30 FPS; callback count is not encoded FPS. Camera occupancy 9.99–12.08%, median 11.22%. Dragon telegraph began at ~99.69 s/219.01 m, active interval ~100.77–102.77 s, three actual defeats, complete once. No browser errors. Full recording: artifacts/v0.9.7.1/videos/wawel-final-real-time.webm. Its machine-readable summary is docs/evidence/v0.9.7.1/full-sector-summary.json.

The geographic landmark audit confirms the 35 m estimated Zygmuntowska tower top is in the portrait frustum at 22 sampled points between 516 and 558 m with line-of-sight; the Sandomierska tower top is outside the frustum, the other sampled landmarks can be partially obscured. These are top-centroid/solid geometry proxy measurements, not pixel-exact visibility of entire models. See docs/evidence/v0.9.7.1/landmark-audit.json.

Verified quality: strict TypeScript and Node-only domain build, ESLint zero warnings, Prettier, 137 modules and 288 dependency edges with no violations, unit/integration/regression/architecture tests, production build and production diagnostic boundary. Existing sectors 2–16 deterministic simulation parity check passes. Local browser suite on the first implementation passed 31/31, including all 14 transitions. The second commit addresses review defects without changing collision or simulation rules. Final 12-drone benchmark results are in PERFORMANCE.md and docs/evidence/v0.9.7.1/benchmark-summary.json.

Final video inspection covered 14 decoded frames including opening tree clearance, Vistula, Dragon flame, castle and guardian. Full scene completion is visible in artifacts/v0.9.7.1/screenshots/wawel-final-real-time-end.png. The river surface retains a recognizable procedural stylization and further natural reflection and environmental art work remain owner-review items. The final castle silhouette uses enclosed gables and actual footprint placement, with inferred roof sizes and ornamental details.

The two implementation commits were verified by GitHub Actions Quality and E2E: 97079885d9c530d051a2abc4796d8fcb81e5e038 (run 52581988880) and c2c194e6398b2290d7e5215c0c3bb8cceabaa1c2 (run 52584910459). The additional fictional-event damage regression passes locally and is included in the release evidence commit. Final synchronization status is recorded in the delivery report.
