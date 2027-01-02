import { alejaProps } from './aleja-geography.ts';
import type { WorldSpace } from './world-space.ts';

/** Join measured decorative wall centres at shared endpoints, preserving the existing solid footprints. */
export function alejaWallModules(world: WorldSpace) {
  const walls = alejaProps.filter((p) => p.kind === 'retaining-wall');
  const boundaries = [
    {
      x: walls[0].x - Math.cos(walls[0].angle) * 2.75,
      z: walls[0].z + Math.sin(walls[0].angle) * 2.75,
    },
    ...walls.slice(1).map((p, i) => ({ x: (p.x + walls[i].x) / 2, z: (p.z + walls[i].z) / 2 })),
    {
      x: walls.at(-1)!.x + Math.cos(walls.at(-1)!.angle) * 2.75,
      z: walls.at(-1)!.z - Math.sin(walls.at(-1)!.angle) * 2.75,
    },
  ];
  // Orient the outer endpoints along the actual sequence rather than the authored face normal.
  for (const [index, other] of [
    [0, 1],
    [boundaries.length - 1, boundaries.length - 2],
  ]) {
    const p = walls[index === 0 ? 0 : walls.length - 1],
      q = boundaries[other];
    boundaries[index] = { x: 2 * p.x - q.x, z: 2 * p.z - q.z };
  }
  return walls.map((p, i) => {
    const a = boundaries[i],
      b = boundaries[i + 1],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const length = Math.hypot(dx, dz),
      ya = world.ground(a.x, a.z) + 0.02,
      yb = world.ground(b.x, b.z) + 0.02;
    return {
      ...p,
      x: (a.x + b.x) / 2,
      z: (a.z + b.z) / 2,
      y: (ya + yb) / 2,
      angle: Math.atan2(-dz, dx),
      scaleX: length / 6,
      pitch: Math.atan2(yb - ya, length),
      start: a,
      end: b,
    };
  });
}
