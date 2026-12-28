import { combatConfig } from '../config/combat.ts';
import type { Threat } from '../ascension.ts';
import { exitFlight } from '../ai/drone-ai.ts';
import { dot, subtract } from '../physics/vector.ts';
import { sweptContact, type Vec, type Resolution } from '../steering.ts';

export interface ContactContext {
  player: Vec;
  previousPlayer: Vec;
  forward: Vec;
  height: number;
  previous: ReadonlyMap<number, Vec>;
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
      if (threat.resolution) continue;
      if (this.contacts(threat, context)) {
        threat.state = 'EXPLODE';
        threat.resolution = 'PLAYER_IMPACT';
        onImpact(threat);
      } else if (
        !threat.bossPart &&
        threat.state !== 'EXIT' &&
        dot(subtract(threat, context.player), context.forward) < -0.7
      ) {
        exitFlight(threat, context.forward);
      }
    }
    return threats.filter((threat) => {
      if (!threat.resolution) return true;
      resolutions[threat.resolution]++;
      return false;
    });
  }
  private contacts(threat: Threat, context: ContactContext) {
    const old = context.previous.get(threat.id);
    if (
      !old ||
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
