import type { WorldSpace } from '../world/world-space.ts';
import type { Vec } from '../steering.ts';
import { normalize } from './vector.ts';

/** Sample the actual road surface, without redirecting a projectile after launch. */
export function terrainSlopeDirection(world: WorldSpace, distance: number, lane: number): Vec {
  const forward = world.forward(distance);
  const foot = world.at(distance, lane);
  const span = 3;
  const ahead = world.surfaceHeight(foot.x + forward.x * span, foot.z + forward.z * span);
  const behind = world.surfaceHeight(foot.x - forward.x * span, foot.z - forward.z * span);
  const slope = Math.max(-0.45, Math.min(0.45, (ahead - behind) / (span * 2)));
  return normalize({ ...forward, y: slope });
}
