# ENIME — Mech Ascension

Current development version: V0.9.9.5 (npm 0.9.9+5). Original science-fiction arcade shooter, set in Krakow in 2087.

## Local development

- Install dependencies with npm install.
- Run npm run dev:lan to start the local Vite server.
- Run npm run quality for compilation including a DOM-free domain configuration, zero-warning lint, formatting, dependency boundaries, tests and production build. Use npm run test:coverage, npm run test:e2e and npm run benchmark for separate verification.
- Stop the server with Ctrl+C in its terminal.

Choose KAI or NOVA. Drag horizontally or use A/D / arrow keys to move; firing is automatic and ordinary weapons fire directly forward. Destroy the selected capsule shield and collect the reward. Wawel offers one-hit protection, +30% fire rate for 10 seconds, and double shot for 8 seconds; the first successful clear grants +5% permanent damage once. Eliminations do not grant automatic progression, and the human pilot is 1.7 m tall. Campaign checkpoints preserve equipment, identity and three lives. Aleja Gwiazd continues from Wawel through a 217.57 m riverside route; collect any three of five star plates for an optional six-second drone freeze; further unique stars gathered during the pulse extend it by one second each. Defeat both linked guardian escorts before attacking its hull.

Development-only controls include F3 diagnostics, F4 evolution preview, F6 heavy drone, F7 missile, F8 sector preview, F9 invulnerability and F10 geographic overview. The captureRate query parameter and shot scenario hook are development verification tools.

## Project notes

The V0.7 baseline is preserved in artifacts/baseline-v0.7. Original models are generated with Blender 5.3.1. The geographic pipeline and data provenance are documented under docs/ and tools/geography/. The original Wawel route measures 576.048 m along the imported OSM path. The current owner-approved playable variant is 251.978 m, with source geography preserved and an extended final court.

See docs/ARCHITECTURE.md, docs/CURRENT_STATUS.md and docs/PERFORMANCE.md for architecture, verification and remaining limitations. See ROADMAP.md and docs/ACTIVE_TASK.md for outstanding production work; measured balance is in docs/BALANCE_REPORT.md.

V0.9.7.1 Wawel reconstruction and camera/event development: see [technical notes](docs/V0971_WAWEL.md).

V0.9.8 uses an offline, owner-authorized 500.515 m playable Wawel variant; the original surveyed 576.048 m route remains in the source dataset. The main menu uses exact eight-angle approved pilot images and the campaign map uses approved backgrounds and actual checkpoint progress. See [world and menu notes](docs/V098_WORLD_AND_MENU.md).

## V0.9.8.1

The first-sector owner-supplied drone and Wawel integration uses the existing engine. The release evidence and limitations are documented in [V0981_RELEASE](docs/V0981_RELEASE.md).


V0.9.8.5: see [release evidence](docs/V0985_RELEASE.md) for the shared three-second entry presentation, direct replay return, actual gameplay and performance. The Wawel intro can be skipped, and continuing a saved campaign enters gameplay directly. The first sector has three mutually exclusive pairs of reward capsules.
