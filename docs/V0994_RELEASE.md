# V0.9.9.4 — Aleja Gwiazd vegetation 05

Baseline `22f7bf3495822c83f91d593097206026c3166a66`. Implementation `fb8e28643e2a0caedea0e2ae8a314cdf882b71df`.

## Integration

Read `LOCAL-ALEJA-05.md`, inspected both approved atlas preview sheets and ran the supplied geometry test: 26 plants, two meshes, 52 triangles, valid UVs, atlas bounds, pivots and disposal. All three runtime data files match the supplied SHA-256 values. The package has no patch or GLB files; the original V0.9.9.3 tree GLBs remain in use near the camera. The two atlas WebP files total 1,375,012 bytes, approximately 21.3 MiB decoded RGBA8 with full mip chains. Source PNGs remain in references.

`AlejaPlantLayout` produces stable placements for grass, shrubs, ivy, flowers, fallen leaves and distant bank trees. The opposite-bank sites are dry points sampled against the existing river polygon and terrain. `AlejaVegetation` groups the cutouts in 24 m spatial cells; existing instanced tree geometry remains close, low geometry at 25 m, corresponding species cutouts at 36 m with hysteresis. Camera-facing yaw is authored from an upstream route sample and remains fixed. No simultaneously visible duplicate trunks. The atlas geometry uses alpha test, depth write, mipmaps, sRGB and baked light tint. The two textures are cached by AssetManager, while sector retirement disposes the owned mesh geometry and materials. No new lights or dynamic foliage calculations were introduced. The existing tree shadows use matching tree heights.

## Owner corrections

The Stage 2 magnetic shield is a curved, depth-tested panel entirely ahead of the player, with a bright edge. It follows the route heading and retains the existing color and HP policy. Stage 1's one-hit bubble uses its original geometry. A geometry regression verifies the panel lies ahead of the pilot. The entry pavement no longer shares a coplanar overlap with the court. Star tiles and their indicator ring follow the sampled longitudinal slope, avoiding partially buried tiles. The owner did not identify an exact route coordinate for the intermittent glitch; these are the verified overlap and slope corrections. The whole recorded route and matched views were inspected.

Stage 2 reward pairs moved from 28/57/173 m to 10.5/70/203 m, before the first bend, after the descent, and after the final turn. Stars now lie at 78/92/114/120/125 m. All eight locations have less than 0.16 radians of heading change across their 6 m local window. The route itself, waves, enemy HP, reward strength, guardian, controls, XZ physics and save schema remain unchanged. Both left and right physical firing/pickup routes collect all three rewards with no forced collection. All ten three-star combinations and the skip path still complete; pulse duration remains six seconds.

## Visual verification

48 matched before/after screenshots at 12, 22, 28, 40, 78, 120, 190 and 215 m on three lanes (−3.7, 0, +3.7), at 390×844 and 430×932. All six contact sheets inspected. New foliage improves medium/distant silhouette detail, while the near 3D trees remain stylized. The final arena stays clear. The screenshots and video show physical pickups before/after turns, shield ahead of NOVA and both boss phases. No gameplay or graphical changes were made to Stage 1 itself.

Real-time normal gameplay with existing Stage 1 completion checkpoint, keyboard KAI and CDP touch NOVA. No invulnerability or forced health. Both earned three rewards, collected three stars, defeated the guardian and completed the sector at 217.571 m with 120 HP and three lives. The KAI run used dual weapon; NOVA chose the magnetic barrier. No browser page errors. Both recordings are actual canvas video, with decoded frames reviewed.

| Pilot | Viewport | Simulation seconds | Wall recording seconds | Mean triangles (5–98 s) | p95 / p99 raw frame ms |
| --- | --- | ---: | ---: | ---: | --- |
| KAI | 390×844 | 106.97 | 110.10 | 207307 | 16.8 / 66.7 |
| NOVA | 430×932 | 115.08 | 119.94 | 186920 | 116.6 / 166.6 |

Capture overlapped host load, including OneDrive synchronization, and is not the sustained benchmark. The raw frame rows are retained. The standalone benchmark below uses the same scene, workload and drawing buffer as package 04.

## Performance

Intel UHD 620, ANGLE D3D11, headless Chrome, MEDIUM, 390×844, DPR 1, 5-second warm-up, 60.016 seconds per scenario. Real elapsed requestAnimationFrame intervals. The before samples are from the exact previous implementation (package 04, final code before evidence/test-only commits). No quality or resolution reduction.

| Drones | Before FPS | After FPS | Before p95/p99 ms | After p95/p99 ms | Before/after mean triangles | Before/after mean calls |
| --- | ---: | ---: | --- | --- | --- | --- |
| 12 | 58.18 | 58.80 | 16.8/16.8 | 16.8/17.0 | 225391/211504 | 85.08/86.00 |
| 14 | 59.27 | 59.47 | 16.8/16.8 | 16.8/17.0 | 225228/212079 | 82.61/82.92 |

After: 3529/3569 frames, mean active 11.98/13.97, mean visible 10.94/12.22, maximum 533.4/333.4 ms, 1% lows 19.82/31.47 FPS, JS heap 146.54/144.96 MB. The 60 FPS average target remains narrowly unmet and occasional long frames persist. OneDrive consumed 4.73 CPU seconds in the five seconds before the run; no system process settings changed. Hardware phone performance remains unverified.

Five actual 1→3→2 scene switching cycles (15 samples) had Stage 2 GPU resource counts of 527/52, 527/52, 527/52, 527/52, 532/52 (geometry/textures). Texture count stayed stable; five geometry buffers fluctuated in the last sample with deferred disposal. JS heap varied 136.87–187.88 MB at Stage 2 without forced GC. This finite check shows no progressive texture count growth; it does not establish zero leaks for unlimited sessions. No browser errors.

| Fresh production request | Before bytes | After bytes | GLB bytes after |
| --- | ---: | ---: | ---: |
| Stage 1 KAI | 22532298 | 22534747 | 12111216 |
| Stage 2 KAI | 25509823 | 26887884 | 17565924 |
| Stage 2 NOVA | 25571799 | 26949860 | 17586096 |

Stage 1 startup requests neither atlas; each Stage 2 pilot requests both once. GLB transfer is unchanged. The new atlas transfer is 1,375,612 bytes including HTTP overhead.

## Automated verification and evidence

Local quality passed (strict/domain TypeScript, zero-warning ESLint, formatting, dependency graph, unit/integration/regression/architecture, production build and production capability boundary). The final matching-species distant layout was also validated by targeted regression, lint, typecheck, production build and GitHub Quality. Stage 1 characterization remains `e0d28da2eefd37d0c6ad102e699683604f1caa0d8f3c02f6f09f1a9dd07adb48`. Source GitHub Quality is successful; delivery report records the final E2E and SHA.

- `artifacts/v0.9.9.4/comparisons/` (six contact sheets with 48 pairs).
- `artifacts/v0.9.9.4/final/videos/finale-390.webm` and `finale-430.webm`, raw frame rows and decoded frames.
- `artifacts/v0.9.9.4/extra/front-shield.png`, `extra/memory.json`, `production-transfer.json`.
- `artifacts/v0.9.9.4/benchmark/` with raw frame data; before in `artifacts/v0.9.9.3/benchmark/`.
- `artifacts/v0.9.9.4/quality.log`, `build-final.log` and `record-release.log`.

The original Stage 1, menu, map, buildings and accepted combat systems remain intact. Final visual approval belongs to the owner.
