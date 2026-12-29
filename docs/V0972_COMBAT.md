# V0.9.7.2 — Wawel attack fairness

The original 576.0478617567526 m route is retained for this milestone. Stage 1 uses bounded late tracking and a committed world-space interception direction. The final attack direction is calculated once, with forward player velocity prediction, and a late lateral dodge remains possible. Camera visibility excludes the upper HUD area, uses actual threat radius and checks terrain/building line of sight throughout the approach. Existing projectile physics and threat cap are unchanged.

Actual portrait browser scenarios with heavy and missile spawned via existing development controls: heavy first readable at age 0.133 s, 7.95 s maximum continuously readable before a single impact (100→87.5 HP); missile first readable at age 0.10 s, 7.35 s continuous warning before impact (100→82.5 HP). Data and screenshots: artifacts/v0.9.7.2/visibility. These are controlled clear-lane scenarios, not measurements of all possible turns.

The 14 boundary regression confirms 37 HP, three lives and pilot identity after progression and checkpoint reload. Existing explicit boss defeat repair remains an earned reward. Quality pass, 31/31 Playwright, deterministic stage 2–16 parity. Original-route normal speed completed at 100 HP, three lives in 269.88 simulation seconds / 272.62 elapsed seconds, three Dragon kills. Video artifacts/v0.9.7.2/videos/wawel-real-time.webm.

Hardware benchmark 12 drones: 3601 frames / 60.0162 s, 60.00 FPS, p50/95/99 16.7/16.8/16.8 ms, max 18 ms, 11.98 mean entities, 11.86 visible, 158.52 draws, 514158 triangles, 49 textures, 179.90 MB JS heap. Intel UHD 620 ANGLE D3D11, MEDIUM, 390x844 DPR 1, 5 s warmup. Raw evidence artifacts/v0.9.7.2/performance.
