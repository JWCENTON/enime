import { combatConfig } from '../config/combat.ts';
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
