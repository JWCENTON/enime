import type { Threat } from '../ascension-types.ts';
export interface EnemyCombatStats {
  kills: number;
  impacts: number;
  healthDamage: number;
  shieldDamage: number;
}
/** Per-attempt combat telemetry; does not influence gameplay. */
export class CombatStats {
  private counters = new Map<string, EnemyCombatStats>();
  reset() {
    this.counters.clear();
  }
  private entry(threat: Threat) {
    const key = threat.bossPart ? 'boss-part' : (threat.archetype ?? threat.kind);
    let entry = this.counters.get(key);
    if (!entry) {
      entry = { kills: 0, impacts: 0, healthDamage: 0, shieldDamage: 0 };
      this.counters.set(key, entry);
    }
    return entry;
  }
  kill(threat: Threat) {
    this.entry(threat).kills++;
  }
  impact(threat: Threat, healthDamage: number, shieldDamage: number) {
    const entry = this.entry(threat);
    entry.impacts++;
    entry.healthDamage += healthDamage;
    entry.shieldDamage += shieldDamage;
  }
  snapshot() {
    return Object.fromEntries([...this.counters].map(([key, value]) => [key, { ...value }]));
  }
}
