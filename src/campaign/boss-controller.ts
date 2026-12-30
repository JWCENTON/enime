import type { Threat, ThreatKind } from '../ascension-types.ts';
import type { Archetype } from '../config/enemy-archetypes.ts';
import type { Boss } from './encounter-types.ts';
export type SpawnThreat = (
  kind: ThreatKind,
  z?: number,
  x?: number,
  y?: number,
  archetype?: Archetype,
) => Threat | undefined;

const bossPatterns = Object.freeze({
  watcher: { interval: 8, missiles: 1 },
  relay: { interval: 6, missiles: 1 },
  gatekeeper: { interval: 5, missiles: 2 },
});
/** Boss lifecycle, pending component placement and phase-specific reinforcements. */
export class BossController {
  private level = 1;
  private name_: Boss | '' = '';
  private parts_: string[] = [];
  private destroyed = false;
  private pendingParts: string[] = [];
  private corePending = false;
  private attack = 0;
  get name() {
    return this.name_;
  }
  get parts(): readonly string[] {
    return this.parts_;
  }
  get coreDestroyed() {
    return this.destroyed;
  }
  reset(level: number) {
    this.level = level;
    this.name_ = '';
    this.parts_ = [];
    this.destroyed = false;
    this.pendingParts = [];
    this.corePending = false;
    this.attack = 0;
  }
  begin(name: Boss, parts: readonly string[]) {
    this.name_ = name;
    this.parts_ = [...parts];
    this.pendingParts = [...parts];
  }
  advance(dt: number, spawn: SpawnThreat, random: () => number) {
    this.spawnPendingParts(spawn);
    if (!this.name_ || this.destroyed || (this.attack -= dt) > 0) return;
    const pattern = bossPatterns[this.name_];
    this.attack = pattern.interval;
    if (this.name_ === 'relay' && this.parts_.length) {
      for (const side of [-3, 3]) spawn('scout', -30, side, 2, 'hunter');
      return;
    }
    for (let n = 0; n < pattern.missiles; n++)
      spawn('missile', -30 - n * 4, (random() - 0.5) * 5, 1.5 + n * 1.5);
  }
  resolvePart(id: string, spawn: SpawnThreat) {
    this.parts_ = this.parts_.filter((part) => part !== id);
    if (id === 'core') {
      this.destroyed = true;
      return true;
    }
    if (!this.parts_.length) {
      this.corePending = true;
      this.spawnPendingParts(spawn);
    }
    return false;
  }
  private spawnPendingParts(spawn: SpawnThreat) {
    this.pendingParts = this.pendingParts.filter((id) => {
      const part = spawn('heavy', -25, this.parts_.indexOf(id) % 2 ? -2 : 2, 1.2);
      if (!part) return true;
      part.bossPart = id;
      part.hp = part.max = 100 + this.level * 15;
      return false;
    });
    if (!this.corePending) return;
    const core = spawn('heavy', -15, 0, 1.2);
    if (core) {
      core.bossPart = 'core';
      core.hp = core.max = 200 + this.level * 25;
      this.corePending = false;
    }
  }
}
