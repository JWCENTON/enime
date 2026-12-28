# Physics

A shot has world position, persistent velocity, damage, penetration and remaining physical range. Linear integration advances it by velocity times dt. The collision system checks a moving ellipsoid against the swept projectile segment, sorts hits by impact time, and compares with the first sampled/bisected solid intersection. Piercing consumes one allowance per unique target. Solid geometry wins at an earlier impact. The hit event is generated at the calculated collision point. Scouts retain the bounded one-neighbour splash rule.

The AimController uses the player's tangent, a horizontal and vertical cone, target distance, explicit capsule lane priority and switching hysteresis. The direction is smoothed and captured once per shot; ordinary projectiles never home. The independent weapon mount and torso visually follow the aim. Physical muzzle offsets are configured in the simulation, with the original weapon models separately mounted in the renderer; exact per-weapon skeletal socket calibration remains a quality task.

The contact-shadow sample uses the geographically sampled terrain height plus road surface elevation, the local finite-difference normal, an altitude-based size/opacity and distance fade. A batched subdivided mesh follows the local ground at each vertex. Sharp discontinuities and solid building passages still require visual review.

Regressions cover straight, 45-degree, 90-degree and S routes at 15/30/60/120 FPS, moving targets, multiple targets, walls, player lane changes, rigid camera transforms, static barriers and drone separation.

## Additional physics verification
The world static-footprint sweep analytically tests polygon edges and rounded endpoint contact, supplementing terrain sampling. A regression uses a wall thinner than the sampling interval and verifies that the target behind it cannot receive damage. Shared weapon configuration matches the authored GLB muzzle lengths and barrel spacing. A shot counter synchronizes recoil/muzzle effects with actual firing.

## V0.9.5 targeting decision

Standard weapons launch in the current world-space forward direction, with no target selection. Triple shot uses authored fixed spread. Target selection and predictive aiming are opt-in technology modes; homing projectiles store a target ID and have bounded steering. Ordinary shots remain independent of player motion, camera and route. A configurable vertical tolerance supports aerial targets in the firing lane; the physical projectile path and the short projected impact-to-model segment must be unobstructed. The autonomous turret mode is reserved for a future explicit implementation.

## V0.9.6 owner XZ combat correction

The arcade damage predicate is the swept relative XZ ellipse of the visible model, with the original horizontal radii. Target altitude is excluded from that predicate, not from 3D flight or physical player contact. A standard projectile retains the world velocity captured at launch. Mapped solid footprints block the combat ray regardless of terrain elevation; decorative terrain and road rise cannot absorb a shot. The hit event is positioned at the target's interpolated visual altitude, while the projectile itself remains on its original trajectory until removal. Real flight and terrain constraints remain independent. Explicit homing technology is the only steering exception. The 0.18 m visual hull allowance is no longer relevant to the ordinary target-overlap decision.
