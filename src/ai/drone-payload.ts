import { combatConfig } from '../config/combat.ts';
import { droneProfile } from '../config/enemy-archetypes.ts';
import type { Threat } from '../ascension-types.ts';
import type { Vec } from '../steering.ts';
import type { WorldSpace } from '../world/world-space.ts';
import { add, distance, dot, normalize, rightOf, scale, subtract } from '../physics/vector.ts';
import { exitFlight } from './drone-ai.ts';

export interface PayloadContext {
  player: Vec;
  forward: Vec;
  world: WorldSpace;
}
/** One visible launch per approach. The payload must establish its own warning before impact. */
export function releasePayload(
  parent: Threat,
  context: PayloadContext,
  spawn: (kind: 'scout' | 'missile', origin: Vec) => void,
) {
  if (parent.payloadReleased || parent.hp <= 0 || parent.resolution || parent.bossPart) return;
  if (parent.archetype !== 'sniper' && parent.archetype !== 'carrier') return;
  if (parent.readable < combatConfig.contactWarningSeconds || parent.state !== 'ATTACK_TELEGRAPH')
    return;
  const { player, forward, world } = context;
  if (
    parent.age - parent.telegraph < 0.6 ||
    distance(parent, player) < 7 ||
    dot(subtract(parent, player), forward) < 7 ||
    !world.lineClear(player, parent)
  )
    return;
  parent.payloadReleased = true;
  const side = rightOf(normalize(subtract(player, parent)));
  if (parent.archetype === 'sniper') spawn('missile', add(parent, { x: 0, y: -0.3, z: 0 }));
  else for (const sign of [-1, 1]) spawn('scout', add(parent, scale(side, sign * 1.1)));
  exitFlight(parent, forward);
}

/** Dispatch only the parents present at frame entry; new payloads cannot recursively launch. */
export function dispatchDronePayloads(
  threats: Threat[],
  context: PayloadContext,
  id: () => number,
  effect: (origin: Vec, size: number) => void,
) {
  const count = threats.length;
  for (let i = 0; i < count; i++)
    releasePayload(threats[i], context, (kind, origin) => {
      const profile = droneProfile(kind);
      if (threats.length >= combatConfig.maxThreats || context.world.solid(origin, profile.radius))
        return;
      const direction = normalize(subtract(context.player, origin));
      threats.push({
        ...origin,
        id: id(),
        kind,
        hp: profile.health,
        max: profile.health,
        radius: profile.radius,
        state: 'APPROACH',
        age: 0,
        readable: 0,
        telegraph: 0,
        vx: direction.x,
        vy: direction.y,
        vz: direction.z,
        target: context.player,
        startGap: distance(origin, context.player),
        approachDirection: direction,
      });
      effect(origin, 0.3);
    });
}
