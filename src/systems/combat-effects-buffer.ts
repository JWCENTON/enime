import type { Burst, CombatEffectKind, Threat } from '../ascension-types.ts';
import type { Vec } from '../steering.ts';
import { combatConfig } from '../config/combat.ts';
import { iskraAnchor } from '../config/iskra.ts';

/** Simulation-owned transient effect records, independently of presentation. */
export class CombatEffectsBuffer {
  private entries: Burst[] = [];
  private defeat?: Readonly<Vec & { eye: Readonly<Vec> }>;
  get guardianDefeat() {
    return this.defeat;
  }
  recordGuardianDefeat(threat: Threat) {
    if (threat.bossPart !== 'guardian') return;
    this.defeat = Object.freeze({
      x: threat.x,
      y: threat.y,
      z: threat.z,
      eye: Object.freeze(iskraAnchor(threat, threat.headingYaw ?? 0, true, 'Eye')),
    });
  }
  get bursts(): readonly Readonly<Burst>[] {
    return this.entries;
  }
  add(point: Vec, size?: number, impact = false, kind?: CombatEffectKind) {
    this.entries.push({
      x: point.x,
      y: point.y,
      z: point.z,
      age: 0,
      size,
      impact,
      ...(kind ? { kind } : {}),
    });
  }
  advance(dt: number) {
    this.entries = this.entries.filter((b) => (b.age += dt) < combatConfig.deathEffectSeconds);
  }
  reset() {
    this.entries = [];
    this.defeat = undefined;
  }
}
