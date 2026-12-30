# Drone AI

A drone is spawned in the forward world hemisphere, initially in an independent visible formation. An authored gap is chosen using the current tangent and a short route forecast. The stored initial approach vector does not follow subsequent route changes. Altitude is selected above the terrain and obstructed spawn candidates are raised or rejected.

Approach, track, attack telegraph, intercept and exit are explicit flight states. Scouts retain their approach until approximately 68% closing progression, then acquire targets under the active group budget. Tracking predicts the player's movement; final interception uses bounded acceleration and a short prediction horizon. Attacks require time within a readable forward observation and a telegraph; passed threats disengage physically. A geographic obstacle or terrain collision is handled by altitude correction or an explicit explosion. The spatial grid separates neighbours without clamping absolute coordinates to local lanes.

Ordinary and heavy impacts resolve once through swept relative motion. Destroyed drones cannot cause later impact damage. Missed attacks do not award kills.

The production client also renders an orange target warning ring during the telegraph state. F3 exposes hitboxes, velocity lines, the current aim direction, and acquired target. The visibility observation combines the frustum, forward hemisphere and geographic line-of-sight near engagement range.

## V0.9.5 archetypes

Nine configurable archetypes reuse two original base hulls plus instanced mechanical modules. Flankers offset their tracking target; hunters predict further; kamikaze accelerate and inflict more impact damage; shield drones reduce nearby direct damage; sniper and carrier release physical payloads once from their readable, telegraphed world position, and then disengage. Payloads independently establish visibility and reaction time. Heavy and elite profiles emphasize durability and pressure. Distinct full Blender models and complete bespoke animation clips remain pending.

## V0.9.5 equipped boss demonstration

The development scenario grants an explicit authored checkpoint loadout through the actual reward application rules, then runs the real simulation at normal speed. All three bosses were destroyed through actual forward-only weapon fire, with no invulnerability. This does not imply that campaign balance permits reaching those bosses with sufficiently healthy equipment; the continuous campaign results measure that separately. BossController owns component retry, core phase transition and reinforcement patterns. BossRenderer follows the physical weak-point positions, hides destroyed components and shows the vulnerable core.
