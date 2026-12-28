import { archetypes, waveArchetype, type Archetype } from '../config/enemy-archetypes.ts';
import type { Threat, ThreatKind } from '../ascension.ts';
import type { Event, Formation, Sector } from './encounter-types.ts';
import { EncounterDirector } from './encounter-director.ts';
import { combatConfig } from '../config/combat.ts';
import { krakow } from '../krakow.ts';
import { levelConfig } from '../config/difficulty.ts';
export type SpawnThreat = (
  kind: ThreatKind,
  z?: number,
  x?: number,
  y?: number,
  archetype?: Archetype,
) => Threat | undefined;
function lane(formation: Formation, index: number) {
  switch (formation) {
    case 'left':
      return -4;
    case 'right':
      return 4;
    case 'split':
      return index % 2 ? -4 : 4;
    case 'diagonal':
      return index % 2 ? -2 : 2;
    case 'escort':
      return index % 3 === 0 ? 0 : index % 2 ? -3 : 3;
    case 'protective':
      return index % 3 === 0 ? 0 : index % 2 ? -2 : 2;
    default:
      return 0;
  }
}
/** Owns encounter cursor, timed reinforcements, boss parts and completion gate. */
export class CampaignEncounterSystem {
  private director?: EncounterDirector;
  private sector?: Sector;
  private level = 1;
  private nextSpawn = 0;
  private missile = false;
  private heavy = false;
  private boss = false;
  private attack = 0;
  private parts: string[] = [];
  private core = false;
  private name = '';
  private pendingParts: string[] = [];
  private corePending = false;
  get bossName() {
    return this.name;
  }
  get bossParts(): readonly string[] {
    return this.parts;
  }
  get bossCore() {
    return this.core;
  }
  reset(level: number) {
    this.level = level;
    this.sector = krakow[level - 1];
    this.director = this.sector ? new EncounterDirector(this.sector) : undefined;
    this.nextSpawn = 0;
    this.missile = this.heavy = this.boss = false;
    this.attack = 0;
    this.parts = [];
    this.core = false;
    this.name = '';
    this.pendingParts = [];
    this.corePending = false;
  }
  // Scenario setup consumes historical schedule entries before timed measurement begins.
  primeScenario(time: number) {
    this.director?.advance(time);
  }
  advance(time: number, dt: number, difficulty: number, spawn: SpawnThreat, random: () => number) {
    if (this.director) {
      for (const event of this.director.advance(time)) this.event(event, spawn, random);
      this.spawnPendingParts(spawn);
      if (this.name && !this.core && (this.attack -= dt) <= 0) {
        this.attack = this.name === 'watcher' ? 8 : this.name === 'relay' ? 6 : 5;
        if (this.name === 'relay' && this.parts.length) {
          for (const side of [-3, 3]) spawn('scout', -30, side, 2, 'hunter');
        } else {
          spawn('missile', -30, (random() - 0.5) * 5, 1.5);
          if (this.name === 'gatekeeper') spawn('missile', -34, (random() - 0.5) * 5, 3);
        }
      }
      return;
    }
    this.advanceFallback(time, dt, difficulty, spawn);
  }
  private event(event: Event, spawn: SpawnThreat, random: () => number) {
    switch (event.kind) {
      case 'wave':
        for (let i = 0; i < event.count; i++) {
          const archetype = waveArchetype(this.level, i, Math.floor(event.at / 4));
          spawn(
            archetypes[archetype].body,
            -combatConfig.spawnGap -
              Math.floor(i / 5) * 2 -
              (event.formation === 'chevron'
                ? Math.abs((i % 5) - 2) * 1.8
                : event.formation === 'diagonal'
                  ? (i % 5) * 1.5
                  : 0),
            lane(event.formation, i) +
              ((i % 5) - 2) * event.spacing +
              (i >= 5 ? (i % 2 ? 3 : -3) : 0),
            1 + random() * 3,
            archetype,
          );
        }
        break;
      case 'boss':
        this.name = event.boss;
        this.parts = [...event.parts];
        this.pendingParts = [...event.parts];
        break;
      case 'heavy':
      case 'missile':
        spawn(event.kind, -32, event.kind === 'missile' ? -2.5 : 0, 2);
        break;
    }
  }
  private advanceFallback(time: number, dt: number, difficulty: number, spawn: SpawnThreat) {
    const config = levelConfig(this.level);
    this.nextSpawn -= dt;
    if (this.nextSpawn <= 0) {
      spawn('scout');
      this.nextSpawn = 1 / (config.throughput * difficulty);
    }
    if (time >= 12 && !this.missile) {
      spawn('missile', -30, -2.5, 1.4);
      this.missile = true;
    }
    if (time >= 22 && !this.heavy) {
      spawn('heavy', -25, 0, 1.5);
      this.heavy = true;
    }
    if (config.boss && time >= 34 && !this.boss) {
      spawn('heavy', -36, 0, 2.2);
      this.boss = true;
    }
  }
  destroyPart(id: string, spawn: SpawnThreat) {
    if (!this.director?.destroyPart(id)) return false;
    this.parts = this.parts.filter((p) => p !== id);
    if (id === 'core') {
      this.core = true;
      return true;
    }
    if (!this.parts.length) {
      this.corePending = true;
      this.spawnPendingParts(spawn);
    }
    return false;
  }
  private spawnPendingParts(spawn: SpawnThreat) {
    this.pendingParts = this.pendingParts.filter((id) => {
      const part = spawn('heavy', -25, this.parts.indexOf(id) % 2 ? -2 : 2, 2);
      if (!part) return true;
      part.bossPart = id;
      part.hp = part.max = 100 + this.level * 15;
      return false;
    });
    if (this.corePending) {
      const core = spawn('heavy', -15, 0, 1.2);
      if (core) {
        core.bossPart = 'core';
        core.hp = core.max = 200 + this.level * 25;
        this.corePending = false;
      }
    }
  }
  canFinish(routeEnd: boolean) {
    return this.director ? this.director.canFinish(routeEnd) : routeEnd;
  }
}
