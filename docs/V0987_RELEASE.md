# V0.9.8.7 Wawel polish

Baseline `38c8e2764b79caf82e8454773a11abb36751c459`. The nested owner package `references/ENIME-Wawel-0986/ENIME-Wawel-0986/LOCAL-WAWEL.md` was read in full. `git apply --check` and `git apply` succeeded on the supplied WAWEL.patch. The original owner recording at 17:08 was unavailable locally; the verified V0986 normal-speed video and staged views are the evidence baseline. Scope is Wawel; no changes to menu, map, weapon power, reward values, route length or other sectors.

## Geometry findings and corrections

- The actual loaded `wawel-v0981.glb` contains batched original architectural meshes. The dark vertical band on Baszta Sandomierska remains visible when only the generated plinth is hidden; normal visualization confirms it is a distinct turned face of the polygonal tower. The horizontal checker artifact also persisted without the external plinth. The Blender source generated the limestone foundation, cornice and string course over the same exterior planes as the brick tower. A mesh-level regression groups same-facing vertical triangles sharing an edge and measures overlapping vertical intervals. It detects 976 original brick/limestone pairs. The repeatable V0987 Blender 5.3.1 generator partitions the exterior into adjoining height ranges and removes a redundant gable face along the shared edge with building 399921635. The new GLB has zero such brick/limestone or brick/foundation overlaps in this test and finite UVs. Mapped building IDs, exterior footprint and height are retained. The separate foundation material and metric UV mapping implement the supplied patch. Dark corner shading remains intentional; the lower seam no longer exhibits the previous patterned overlap in inspected frames.
- The green facade penetrations came from trees and ornamental shrubs intersecting the relocated mapped building footprints. Four of the eight authored enlarged shrub positions overlap building 25516318. The existing spatial footprint query now rejects overlapping vegetation at construction time, using canopy radius for procedural trees and scaled size for shrubs. The final screenshots at 185 m show the green facade spots removed. Foliage behind the arena uses the patch's limited terminal corridor detail condition, with low-detail crowns centred on their trunks.
- The 4 m terrain grid permitted terrain triangles to extend over the independent water plane. `generate-wawel-river-mask.ps1` produces a 1024×804 offline mask using the existing OSM polygon, terrain CRS transform and UV range. Terrain fragments inside the river are discarded with a conservative one-pixel margin; the water geometry and navigation remain unchanged. The before/after 100 m view shows a smoother shore without the previous large triangular grass teeth.
- The common court dimensions/tangent transform now define both its floor and the promenade post termination. Final post centre clearance 0.507496 m, tested together with span placement and physical open entry. Existing outer terrace modules stay present. The 240 m BEFORE/AFTER shows the railing no longer extends onto the decorated paving. No additional closure segment was necessary in the inspected approach.

Asset provenance: original ENIME Blender source and existing textures. The derived GLB is 6,604,960 bytes versus 6,591,844 previously (+13,116 bytes), and the offline river mask is 14,272 bytes. No external new art. Source data and preceding asset versions remain in the project.

## Dragon and gameplay

Preparation 175.5 m, trigger 190.5 m, physical fire at approximately 195.34 m. The existing environment event owns damage and the camera anticipates the landmark 5.5 m earlier. Reward labels use the event phase to stay clear during the telegraph and flame. Physical regressions at 15/30/60/120 FPS confirm pause, restart, exactly three scenic kills and no player damage from the scenic formation. Actual staged left, centre, right and lane reversal captures each resolve three event kills. Ordinary threats retain their independent movement and damage rules.

Actual normal-speed gameplay `artifacts/v0.9.8.7/videos/wawel-v0987-final.webm` completed at 159.35 simulation seconds with 100 HP, three lives, three rewards and three Dragon kills. The UI recording covers transition to sector 2, campaign-to-replay return and resume after reload. The recorded checkpoint is byte-identical across replay. Actual event telegraph/fire/end: 190.52/195.36/199.76 m, 86.60/88.80/90.80 simulation seconds. No page errors.

## Performance and visual evidence

The paired actual full gameplay captures use 390×844, DPR 1 and the same desktop GPU. The later guardian duration varies with ordinary player steering. Region samples compare physical progress or the actual event phase rather than video time. Real elapsed frame intervals:

| Region | V0986 triangles mean | V0987 triangles mean | V0986 p95/p99/max ms | V0987 p95/p99/max ms |
| --- | ---: | ---: | --- | --- |
| Full | 255384 | 216516 | 16.8/16.8/283.4 | 16.8/16.8/266.7 |
| Tower 66–142 m | 315537 | 245832 | 16.8/16.8/17.1 | 16.8/16.8/17.3 |
| Dragon telegraph/fire | 273205 | 219654 | 16.8/16.8/16.8 | 16.8/16.9/17.0 |
| Arena ≥240 m | 194717 | 190828 | 16.8/16.8/33.4 | 16.8/16.8/33.4 |

Actual screenshot folders `artifacts/v0.9.8.7/visual/{390,430}/{normal,without-plinth,normals}` and paired BEFORE/AFTER `comparisons/` (100, 185, 240, 251 m and guardian). The four lateral Dragon series are under `event-lanes/`. Production menu remains the exact original Crisp images and accepted shared fade; no new model or image was introduced for menu use.

Local `npm run quality` passed with unchanged characterization digest `e0d28da2eefd37d0c6ad102e699683604f1caa0d8f3c02f6f09f1a9dd07adb48`, zero lint warnings, strict/domain typecheck, formatting, dependency checks, regression, build and production capability boundary. The original patch triggered two complexity warnings and five formatting findings; these were corrected without weakening rules. The first visual capture was interrupted by Vite HMR during source editing, and the final captures were repeated after the GLB was generated.

The actual 86.8, 87.6, 88.9, 89.3, 90 and 90.9 s decoded frames show the mouth opening, scenic lasers and all three fire impacts. An ordinary ISKRA approaches along the left edge, below the event in screen space; the later ordinary group remains farther ahead. Neither obscures the event in this run, so no additional wave timing adjustment was made. The 109 s frame shows the promenade post ending outside the decorated floor while the external terrace railing remains visible. The 113 and 130 s frames show the clear arena and retained foliage behind the guardian. All decoded frames are saved beside the video.

Comparable sustained 12-drone benchmark, Intel UHD 620 / ANGLE D3D11, MEDIUM, 390×844, DPR 1, 5-second warm-up:

| Metric | V0986 final shield | V0987 post-record |
| --- | ---: | ---: |
| Measured frames / duration | 3600 / 60.0163 s | 3601 / 60.0166 s |
| FPS | 59.98 | 60.00 |
| p50/p95/p99 ms | 16.7/16.8/16.9 | 16.7/16.9/17.0 |
| Maximum ms | 33.3 | 17.9 |
| Mean active / visible drones | 11.98 / 11.34 | 11.98 / 11.05 |
| Mean draw calls | 106.58 | 104.00 |
| Mean triangles | 317152 | 248191 |
| Mean render submission ms | 4.13 | 4.00 |
| Geometry / texture resources | 126.14 / 34 | 127.38 / 35 |
| JS heap MB | 88.50 | 76.13 |

Raw: `artifacts/v0.9.8.7/benchmark-post-record/BENCHMARK_012-MEDIUM.json`. The benchmark triangle count is 21.7% lower while the simulation population remains equivalent. The GPU texture memory allocation of the additional mask is not directly measured. A physical phone was unavailable; these are desktop hardware results. The historical sporadic main-thread spike at the first reward remains, and the Wawel scene still has simplified distant architecture and river reflections. Owner visual acceptance remains pending.

Final local Playwright: 49/49 in 4.9 minutes, including all 14 transitions, both guardian bonus variants and the original sixteen menu angles. The characterization and geometry regressions are included in the full quality gate (188 modules, 389 dependencies). No source changes to the accepted menu, map, weapon damage or reward configuration since the baseline. Evidence summary: `docs/evidence/v0.9.8.7/summary.json`. Source implementation pushed as `3258f23d43133847040ed289d973a6effad67661`. The evidence closure follows the same develop workflow.
