# Coordinate systems

Geographic WGS84 positions are processed offline into metre-based local polylines. Wawel terrain uses official EPSG:2180 heights transformed to the existing local origin. The local world axes are X approximately south and Z approximately west in Wawel; chapter extracts have their own fixed origins. Y is elevation in metres.

Route distance s is arc length along the measured polyline, and lane is an offset in its tangent frame. The player's world foot position is route(s, lane) plus surface height. A capsule's location is calculated once at its authored route distance.

A drone, projectile and burst stores a fixed sector-world position (X,Y,Z); a projectile captures its velocity at launch. Neither existing position nor velocity is recomputed from route distance. The renderer uses rigid translation/rotation from the current origin and tangent: viewX = cos(theta) dx + sin(theta) dz; viewZ = -sin(theta) dx + cos(theta) dz + 2.5. ViewY subtracts origin ground height. Vectors use rotation only. The static scene root and every independent entity share this transform. Camera projection follows afterward. This is a floating-origin presentation, not a road-spline physics transform.

Later sectors currently have separate local origins, so transient entities are retired at the sector checkpoint. The route distance and persistent equipment/lives survive appropriately. A continuous common geographic frame between all later sector endpoints remains outstanding.
