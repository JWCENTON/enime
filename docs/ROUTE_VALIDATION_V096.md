# V0.9.6 geographical review

The active first route contained an exact reversal at node indices 28–30. The same projected coordinate occurred before and after a 14.082 m spur. The central tangent became degenerate and flipped almost 180 degrees during movement. Removing the redundant out-and-back traversal changed measured route length from 604.211720 to 576.047862 m, without altering the remaining points or deleting buildings. The POI remains geographically present.

RouteValidator reports coincident consecutive nodes, exact reversals, suspicious turns, abrupt heading change, building collision and disconnected endpoints. All 15 corrected centreline scans pass their internal geometry and building checks. The geo audit uses a common local metre reference and accounts for Wawel's south/west axes versus east/south axes in the other sectors. The existing 14 sector breaks are genuine. The local OSM graph contains paths for 12 breaks; the extracts do not provide an accessible chain for 12–13 or 14–15. Candidate paths are diagnostic, not yet validated against buildings/terrain or integrated into play. Missing coverage must be resolved before claiming seamless geographic continuity.

Run `npm run validate:routes` for the strict audit. It fails on existing gaps. The generation scripts validate staged candidates; existing route files are retained if validation rejects a candidate. The Wawel clearance generator also rejects local geometry defects before writing. Reports: `artifacts/v0.9.6/route-audit.json`, `route-audit-before.json`, `route-connectors.json`. OSM attribution and existing source licensing are unchanged.

The view uses a wider look-ahead tangent independently of the physical route. All rendering instances and static geometry share that rigid transform. A projectile's velocity remains unchanged after launch. This preserves bend geometry and removes the abrupt reversal rather than smoothing over a duplicated route segment.

## Supplemental connector audit

The three additional official OpenStreetMap extracts resolved both missing network connections. The 12–13 candidate is approximately 1,923 m and the 14–15 candidate is approximately 3,171 m. All 14 boundary pairs now have candidate network paths in `artifacts/v0.9.6/route-connectors.json`. These are network paths only, not verified building-clear player corridors. The established sector interiors still have independent origins and endpoints; incorporating connectors into the game would change sector durations and require reauthoring their encounter schedules. Source URLs and license are in DATA_SOURCES_AND_LICENSES.md.

### Connector footprint review

The shortest candidate paths cross four building footprints. Clearance-filtered graph search found alternate paths for boundaries 1→2 (943.532 m) and 2→3 (767.071 m), but no alternative for 9→10 or 12→13 in the available network data. OSM metadata explains why these need architectural validation rather than generic solid-extrusion removal:

- `378540425` is an underground commercial structure at Powiśle 11 (`location=underground`, `level=-1`, `building:levels=0`). A verified surface representation should retain the underground footprint without extruding it as an above-ground wall.
- `39357538` is Brama Floriańska (`historic=city_gate`), a real architectural gate. The passage requires a measured or appropriately documented opening in collision and rendering geometry.
- `365404293` is an elevated roof (`building=roof`, `layer=1`); the source lacks a surveyed clearance height. An open-sided reconstruction requires verification of supporting structures and clearance.

The 14 current sector boundaries remain disconnected in active gameplay, although 12 candidate paths can now be found under the conservative full-footprint collision model. None of the candidate routes has been silently inserted or used to change the current campaign's lengths. The active 15 route interiors continue to pass all swept building checks.
