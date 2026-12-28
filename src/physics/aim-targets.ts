import type { Threat, Barrier } from '../ascension-types.ts';
import type { Progression } from '../progression.ts';
import { targetingMode } from '../config/targeting.ts';
import type { AimTarget } from './aim-controller.ts';

export function prepareAimTargets(
  progression: Progression,
  lane: number,
  barriers: readonly Barrier[],
  threats: readonly Threat[],
): AimTarget[] {
  const mode = targetingMode(progression);
  if (mode === 'FORWARD_ONLY' || mode === 'FIXED_SPREAD') return [];
  return [
    ...barriers.map((t) => ({
      id: t.id,
      position: t,
      radius: 0.92,
      priority: Math.abs(t.lane - lane) < 0.85,
      alive: t.hp > 0,
    })),
    ...threats.map((t) => ({
      id: t.id,
      position: t,
      radius: t.radius,
      velocity: { x: t.vx, y: t.vy, z: t.vz },
      priority: false,
      alive: t.hp > 0 && !t.resolution,
    })),
  ];
}
