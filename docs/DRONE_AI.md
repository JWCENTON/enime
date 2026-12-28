# Drone AI

A drone is spawned in the forward world hemisphere, initially in an independent visible formation. An authored gap is chosen using the current tangent and a short route forecast. The stored initial approach vector does not follow subsequent route changes. Altitude is selected above the terrain and obstructed spawn candidates are raised or rejected.

Approach, track, attack telegraph, intercept and exit are explicit flight states. Scouts retain their approach until approximately 68% closing progression, then acquire targets under the active group budget. Tracking predicts the player's movement; final interception uses bounded acceleration and a short prediction horizon. Attacks require time within a readable forward observation and a telegraph; passed threats disengage physically. A geographic obstacle or terrain collision is handled by altitude correction or an explicit explosion. The spatial grid separates neighbours without clamping absolute coordinates to local lanes.

Ordinary and heavy impacts resolve once through swept relative motion. Destroyed drones cannot cause later impact damage. Missed attacks do not award kills.

The production client also renders an orange target warning ring during the telegraph state. F3 exposes hitboxes, velocity lines, the current aim direction, and acquired target. The visibility observation combines the frustum, forward hemisphere and geographic line-of-sight near engagement range.
