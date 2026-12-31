# Data sources and licenses

OpenStreetMap: source extract downloaded from https://api.openstreetmap.org/api/0.6/map?bbox=19.927,50.050,19.940,50.058. Copyright OpenStreetMap contributors, ODbL 1.0, https://www.openstreetmap.org/copyright. Raw extract and derived sector JSON are retained in assets/world/krakow under ODbL. The game displays attribution and links to the license. The rendered scene includes original artistic reconstruction. From V0.9.3, the measured imported route determines travel duration.

Geoportal ORTO/NMT/NMPT: official download services documented at https://www.geoportal.gov.pl/pl/usluga/uslugi-pobierania-wcs/. ORTO and NMT are integrated as described below; NMPT and LiDAR are not yet integrated.

Copernicus Sentinel: https://ewds.climate.copernicus.eu/licences/ec-sentinel. Free and open access subject to legal notice and attribution. No Sentinel imagery integrated yet.
Chapter extracts center-source.osm, north-source.osm, exit-source.osm were obtained from the public OpenStreetMap map API. Derived chapter-sectors.json is ODbL 1.0; source and derivative files are retained. The landmark interpretations are original Blender assets.
V0.9.2: actual GUGiK ORTO and NMT subsets obtained from official WCS. Retained raw GeoTIFFs, derived PNG/terrain JSON, source and extent documented in docs/WAWEL_RECONSTRUCTION.md. GUGiK attribution is displayed in-game. NMPT and LiDAR are not yet integrated.

V0.9.3 uses the complete measured route length rather than fitting travel to an authored duration. The Wawel terrain imagery is used to classify surface appearance near the camera and provide distant context. Detailed surface textures, character portraits and equipment are original generated assets.

V0.9.4 uses the same source OSM footprints, route polylines and GUGiK elevation grid. World physics and the rendering root use the same local origin and rigid view transform. No new regions or external geographical sources were integrated for this release.

V0.9.4.1 derives the corrected outdoor route from the existing licensed OSM extract, retains all original building footprints and GUGiK terrain, and records the old route fixture. The changed endpoint is the actual mapped Podzamcze street entrance. No additional dataset was obtained; see GEOGRAPHIC_COLLISION_REVIEW.md.

V0.9.6 retains all original licensed source data and building footprints. RouteValidator identified and removed an exact out-and-back segment from the first route; no Google or new proprietary geography was used. The existing local OSM extracts were also used to audit 14 disconnected sector boundaries. Twelve candidate paths and two missing network connections are documented in ROUTE_VALIDATION_V096.md; the candidate paths are not incorporated into the game.

Connector audit supplemental source acquisition (2026-12-28): three official OpenStreetMap API 0.6 extracts were downloaded locally under ODbL 1.0, copyright OpenStreetMap contributors. Files and exact source URLs:

- `connector-12-13-source.osm`: https://api.openstreetmap.org/api/0.6/map?bbox=19.939,50.066,19.951,50.077
- `connector-14-15-south-source.osm`: https://api.openstreetmap.org/api/0.6/map?bbox=19.951,50.083,19.961,50.097
- `connector-14-15-north-source.osm`: https://api.openstreetmap.org/api/0.6/map?bbox=19.951,50.095,19.961,50.112

The initial larger 14–15 query returned HTTP 400; the two smaller overlapping extracts succeeded. These are supplemental offline route-network sources, not yet active game geometry. Existing attribution and original landmarks are preserved.

V0.9.7 final water rendering uses the complete 487-node outer way 25132633 of OpenStreetMap multipolygon 6080041 (ODbL 1.0, OpenStreetMap contributors). Offline extractor tools/geography/extract-wawel-river.mjs reads the original authorized osm-source.osm. Inner member 373827928 is absent in this local extract, recorded explicitly in wawel-river-area.json. The render uses a measured water-surface elevation from the NMT water mask; NMT terrain and physics along the route remain intact. The art mesh follows 33 OSM building outlines and 310 mapped wall segments; roof details and heights are stylized estimates. The original route and source data are unchanged.

## V0.9.9 Aleja Gwiazd

The offline generator reads the existing authorized OSM Wawel dataset, specifically ways 154078448 and 1173073672 and mapped plaza 262667394, plus the existing GUGiK NMT. The same rotated metric origin as Wawel is used in the active runtime. The playable route begins exactly at Stage 1's endpoint and runs 217.571 m. The profile blends an artistically graded promenade into the source terrain; pavilion footprint 378540425 is compressed and repositioned for readability, with `sourcePoints` retained. No new external data was fetched. OSM ODbL attribution and GUGiK ORTO/NMT attribution remain visible. The generated geometry is an original game interpretation, not a survey-grade reconstruction.
