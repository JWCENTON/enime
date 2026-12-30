import { walkingWeaponMount } from '../config/weapons.ts';
import { combatConfig, playerConfig } from '../config/combat.ts';
import { TRAVEL_SPEED_METERS_PER_SECOND } from '../route-metrics.ts';
import type { WorldSpace } from '../world/world-space.ts';

/** Count unobstructed forward firing opportunities before reaching a physical offer. */
export function rewardWindow(world: WorldSpace, distance: number, lane: number) {
  const target = world.at(distance, lane, combatConfig.capsuleHeight);
  let hits = 0;
  let first = Infinity;
  const travel = TRAVEL_SPEED_METERS_PER_SECOND;
  const firingGap = 22;
  for (let gap = firingGap; gap >= 2; gap -= travel / playerConfig.initialFireRate) {
    const from = world.offset(
      distance - gap,
      lane + walkingWeaponMount.lateral,
      walkingWeaponMount.height,
      walkingWeaponMount.forward + 0.32 * 0.91,
    );
    const heading = world.forward(distance - gap);
    const dx = target.x - from.x,
      dz = target.z - from.z;
    const ahead = dx * heading.x + dz * heading.z;
    const miss = Math.abs(dx * heading.z - dz * heading.x);
    if (
      ahead <= 0 ||
      miss > combatConfig.capsuleRadius ||
      gap / travel <= ahead / combatConfig.projectileSpeed ||
      !world.ballisticClear(from, target)
    )
      continue;
    if (world.solid(from, combatConfig.playerRadius)) continue;
    first = Math.min(first, (firingGap - gap) / travel);
    hits++;
  }
  return { hits, first, seconds: (firingGap - 2) / travel };
}

export function reachablePairDistance(
  world: WorldSpace,
  preferred: number,
  health: readonly number[],
) {
  const max = Math.min(world.route.length - 12, 160);
  const min = Math.max(28, preferred - 10);
  let best: number | undefined;
  for (let distance = min; distance <= Math.min(max, preferred + 10); distance += 0.5) {
    const possible = health.every(
      (hp, i) =>
        rewardWindow(world, distance, i ? combatConfig.capsuleLane : -combatConfig.capsuleLane)
          .hits >=
        Math.ceil(hp / playerConfig.initialDamage) + 1,
    );
    if (
      possible &&
      (best === undefined || Math.abs(distance - preferred) < Math.abs(best - preferred))
    )
      best = distance;
  }
  return best ?? Math.min(max, preferred);
}
