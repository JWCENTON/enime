# V0.9.8.1 release verification

## Stage 1
Production preview, same workstation and 390×844 DPR 1. Cold first portrait 2682 → 563 ms; menu interaction 2938 → 570 ms; first playable HUD 7454 → 6092 ms. Warm: 1461 → 504 ms portrait, 1800 → 516 ms menu, 3630 → 2690 ms gameplay. Cold resource body bytes at menu readiness 47,018,653 → 3,189,359; through mission 47,018,653 → 28,849,595. The warm snapshot includes concurrent background prefetch. 85 → 31 requested GLBs. Stage-one transfer still exceeds the 15 MB orientational budget; later art optimization will measure it again. The held-GLB test passes in development and production, as do the existing three pilot/map/start browser scenarios. The world and WebGL objects are not constructed before a mission request. The asset cache deduplicates concurrent requests. Existing stage transition preparation requests the subsequent package before constructing the staged scene. No visible angle numbers or eager turntable/map image downloads remain.

Raw local results: `artifacts/v0.9.8.1/loading-baseline.json`, `loading-stage1.json`.
