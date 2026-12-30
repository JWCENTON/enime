import { guardianEyeRadius, iskraAnchor, iskraCombatActive } from '../config/iskra.ts';
import { combatConfig } from '../config/combat.ts';
import { walkingWeaponMount } from '../config/weapons.ts';
import type { ThreatView } from '../ascension-types.ts';
import type { WorldSpace } from '../world/world-space.ts';
import { add, dot, rightOf, scale, subtract } from '../physics/vector.ts';

/** A reachable frontal shot lane is sufficient; the player still selects it manually. */
export function guardianRewardReady(
  world: WorldSpace,
  distance: number,
  lane: number,
  guardian: ThreatView,
) {
  if (
    guardian.hp <= 0 ||
    guardian.resolution ||
    guardian.readable <= 0 ||
    !iskraCombatActive(guardian, world.surfaceHeight(guardian.x, guardian.z))
  )
    return false;
  const forward = world.forward(distance);
  const right = rightOf(forward);
  const yaw = guardian.headingYaw ?? 0;
  const eye = iskraAnchor(guardian, yaw, true, 'Eye');
  const center = world.at(distance, 0, walkingWeaponMount.height);
  const delta = subtract(eye, center);
  const ahead = dot(delta, forward);
  const shotLane = dot(delta, right) - walkingWeaponMount.lateral;
  if (
    ahead <= 0 ||
    ahead > combatConfig.projectileRange ||
    Math.abs(shotLane) > combatConfig.maxLane + guardianEyeRadius
  )
    return false;
  const reachableLane = Math.max(-combatConfig.maxLane, Math.min(combatConfig.maxLane, shotLane));
  const foot = world.at(distance, reachableLane, combatConfig.playerRadius);
  const current = world.at(distance, lane, combatConfig.playerRadius);
  const muzzle = add(
    world.at(distance, reachableLane, walkingWeaponMount.height),
    scale(right, walkingWeaponMount.lateral),
  );
  const facing = { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) };
  return (
    dot(subtract(muzzle, guardian), facing) > 0 &&
    !world.solid(foot, combatConfig.playerRadius) &&
    world.sweepFootprints(current, foot, combatConfig.playerRadius) === Infinity &&
    world.ballisticClear(muzzle, eye)
  );
}
