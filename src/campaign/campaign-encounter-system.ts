import { avenue, isStarAvenue } from '../config/star-avenue.ts';
import { isWawelSlice } from '../config/stage-one.ts';
import { archetypes, campaignWaveArchetype } from '../config/enemy-archetypes.ts';
import { SectorGuardianController } from './sector-guardian-controller.ts';
import { BossController, type SpawnThreat } from './boss-controller.ts';
export type { SpawnThreat } from './boss-controller.ts';
import type { Event, Formation, Sector } from './encounter-types.ts';
import { EncounterDirector } from './encounter-director.ts';
import { combatConfig } from '../config/combat.ts';
import { campaignRegistry, type CampaignRegistry } from './campaign-registry.ts';
import { levelConfig } from '../config/difficulty.ts';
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
  private tutorialScout?: ReturnType<SpawnThreat>;
  private tutorialCount = 0;
  private missile = false;
  private heavy = false;
  private boss = false;
  private readonly registry: CampaignRegistry;
  constructor(registry: CampaignRegistry = campaignRegistry) {
    this.registry = registry;
  }
  private readonly guardian = new SectorGuardianController();
  private readonly bossController = new BossController();
  get bossName() {
    return this.bossController.name || this.guardian.name;
  }
  get bossParts() {
    return this.bossController.parts;
  }
  get bossCore() {
    return this.bossController.coreDestroyed;
  }
  reset(level: number) {
    this.level = level;
    this.sector = this.registry.sector(level);
    this.director = this.sector ? new EncounterDirector(this.sector) : undefined;
    this.nextSpawn = 0;
    this.tutorialScout = undefined;
    this.tutorialCount = 0;
    this.missile = this.heavy = this.boss = false;
    this.bossController.reset(level);
    this.guardian.reset(level, isWawelSlice(this.sector), isStarAvenue(this.sector));
  }
  // Scenario setup consumes historical schedule entries before timed measurement begins.
  primeScenario(time: number) {
    this.director?.advance(time);
  }
  advance(time: number, dt: number, difficulty: number, spawn: SpawnThreat, random: () => number) {
    if (this.director) {
      if (isWawelSlice(this.sector) && time < 20) this.advanceTutorial(time, spawn);
      for (const event of this.director.advance(time)) this.event(event, spawn, random);
      this.bossController.advance(dt, spawn, random);
      this.guardian.advance(time, this.sector!.duration, dt, spawn);
      return;
    }
    this.advanceFallback(time, dt, difficulty, spawn);
  }
  private advanceTutorial(time: number, spawn: SpawnThreat) {
    if (this.tutorialCount >= 2 || (this.tutorialCount === 1 && time < 4)) return;
    if (
      this.tutorialScout &&
      this.tutorialScout.hp > 0 &&
      !this.tutorialScout.resolution &&
      this.tutorialScout.state !== 'EXIT'
    )
      return;
    const scout = spawn('scout', -25, this.tutorialCount === 0 ? -1.8 : 1.8, 4.5, 'scout');
    if (scout) {
      scout.initialScout = this.tutorialCount === 0;
      this.tutorialScout = scout;
      this.tutorialCount++;
    }
  }
  private archetypeForWave(at: number, index: number) {
    if (!isWawelSlice(this.sector))
      return campaignWaveArchetype(this.level, index, Math.floor(at / 4));
    if (at > 55 && index === 0) return 'scout';
    return at > 35 && index % 3 === 1 ? 'flanker' : 'scout';
  }
  private event(event: Event, spawn: SpawnThreat, random: () => number) {
    switch (event.kind) {
      case 'wave':
        if (isWawelSlice(this.sector) && this.tutorialCount < 2 && event.at < 20) return;
        for (let i = 0; i < event.count; i++) {
          const archetype = this.archetypeForWave(event.at, i);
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
            (isWawelSlice(this.sector) ? 4.2 : 1) + random() * 3,
            archetype,
          );
        }
        break;
      case 'boss':
        this.bossController.begin(event.boss, event.parts);
        break;
      case 'heavy':
      case 'missile':
        this.spawnSpecial(event.kind, spawn);
        break;
    }
  }
  private spawnSpecial(kind: 'heavy' | 'missile', spawn: SpawnThreat) {
    if (kind === 'heavy' && isStarAvenue(this.sector)) {
      const heavy = spawn('heavy', -27, 0, 1.9, 'heavy');
      if (heavy) heavy.arrivalRemaining = avenue.arrivalSeconds;
      return;
    }
    spawn(kind, -32, kind === 'missile' ? -2.5 : 0, 2);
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
    if (id === 'guardian') return this.guardian.destroy();
    if (!this.director?.destroyPart(id)) return false;
    return this.bossController.resolvePart(id, spawn);
  }
  canFinish(routeEnd: boolean) {
    return this.director
      ? this.director.canFinish(routeEnd) && (!!this.sector?.boss || this.guardian.complete)
      : routeEnd;
  }
}
