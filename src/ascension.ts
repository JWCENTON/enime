import { PlayerVitality } from './systems/player-vitality.ts';
import { RewardSystem } from './systems/reward-system.ts';
import { PlayerMovementSystem } from './systems/player-movement-system.ts';
import { routeLengthMeters, TRAVEL_SPEED_METERS_PER_SECOND } from './route-metrics.ts';
import { droneProfile, type Archetype } from './config/enemy-archetypes.ts';
import { combatConfig, playerConfig } from './config/combat.ts';
import { WeaponSystem } from './systems/weapon-system.ts';
import { CombatStats } from './systems/combat-stats.ts';
import { CombatResolutionSystem } from './systems/combat-resolution-system.ts';
import { DroneMovementSystem } from './ai/drone-movement-system.ts';
import { sectorObjectives } from './campaign/sector-objectives.ts';
import { terrainSlopeDirection } from './physics/terrain-slope-sampler.ts';
import { prepareAimTargets } from './physics/aim-targets.ts';
import { CampaignEncounterSystem } from './campaign/campaign-encounter-system.ts';
import { CheckpointService } from './persistence/checkpoint-service.ts';
import { createSectorRewards, spawnInitialFormation } from './systems/sector-population.ts';
import { WorldSpace, straightWorld, type WorldFactory } from './world/world-space.ts';

import { ProjectileCombatSystem } from './systems/projectile-combat-system.ts';
import { dispatchDronePayloads } from './ai/drone-payload.ts';
import { createThreat } from './ai/threat-factory.ts';
export { scoutHealth } from './ai/threat-factory.ts';

import { add, distance } from './physics/vector.ts';

import type { Sector } from './campaign/encounter-types.ts';
import { campaignRegistry, type CampaignRegistry } from './campaign/campaign-registry.ts';
import {
  initialProgression,
  applyReward,
  type Progression,
  type ProgressionView,
  type Reward,
} from './progression.ts';
import { loadEntryProgression } from './persistence/entry-progression.ts';
import { stageHeight } from './campaign.ts';

import { type Vec, type Resolution } from './steering.ts';
import { levelConfig, type Difficulty } from './config/difficulty.ts';
export type {
  Pilot,
  ThreatKind,
  Threat,
  Barrier,
  Bolt,
  Energy,
  Save,
  LegacySave,
} from './ascension-types.ts';
import type {
  Pilot,
  ThreatKind,
  Threat,
  Barrier,
  Bolt,
  Energy,
  Save,
  LegacySave,
} from './ascension-types.ts';
export const stageNames = [
  'Pilot',
  'Pancerz bojowy',
  'Egzoszkielet',
  'Lekki mech',
  'Ciężki mech',
  'Jet mech',
  'Hover mech',
  'Flying mech',
  'Sky titan',
  'Orbital mech',
];
export interface SimulationDiagnostics {
  configureScenario(position: {
    level?: number;
    distance?: number;
    hp?: number;
    threats?: Threat[];
    barriers?: Barrier[];
    bolts?: Bolt[];
  }): void;
  applyScenarioReward(reward: Reward): boolean;
  configureScenarioEquipment(equipment: Partial<Progression>): void;
  prepareScenarioTime(time: number): void;
  setEncounterSource(source: () => void): void;
}
export class Ascension {
  readonly pilot: Pilot;
  private levelValue = 1;
  get level(): number {
    return this.levelValue;
  }
  private set level(value: number) {
    this.levelValue = value;
  }
  private readonly vitality = new PlayerVitality();
  get lives(): number {
    return this.vitality.lives;
  }
  private set lives(value: number) {
    this.vitality.restoreLives(value);
  }
  private progressionValue = initialProgression();
  get progression(): ProgressionView {
    return this.progressionValue;
  }
  private set progression(value: Progression) {
    this.progressionValue = value;
  }
  get hp(): number {
    return this.vitality.hp;
  }
  private set hp(value: number) {
    this.vitality.restoreHealth(value);
  }
  get shield(): number {
    return this.vitality.shield;
  }
  private set shield(value: number) {
    this.vitality.restoreShield(value);
  }
  private routeDistanceMetersValue = 0;
  get routeDistanceMeters(): number {
    return this.routeDistanceMetersValue;
  }
  private set routeDistanceMeters(value: number) {
    this.routeDistanceMetersValue = value;
  }
  time = 0;
  totalTime = 0;
  private killsValue = 0;
  get kills(): number {
    return this.killsValue;
  }
  private set kills(value: number) {
    this.killsValue = value;
  }
  x = 0;
  y = 0;
  ended = false;
  completed = false;
  transform = 0;
  private threatsValue: Threat[] = [];
  get threats(): readonly Readonly<Threat>[] {
    return this.threatsValue;
  }
  private set threats(value: Threat[]) {
    this.threatsValue = value;
  }
  private barriersValue: Barrier[] = [];
  get barriers(): readonly Readonly<Barrier>[] {
    return this.barriersValue;
  }
  private set barriers(value: Barrier[]) {
    this.barriersValue = value;
  }
  private boltsValue: Bolt[] = [];
  get bolts(): readonly Readonly<Bolt>[] {
    return this.boltsValue;
  }
  private set bolts(value: Bolt[]) {
    this.boltsValue = value;
  }
  private orbsValue: Energy[] = [];
  get orbs(): readonly Readonly<Energy>[] {
    return this.orbsValue;
  }
  private set orbs(value: Energy[]) {
    this.orbsValue = value;
  }
  private readonly rewards = new RewardSystem();
  get claimedPairs() {
    return this.rewards.claimedPairs;
  }
  rewardNotice = '';
  bursts: { x: number; y: number; z: number; age: number; size?: number; impact?: boolean }[] = [];
  resolutions: Record<Resolution, number> = {
    SHOT_DOWN: 0,
    PLAYER_IMPACT: 0,
    MISSED_ATTACK: 0,
    DISENGAGED: 0,
    ENVIRONMENT_COLLISION: 0,
  };
  private readonly movement = new PlayerMovementSystem();
  private readonly droneMovement = new DroneMovementSystem();
  private readonly combatResolution = new CombatResolutionSystem();
  private readonly combatStats = new CombatStats();
  get combatStatistics() {
    return this.combatStats.snapshot();
  }
  private readonly encounters: CampaignEncounterSystem;
  private readonly registry: CampaignRegistry;
  private readonly checkpoints = new CheckpointService();
  private readonly weapons = new WeaponSystem();
  private readonly projectileCombat = new ProjectileCombatSystem();
  get objectives() {
    return sectorObjectives(this.claimedPairs.size, this.hp, this.maxHp);
  }
  get bossName() {
    return this.encounters.bossName;
  }
  get bossParts() {
    return this.encounters.bossParts;
  }
  get bossCore() {
    return this.encounters.bossCore;
  }
  get aim() {
    return this.weapons.aim;
  }
  get shotsFired() {
    return this.weapons.shotsFired;
  }
  private nextId = 0;
  private seed: number;
  private levelSeed = 0;
  world!: WorldSpace;
  private readonly worldFactory: WorldFactory;
  private encounterSource?: () => void;
  readonly difficulty: Difficulty;
  constructor(
    pilot: Pilot = 'kai',
    seed = 12345,
    difficulty: Difficulty = 'HARD',
    saved?: Save | LegacySave,
    worldFactory?: WorldFactory,
    registry: CampaignRegistry = campaignRegistry,
    installDiagnostics?: (access: SimulationDiagnostics) => void,
  ) {
    this.registry = registry;
    this.encounters = new CampaignEncounterSystem(registry);
    this.worldFactory =
      worldFactory ??
      ((level) =>
        straightWorld(
          registry === campaignRegistry && registry.isAuthored(level)
            ? routeLengthMeters(level)
            : (registry.sector(level)?.duration ?? levelConfig(level).length) *
                TRAVEL_SPEED_METERS_PER_SECOND,
        ));
    this.difficulty = difficulty;
    this.pilot = saved?.pilot ?? pilot;
    this.seed = saved?.seed ?? seed;
    if (saved) {
      this.level = saved.level;
      this.lives = saved.lives;
    }
    this.progressionValue = loadEntryProgression(saved);
    this.startLevel();
    if (saved?.version === 2) {
      this.hp = Math.min(this.maxHp, saved.hp ?? this.maxHp);
      this.shield = Math.min(
        this.progressionValue.shieldLevel,
        saved.shield ?? this.progressionValue.shieldLevel,
      );
    }
    this.checkpoints.capture(this.save());
    installDiagnostics?.({
      configureScenario: this.#configureScenario.bind(this),
      applyScenarioReward: this.#applyScenarioReward.bind(this),
      configureScenarioEquipment: this.#configureScenarioEquipment.bind(this),
      prepareScenarioTime: this.#prepareScenarioTime.bind(this),
      setEncounterSource: this.#setEncounterSource.bind(this),
    });
    this.ended = saved?.lost ?? false;
    if (this.ended) this.hp = 0;
    if (saved?.version === 2 && saved.chapterCompleted) {
      this.completed = true;
      this.routeDistanceMeters = this.routeLengthMeters;
      this.threatsValue = [];
      this.barriersValue = [];
      this.boltsValue = [];
    }
  }
  get stage() {
    return this.progressionValue.evolutionStage;
  }
  get physicalHeight() {
    return this.progressionValue.physicalHeight;
  }
  get damage() {
    return this.progressionValue.projectileDamage;
  }
  private set damage(v: number) {
    this.progressionValue.projectileDamage = v;
  }
  get maxHp() {
    return this.progressionValue.maxHealth;
  }
  get flying() {
    return this.progressionValue.flightUnlocked;
  }
  get routeLengthMeters() {
    return this.world.route.length;
  }
  get sector(): Sector | undefined {
    return this.registry.sector(this.level);
  }
  get config() {
    const cfg = levelConfig(this.level);
    return this.sector
      ? {
          ...cfg,
          damage: this.registry.difficulty(this.level).damage,
          health: this.registry.difficulty(this.level).health,
          length: this.sector.duration,
          speed: this.sector.speed,
          boss: !!this.sector.boss,
        }
      : cfg;
  }
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  get playerFoot(): Vec {
    return this.world.at(this.routeDistanceMeters, this.x, this.y);
  }
  get playerCenter(): Vec {
    return add(this.playerFoot, {
      x: 0,
      y: this.physicalHeight * combatConfig.bodyCenterRatio,
      z: 0,
    });
  }
  get forward(): Vec {
    return this.world.forward(this.routeDistanceMeters);
  }

  startLevel() {
    this.levelSeed = this.seed;
    this.world = this.worldFactory(this.level);
    this.time = 0;
    this.routeDistanceMeters = 0;
    this.x = 0;
    this.y = 0;
    this.encounters.reset(this.level);
    this.combatStats.reset();
    if (this.sector) {
      this.progressionValue.physicalHeight = playerConfig.humanHeight;
      this.progressionValue.evolutionStage = Math.min(2, this.progressionValue.evolutionStage);
      this.progressionValue.flightUnlocked = false;
    }
    this.hp = this.maxHp;
    this.shield = this.progressionValue.shieldLevel;
    this.rewards.reset();
    this.ended = false;
    this.completed = false;
    this.threatsValue = [];
    this.barriersValue = [];
    this.boltsValue = [];
    this.orbsValue = [];
    this.bursts = [];
    this.weapons.reset(this.forward);
    spawnInitialFormation(this.spawnThreat.bind(this), () => this.random());
    this.barriersValue = createSectorRewards(
      this.level,
      this.progressionValue,
      this.world,
      () => ++this.nextId,
      this.registry,
    );
  }

  spawnThreat(
    kind: ThreatKind,
    z = -40,
    x = (this.random() - 0.5) * 8,
    y = 1 + this.random() * 2,
    archetype?: Archetype,
  ) {
    const threat = createThreat(
      kind,
      z,
      x,
      y,
      {
        world: this.world,
        routeDistance: this.routeDistanceMeters,
        player: this.playerCenter,
        forward: this.forward,
        level: this.level,
        healthScale: this.config.health,
        population: this.threatsValue.length,
        id: () => ++this.nextId,
      },
      archetype,
    );
    if (threat) this.threatsValue.push(threat);
    return threat;
  }
  evolve(stage: number) {
    if (stage <= this.stage || (this.sector && stage > 2)) return;
    this.progressionValue.evolutionStage = stage;
    this.progressionValue.physicalHeight =
      stage <= 2 ? playerConfig.humanHeight : stageHeight(stage);
    this.transform = 2;
  }
  collectReward(b: Barrier) {
    const result = this.rewards.collect(b, this.progressionValue, this.level, {
      hp: this.hp,
      shield: this.shield,
    });
    if (!result) return false;
    this.hp = result.hp;
    this.shield = result.shield;
    this.rewardNotice = b.reward;
    this.transform = 2;
    return true;
  }
  save(): Save {
    return {
      version: 2,
      hp: this.hp,
      shield: this.shield,
      pilot: this.pilot,
      level: this.level,
      lives: this.lives,
      progression: structuredClone(this.progressionValue),
      lost: this.ended,
      seed: this.levelSeed,
    };
  }
  persistent(): Save {
    return this.checkpoints.persistent(this.save(), this.completed, this.seed);
  }
  heal(amount: number) {
    this.vitality.heal(amount, this.maxHp);
  }
  #configureScenario(position: {
    level?: number;
    distance?: number;
    hp?: number;
    threats?: Threat[];
    barriers?: Barrier[];
    bolts?: Bolt[];
  }) {
    if (position.level !== undefined) this.level = position.level;
    if (position.distance !== undefined) this.routeDistanceMeters = position.distance;
    if (position.hp !== undefined) this.hp = position.hp;
    if (position.threats) this.threats = position.threats;
    if (position.barriers) this.barriers = position.barriers;
    if (position.bolts) this.bolts = position.bolts;
  }
  #applyScenarioReward(reward: Reward) {
    return applyReward(this.progressionValue, reward, this.level);
  }
  #configureScenarioEquipment(equipment: Partial<Progression>) {
    Object.assign(this.progressionValue, equipment);
  }
  restart() {
    if (this.completed || this.ended) return false;
    this.vitality.consumeLife();
    this.ended = true;
    this.hp = 0;
    return this.retry();
  }
  retry() {
    if (!this.ended || !this.lives) return false;
    const e = this.checkpoints.restore();
    this.progressionValue = structuredClone(e.progression);
    this.seed = e.seed;
    this.startLevel();
    this.hp = e.hp ?? this.maxHp;
    this.shield = e.shield ?? this.progressionValue.shieldLevel;
    return true;
  }
  next() {
    if (!this.completed) return false;
    const x = this.x,
      y = this.y,
      hp = this.hp,
      shield = this.shield;
    this.level++;
    // Geographic sectors currently have separate surveyed origins; do not carry
    // old world coordinates into an unrelated local coordinate system.
    this.startLevel();
    this.x = x;
    this.y = y;
    this.hp = hp;
    this.shield = shield;
    this.checkpoints.capture(this.save());
    return true;
  }

  private advancePlayer(dt: number, targetX: number, targetY: number) {
    const previous = this.playerCenter;
    const position = this.movement.advance(
      this.world,
      { distance: this.routeDistanceMeters, lane: this.x, altitude: this.y },
      dt,
      targetX,
      targetY,
      this.flying,
      this.physicalHeight,
    );
    this.routeDistanceMeters = position.distance;
    this.x = position.lane;
    this.y = position.altitude;
    this.time += dt;
    this.totalTime += dt;
    this.transform = Math.max(0, this.transform - dt);
    return previous;
  }

  #prepareScenarioTime(time: number) {
    this.time = time;
    this.encounters.primeScenario(time);
  }
  #setEncounterSource(source: () => void) {
    this.encounterSource = source;
  }
  private advanceEncounter(dt: number, difficulty: number) {
    if (this.encounterSource) {
      this.encounterSource();
      return;
    }
    this.encounters.advance(this.time, dt, difficulty, this.spawnThreat.bind(this), () =>
      this.random(),
    );
  }
  private advanceDrones(
    dt: number,
    previousPlayer: Vec,
    difficulty: number,
    visible?: (t: Threat) => boolean,
  ) {
    return this.droneMovement.advance(
      this.threatsValue,
      dt,
      {
        player: this.playerCenter,
        previousPlayer,
        forward: this.forward,
        world: this.world,
        speedScale: this.config.speed * difficulty,
        routeDistance: this.routeDistanceMeters,
        lane: this.x,
        trackAfter: this.sector?.trackAfter ?? 0.68,
        activeLimit: this.sector
          ? Math.max(
              this.registry.difficulty(this.level).initialAttackSlots,
              this.sector.activeLimit - 1,
            ) +
            Math.floor(
              (this.registry.difficulty(this.level).progressionAttackSlots *
                this.routeDistanceMeters) /
                this.routeLengthMeters,
            )
          : 4 + Math.floor((4 * this.routeDistanceMeters) / this.routeLengthMeters),
        visible,
      },
      (point, size) => this.effect(point, size),
    );
  }
  private releaseDronePayloads() {
    dispatchDronePayloads(
      this.threatsValue,
      { player: this.playerCenter, forward: this.forward, world: this.world },
      () => ++this.nextId,
      (point, size) => this.effect(point, size),
    );
  }
  get projectileResolutions() {
    return { ...this.projectileCombat.resolutions };
  }
  private aimAndFire(dt: number) {
    const targets = prepareAimTargets(
      this.progressionValue,
      this.x,
      this.barriersValue,
      this.threatsValue,
    );
    this.boltsValue.push(
      ...this.weapons.fire(
        dt,
        this.playerFoot,
        terrainSlopeDirection(this.world, this.routeDistanceMeters, this.x),
        this.progressionValue,
        this.level,
        targets,
      ),
    );
  }
  private advanceShots(
    dt: number,
    previous: Map<number, Vec>,
    obstacle?: (x: number, y: number, z: number, radius: number) => boolean,
  ) {
    this.boltsValue = this.projectileCombat.advance(this.boltsValue, dt, {
      player: this.playerCenter,
      world: this.world,
      previous,
      threats: this.threatsValue,
      barriers: this.barriersValue,
      level: this.level,
      nearby: (p) => this.droneMovement.nearby(p),
      effect: (point, size) => this.effect(point, size),
      obstacle,
    });
  }
  private effect(point: Vec, size?: number, impact = false) {
    this.bursts.push({ x: point.x, y: point.y, z: point.z, age: 0, size, impact });
  }

  private resolveDeath(t: Threat) {
    if (t.bossPart && this.encounters.destroyPart(t.bossPart, this.spawnThreat.bind(this))) {
      this.heal(25);
      this.rewardNotice = 'repair';
      this.transform = 2;
    }
    t.resolution = 'SHOT_DOWN';
    t.state = 'DESTROYED';
    this.kills++;
    this.combatStats.kill(t);
    this.effect(t, t.kind === 'scout' ? 0.8 : 2);
    if (t.kind === 'missile')
      for (const other of this.threatsValue)
        if (other !== t && !other.resolution && distance(other, t) < 3) other.hp -= 35;
  }

  private resolveContacts(previous: Map<number, Vec>, previousPlayer: Vec, difficulty: number) {
    this.threatsValue = this.combatResolution.advance(
      this.threatsValue,
      {
        player: this.playerCenter,
        previousPlayer,
        forward: this.forward,
        height: this.physicalHeight,
        previous,
      },
      (t) => this.resolveDeath(t),
      (t) => {
        const impact = droneProfile(t.kind, t.archetype).impact * this.config.damage * difficulty;
        const damage = this.vitality.takeDamage(this.progressionValue.armorLevel, impact);
        this.combatStats.impact(t, damage.health, damage.shield);
        this.effect(t, t.kind === 'scout' ? 1 : 2.4, true);
      },
      this.resolutions,
    );
  }
  private collectNearbyRewards() {
    this.barriersValue = this.rewards.nearby(
      this.barriersValue,
      this.x,
      this.routeDistanceMeters,
      (b) => {
        if (this.collectReward(b)) this.effect(b, 1.2);
      },
    );
  }
  step(
    dt: number,
    targetX: number,
    targetY = 0,
    visible?: (t: Threat) => boolean,
    obstacle?: (x: number, y: number, z: number, radius: number) => boolean,
  ) {
    if (this.ended || this.completed || dt <= 0) return;
    if (this.progressionValue.unlockedAbilities.includes('regeneration'))
      this.shield = Math.min(this.progressionValue.shieldLevel, this.shield + 2 * dt);
    const previousPlayer = this.advancePlayer(dt, targetX, targetY);
    const difficulty =
      this.difficulty === 'NORMAL' ? 0.78 : this.difficulty === 'NIGHTMARE' ? 1.25 : 1;
    this.advanceEncounter(dt, difficulty);
    const previous = this.advanceDrones(dt, previousPlayer, difficulty, visible);
    this.releaseDronePayloads();
    this.aimAndFire(dt);
    this.advanceShots(dt, previous, obstacle);
    this.resolveContacts(previous, previousPlayer, difficulty);
    this.collectNearbyRewards();
    this.bursts = this.bursts.filter((b) => (b.age += dt) < combatConfig.deathEffectSeconds);
    if (this.hp <= 0) {
      this.hp = 0;
      this.ended = true;
      this.vitality.consumeLife();
    } else if (this.encounters.canFinish(this.routeDistanceMeters >= this.routeLengthMeters))
      this.completed = true;
  }
}
