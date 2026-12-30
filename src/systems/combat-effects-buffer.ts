import type { Burst, CombatEffectKind } from '../ascension-types.ts';
import type { Vec } from '../steering.ts';
import { combatConfig } from '../config/combat.ts';

/** Simulation-owned transient effect records, independently of presentation. */
export class CombatEffectsBuffer {
  private entries: Burst[] = [];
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
  }
}
