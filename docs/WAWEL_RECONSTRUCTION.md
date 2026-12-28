# Wawel geographic reconstruction

Actual reference coordinates: 50.0530141, 19.9348031 (WGS84). Approximate EPSG:2180 computed from GRS80 transverse Mercator: E 566900.304, N 243279.469. Terrain uses 2 m GUGiK DTM samples in EPSG:2180, KRON86 height datum, with local axes x=-north, z=-east and approximate grid convergence correction. Height reference 198.7375 m; observed raster range 198.7375–229.5175 m. Original GeoTIFFs retained.

ORTO: WCS StandardResolution, current coverage Orthoimagery_StandardResolution, EPSG:2180 BBOX 566550,243000,567250,243550; 1400x1100 pixels. Official sheet index identified M-34-64-D-d-1-4, file 83139_1483340_M-34-64-D-d-1-4.tif, https://opendata.geoportal.gov.pl/ortofotomapa/83139/83139_1483340_M-34-64-D-d-1-4.tif. WCS subset downloaded successfully.

NMT: https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMT/GRID1/WCS/DigitalTerrainModelFormatTIFF, coverage DTM_PL-KRON86-NH_TIFF. 350x275 GeoTIFF downloaded successfully. NMPT ASCII WCS timed out after 45 seconds. LAZ/BDOT10k have not been integrated; import_gis.py supports optional external GeoTIFF and LAZ import with rasterio/laspy.

The OSM pedestrian graph produced a connected 580 m path through mapped Dżok, Smok Wawelski and Podzamcze nodes. V0.9.3 traverses this entire route at 2.2 m/s without scaling its length to an authored duration. Wawel landmark GLB uses eight mapped footprints and NMT foundation elevation. Roofs, estimated heights and windows are artistic reconstructions. The old generic castle mesh is not reused as a geographic reconstruction. Water animation is inferred from low NMT and dark orthophoto pixels, not a surveyed riverbank polygon.

The owner-provided wawel-google-reference file was absent during inspection. No Google imagery was used. Source attribution is visible in the game.
