import { combatConfig } from '../config/combat.ts';
import type { Threat } from '../ascension.ts';
import { exitFlight } from '../ai/drone-ai.ts';
import { add, distance, dot, scale, subtract } from '../physics/vector.ts';
import { sweptContact, type Vec, type Resolution } from '../steering.ts';

import { affectedByPulse } from './star-avenue.ts';
export interface ContactContext {
  pulse?: boolean;
  player: Vec;
  previousPlayer: Vec;
  forward: Vec;
  height: number;
  previous: ReadonlyMap<number, Vec>;
  nearMiss?: (threat: Threat, point: Vec, factor: number) => void;
}

/** Resolve contacts and retire entities exactly once; damage and rewards are delegated. */
export class CombatResolutionSystem {
  advance(
    threats: Threat[],
    context: ContactContext,
    onDeath: (threat: Threat) => void,
    onImpact: (threat: Threat) => void,
    resolutions: Record<Resolution, number>,
  ) {
    for (const threat of threats) {
      if (threat.hp <= 0 && !threat.resolution) onDeath(threat);
      if (
        threat.resolution ||
        threat.environmentFlight ||
        threat.arrivalRemaining ||
        threat.escortGuardianId !== undefined
      )
        continue;
      if (context.pulse && affectedByPulse(threat)) continue;
      if (this.contacts(threat, context)) {
        threat.state = 'EXPLODE';
        threat.resolution = 'PLAYER_IMPACT';
        onImpact(threat);
      } else if (
        !threat.bossPart &&
        threat.state !== 'EXIT' &&
        dot(subtract(threat, context.player), context.forward) < -0.7
      ) {
        if (!this.nearMiss(threat, context)) exitFlight(threat, context.forward);
      }
    }
    return threats.filter((threat) => {
      if (!threat.resolution) return true;
      resolutions[threat.resolution]++;
      return false;
    });
  }
  private nearMiss(threat: Threat, context: ContactContext) {
    const old = context.previous.get(threat.id);
    if (
      !context.nearMiss ||
      !old ||
      threat.kind === 'missile' ||
      threat.state !== 'INTERCEPT' ||
      threat.laser ||
      threat.readable < combatConfig.contactWarningSeconds ||
      threat.telegraph <= 0 ||
      threat.age - threat.telegraph < combatConfig.telegraphSeconds
    )
      return false;
    const a = subtract(old, context.previousPlayer),
      b = subtract(threat, context.player),
      delta = subtract(b, a);
    const fraction = Math.max(0, Math.min(1, -dot(a, delta) / Math.max(1e-8, dot(delta, delta))));
    const nearest = distance(add(a, scale(delta, fraction)), { x: 0, y: 0, z: 0 });
    if (nearest >= 2) return false;
    const point = add(old, scale(subtract(threat, old), fraction));
    threat.resolution = 'MISSED_ATTACK';
    threat.state = 'EXPLODE';
    context.nearMiss(threat, point, 0.4 * (1 - nearest / 2));
    return true;
  }
  private contacts(threat: Threat, context: ContactContext) {
    const old = context.previous.get(threat.id);
    if (
      !old ||
      !!threat.laser ||
      threat.state !== 'INTERCEPT' ||
      threat.readable < combatConfig.contactWarningSeconds ||
      threat.telegraph <= 0 ||
      threat.age - threat.telegraph < combatConfig.telegraphSeconds
    )
      return false;
    const radius = (combatConfig.playerRadius * context.height) / 1.7 + threat.radius;
    return (
      dot(subtract(old, context.previousPlayer), context.forward) >= -0.1 &&
      sweptContact(old, threat, context.previousPlayer, context.player, radius)
    );
  }
}
