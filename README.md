# ENIME — Mech Ascension

Current version: V0.9.3. Original science-fiction arcade shooter, set in Krakow in 2087.

## Local development

- Install dependencies with npm install.
- Run npm run dev:lan to start the local Vite server.
- Run npm run build and npm test for production compilation and regression checks.
- Stop the server with Ctrl+C in its terminal.

Choose KAI or NOVA. Drag horizontally or use A/D / arrow keys to move; firing is automatic. Destroy the selected capsule shield and collect the equipment. Eliminations do not grant automatic progression, and the human pilot is 1.7 m tall. Campaign checkpoints preserve equipment, identity and three lives.

Development-only controls include F3 diagnostics, F4 evolution preview, F6 heavy drone, F7 missile, F8 sector preview, F9 invulnerability and F10 geographic overview. The captureRate query parameter and shot scenario hook are development verification tools.

## Project notes

The V0.7 baseline is preserved in artifacts/baseline-v0.7. Original models are generated with Blender 5.3.1. The geographic pipeline and data provenance are documented under docs/ and tools/geography/. The Wawel route measures 580.318 m along the imported OSM path.

See docs/WORLD_STANDARD_V093.md for architecture, verification and remaining limitations. See ROADMAP.md for outstanding production work.
