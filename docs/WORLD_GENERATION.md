# World generation

Run Blender in background with tools/geography/import_osm.py. The script reads the retained OSM XML and converts WGS84 positions to approximate local metres around a fixed origin; it extracts building footprints, roads and waterways. Runtime loads the derived JSON locally and extrudes geometry. Wawel towers and hill are manually authored approximations; the combat boulevard is intentionally compressed. Raster terrain processing and streaming LOD remain pending.
V0.8.4 follows an OSM Bulwar Czerwieński polyline with a smoothed heading, transforms the world into the local route frame and queries OSM building footprints for collisions. The widened play surface remains authored for arcade gameplay.
