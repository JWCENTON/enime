import { targetingConfig, type TargetingMode } from '../config/targeting.ts';
import { combatConfig } from '../config/combat.ts';
import type { Vec } from '../steering.ts';
import {
  add,
  approach,
  clamp,
  dot,
  magnitude,
  normalize,
  rightOf,
  scale,
  subtract,
} from '../physics/vector.ts';

export interface AimTarget {
  id: number;
  position: Vec;
  radius: number;
  velocity?: Vec;
  priority: boolean;
  alive: boolean;
}
function chooseAimTarget(
  origin: Vec,
  forward: Vec,
  targets: readonly AimTarget[],
  previousId?: number,
) {
  const right = rightOf(forward);
  let best: AimTarget | undefined,
    bestScore = Infinity;
  for (const target of targets) {
    if (!target.alive) continue;
    const delta = subtract(target.position, origin),
      ahead = dot(delta, forward),
      lateral = dot(delta, right);
    if (ahead < 0.7 || magnitude(delta) > combatConfig.projectileRange) continue;
    const horizontal = Math.abs(Math.atan2(lateral, ahead));
    if (
      horizontal > combatConfig.aimHorizontalRadians ||
      Math.abs(lateral) > target.radius + Math.min(3.2, ahead * 0.13)
    )
      continue;
    const score =
      (target.priority ? -1000 : 0) +
      ahead +
      Math.abs(lateral) * 5 -
      (previousId === target.id ? 4 : 0);
    if (score < bestScore) {
      best = target;
      bestScore = score;
    }
  }
  return best;
}
function aimDirection(origin: Vec, forward: Vec, best?: AimTarget) {
  const right = rightOf(forward);
  let desired = forward;
  if (best) {
    const flightTime = magnitude(subtract(best.position, origin)) / combatConfig.projectileSpeed;
    const predicted = best.velocity
      ? add(best.position, scale(best.velocity, Math.min(1.5, flightTime)))
      : best.position;
    const delta = subtract(predicted, origin),
      ahead = dot(delta, forward),
      lateral = dot(delta, right);
    const yaw = clamp(
      Math.atan2(lateral, ahead),
      -combatConfig.aimHorizontalRadians,
      combatConfig.aimHorizontalRadians,
    );
    const pitch = clamp(
      Math.atan2(delta.y, Math.hypot(ahead, lateral)),
      -combatConfig.aimVerticalRadians,
      combatConfig.aimVerticalRadians,
    );
    desired = add(
      add(
        scale(forward, Math.cos(yaw) * Math.cos(pitch)),
        scale(right, Math.sin(yaw) * Math.cos(pitch)),
      ),
      { x: 0, y: Math.sin(pitch), z: 0 },
    );
  }
  return desired;
}
export class AimController {
  private targetId?: number;
  direction: Vec = { x: 0, y: 0, z: -1 };

  update(
    origin: Vec,
    forward: Vec,
    targets: readonly AimTarget[],
    dt: number,
    mode: TargetingMode = targetingConfig.defaultMode,
  ) {
    if (mode === 'FORWARD_ONLY' || mode === 'FIXED_SPREAD') {
      this.reset(forward);
      return this.direction;
    }
    const best = chooseAimTarget(origin, forward, targets, this.targetId);
    this.targetId = best?.id;
    const desired = aimDirection(origin, forward, best);
    this.direction = normalize(approach(this.direction, desired, dt * combatConfig.aimTurnRate));
    if (
      dot(this.direction, forward) <
      Math.cos(combatConfig.aimHorizontalRadians + combatConfig.aimVerticalRadians)
    )
      this.direction = desired;
    return this.direction;
  }
  get selectedTarget() {
    return this.targetId;
  }
  reset(forward: Vec) {
    this.direction = forward;
    this.targetId = undefined;
  }
}
