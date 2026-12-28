# ADR 0002 — Continuous movement and outdoor route correction

Status: accepted for V0.9.4.1.

The original route includes a real underground passage (OSM 309779123 and 309779126) that cannot be represented faithfully by a surface elevation raster and extrusion of the historic footprint. Its endpoint was also mislabelled as Podzamcze. Keep buildings solid; use a connected outdoor route ending at the actual named street. Preserve the original polyline as a regression fixture. Advance route-relative player state only after continuous collision testing in world space. Keep independent flying entities and projectiles in world coordinates. See GEOGRAPHIC_COLLISION_REVIEW.md.

Trade-off: the new route is approximately 24 m longer; the actual route length continues to determine duration. A future underground level would need measured indoor geometry and floor elevation. A surface route does not require inventing an interior opening.
