import { applyImpact } from './systems/damage-system.ts';
import { RewardSystem } from './systems/reward-system.ts';
import { PlayerMovementSystem } from './systems/player-movement-system.ts';
import { routeLengthMeters, TRAVEL_SPEED_METERS_PER_SECOND } from './route-metrics.ts';
import {
  archetypes,
  droneProfile,
  waveArchetype,
  type Archetype,
} from './config/enemy-archetypes.ts';
import { combatConfig, playerConfig } from './config/combat.ts';
import { WeaponSystem } from './systems/weapon-system.ts';
import { CombatResolutionSystem } from './systems/combat-resolution-system.ts';
import { DroneMovementSystem } from './ai/drone-movement-system.ts';
import { sectorObjectives } from './campaign/sector-objectives.ts';
import { targetingMode } from './config/targeting.ts';
import { chapterCombatScale, krakowDifficulty } from './config/krakow-difficulty.ts';
import { CampaignEncounterSystem } from './campaign/campaign-encounter-system.ts';
import { CheckpointService } from './persistence/checkpoint-service.ts';
import { planRewardPairs } from './systems/reward-planner.ts';
import { WorldSpace, straightWorld, type WorldFactory } from './world/world-space.ts';

import { ProjectileCombatSystem } from './systems/projectile-combat-system.ts';
import { releasePayload } from './ai/drone-payload.ts';
import { createThreat } from './ai/threat-factory.ts';
export { scoutHealth } from './ai/threat-factory.ts';

import { add, distance, normalize, subtract } from './physics/vector.ts';

import { krakow, type Sector } from './krakow.ts';
import { initialProgression, heightLimit, type Reward } from './progression.ts';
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
export class Ascension {
  pilot: Pilot;
  level = 1;
  lives = 3;
  progression = initialProgression();
  hp = 100;
  shield = 0;
  routeDistanceMeters = 0;
  time = 0;
  totalTime = 0;
  kills = 0;
  x = 0;
  y = 0;
  ended = false;
  completed = false;
  transform = 0;
  threats: Threat[] = [];
  barriers: Barrier[] = [];
  bolts: Bolt[] = [];
  orbs: Energy[] = [];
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
  private readonly encounters = new CampaignEncounterSystem();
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
  private benchmarkPopulation: number | undefined;
  private benchmarkVariant = 'scout';
  difficulty: Difficulty;
  constructor(
    pilot: Pilot = 'kai',
    seed = 12345,
    difficulty: Difficulty = 'HARD',
    saved?: Save | LegacySave,
    worldFactory: WorldFactory = (level) =>
      straightWorld(
        level <= 15
          ? routeLengthMeters(level)
          : levelConfig(level).length * TRAVEL_SPEED_METERS_PER_SECOND,
      ),
  ) {
    this.worldFactory = worldFactory;
    this.difficulty = difficulty;
    this.pilot = saved?.pilot ?? pilot;
    this.seed = saved?.seed ?? seed;
    if (saved) {
      this.level = saved.level;
      this.lives = saved.lives;
      if (saved.version === 2) this.progression = structuredClone(saved.progression);
      else {
        this.progression.physicalHeight = Math.min(
          heightLimit(saved.level),
          stageHeight(saved.stage),
        );
        this.progression.evolutionStage = Math.min(
          saved.stage,
          Array.from({ length: 12 }, (_, i) => i + 1)
            .filter((i) => stageHeight(i) <= this.progression.physicalHeight)
            .at(-1) ?? 1,
        );
      }
    }
    if (this.progression.evolutionStage <= 2)
      this.progression.physicalHeight = playerConfig.humanHeight;
    this.startLevel();
    if (saved?.version === 2) {
      this.hp = Math.min(this.maxHp, saved.hp ?? this.maxHp);
      this.shield = Math.min(
        this.progression.shieldLevel,
        saved.shield ?? this.progression.shieldLevel,
      );
    }
    this.checkpoints.capture(this.save());
    this.ended = saved?.lost ?? false;
    if (this.ended) this.hp = 0;
  }
  get stage() {
    return this.progression.evolutionStage;
  }
  get physicalHeight() {
    return this.progression.physicalHeight;
  }
  get damage() {
    return this.progression.projectileDamage;
  }
  set damage(v: number) {
    this.progression.projectileDamage = v;
  }
  get maxHp() {
    return this.progression.maxHealth;
  }
  get flying() {
    return this.progression.flightUnlocked;
  }
  get routeLengthMeters() {
    return this.world.route.length;
  }
  get sector(): Sector | undefined {
    return krakow[this.level - 1];
  }
  get config() {
    const cfg = levelConfig(this.level);
    return this.sector
      ? {
          ...cfg,
          ...chapterCombatScale(this.level),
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
    if (this.sector) {
      this.progression.physicalHeight = playerConfig.humanHeight;
      this.progression.evolutionStage = Math.min(2, this.progression.evolutionStage);
      this.progression.flightUnlocked = false;
    }
    this.hp = this.maxHp;
    this.shield = this.progression.shieldLevel;
    this.rewards.reset();
    this.ended = false;
    this.completed = false;
    this.threats = [];
    this.barriers = [];
    this.bolts = [];
    this.orbs = [];
    this.bursts = [];
    this.weapons.reset(this.forward);
    for (let i = 0; i < combatConfig.initialScouts; i++) {
      this.spawnThreat(
        'scout',
        -22 - Math.floor(i / 6) * 3 - this.random() * 1.5,
        ((i % 6) - 2.5) * 1.5 + (this.random() - 0.5) * 0.8,
        1 + this.random() * 4,
      );
    }
    this.prepareRewards();
  }

  private prepareRewards() {
    for (const plan of planRewardPairs(this.level, this.progression))
      this.addRewardPair(plan.offers, plan.distanceMeters, plan.health);
  }
  private addRewardPair(
    offers: readonly Reward[],
    distanceMeters: number,
    health: readonly number[],
  ) {
    const pair = ++this.nextId;
    for (let i = 0; i < offers.length; i++) {
      const lane = i ? combatConfig.capsuleLane : -combatConfig.capsuleLane;
      const position = this.world.at(distanceMeters, lane, combatConfig.capsuleHeight);
      const hp = health[i];
      this.barriers.push({
        ...position,
        id: ++this.nextId,
        pair,
        reward: offers[i],
        lane,
        distanceMeters,
        hp,
        max: hp,
        unlocked: false,
      });
    }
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
        population: this.threats.length,
        id: () => ++this.nextId,
      },
      archetype,
    );
    if (threat) this.threats.push(threat);
    return threat;
  }
  evolve(stage: number) {
    if (stage <= this.stage || (this.sector && stage > 2)) return;
    this.progression.evolutionStage = stage;
    this.progression.physicalHeight = stage <= 2 ? playerConfig.humanHeight : stageHeight(stage);
    this.transform = 2;
  }
  collectReward(b: Barrier) {
    const result = this.rewards.collect(b, this.progression, this.level, {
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
      progression: structuredClone(this.progression),
      lost: this.ended,
      seed: this.levelSeed,
    };
  }
  persistent(): Save {
    return this.checkpoints.persistent(this.save(), this.completed, this.seed);
  }
  retry() {
    if (!this.ended || !this.lives) return false;
    const e = this.checkpoints.restore();
    this.progression = structuredClone(e.progression);
    this.seed = e.seed;
    this.startLevel();
    this.hp = e.hp ?? this.maxHp;
    this.shield = e.shield ?? this.progression.shieldLevel;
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

  prepareScenarioTime(time: number) {
    this.time = time;
    this.encounters.primeScenario(time);
  }
  configureBenchmark(population: number, variant = 'scout') {
    if (!Number.isInteger(population) || population < 0 || population > 300)
      throw new RangeError('Benchmark population');
    this.benchmarkPopulation = population;
    this.benchmarkVariant = variant;
    if (variant === 'projectiles') {
      this.progression.fireRate = 6;
      this.progression.projectileCount = 3;
      this.progression.unlockedAbilities = ['pierce'];
    }
    this.threats = [];
    this.barriers = [];
    this.refreshBenchmarkPopulation();
  }
  private refreshBenchmarkPopulation() {
    const population = this.benchmarkPopulation;
    if (population === undefined) return;
    for (
      let i = this.threats.length, tries = 0;
      i < population && tries < population * 3;
      tries++
    ) {
      const slot = Math.floor(this.random() * 300);
      const archetype = this.benchmarkVariant === 'mixed' ? waveArchetype(15, i, slot) : undefined;
      if (
        this.spawnThreat(
          this.benchmarkVariant === 'heavy'
            ? 'heavy'
            : archetype
              ? archetypes[archetype].body
              : this.benchmarkVariant === 'explosions'
                ? 'missile'
                : 'scout',
          -18 - Math.floor(slot / 12) * 1.6,
          ((slot % 12) - 5.5) * 1.3,
          1 + this.random() * 4,
          archetype,
        )
      )
        i++;
    }
  }
  private advanceEncounter(dt: number, difficulty: number) {
    if (this.benchmarkPopulation !== undefined) {
      this.refreshBenchmarkPopulation();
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
      this.threats,
      dt,
      {
        player: this.playerCenter,
        previousPlayer,
        forward: this.forward,
        world: this.world,
        speedScale: this.config.speed * difficulty,
        trackAfter: this.sector?.trackAfter ?? 0.68,
        activeLimit: this.sector
          ? Math.max(krakowDifficulty.initialAttackSlots, this.sector.activeLimit - 1) +
            Math.floor(
              (krakowDifficulty.progressionAttackSlots * this.routeDistanceMeters) /
                this.routeLengthMeters,
            )
          : 4 + Math.floor((4 * this.routeDistanceMeters) / this.routeLengthMeters),
        visible,
      },
      (point, size) => this.effect(point, size),
    );
  }
  private releaseDronePayloads() {
    const context = { player: this.playerCenter, forward: this.forward, world: this.world };
    for (const threat of this.threats.slice())
      releasePayload(threat, context, (kind, origin) => {
        const radius = droneProfile(kind).radius;
        if (this.threats.length >= combatConfig.maxThreats || this.world.solid(origin, radius))
          return;
        const direction = normalize(subtract(context.player, origin));
        const hp = droneProfile(kind).health;
        this.threats.push({
          ...origin,
          id: ++this.nextId,
          kind,
          hp,
          max: hp,
          radius,
          state: 'APPROACH',
          age: 0,
          readable: 0,
          telegraph: 0,
          vx: direction.x,
          vy: direction.y,
          vz: direction.z,
          target: context.player,
          startGap: distance(origin, context.player),
          approachDirection: direction,
        });
        this.effect(origin, 0.3);
      });
  }
  private aimAndFire(dt: number) {
    const mode = targetingMode(this.progression);
    const targets =
      mode === 'FORWARD_ONLY' || mode === 'FIXED_SPREAD'
        ? []
        : [
            ...this.barriers.map((t) => ({
              id: t.id,
              position: t,
              radius: 0.92,
              priority: Math.abs(t.lane - this.x) < 0.85,
              alive: t.hp > 0,
            })),
            ...this.threats.map((t) => ({
              id: t.id,
              position: t,
              radius: t.radius,
              velocity: { x: t.vx, y: t.vy, z: t.vz },
              priority: false,
              alive: t.hp > 0 && !t.resolution,
            })),
          ];
    this.bolts.push(
      ...this.weapons.fire(
        dt,
        this.playerFoot,
        this.forward,
        this.progression,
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
    this.bolts = this.projectileCombat.advance(this.bolts, dt, {
      player: this.playerCenter,
      world: this.world,
      previous,
      threats: this.threats,
      barriers: this.barriers,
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
      this.hp = Math.min(this.maxHp, this.hp + 25);
      this.rewardNotice = 'repair';
      this.transform = 2;
    }
    t.resolution = 'SHOT_DOWN';
    t.state = 'DESTROYED';
    this.kills++;
    this.effect(t, t.kind === 'scout' ? 0.8 : 2);
    if (t.kind === 'missile')
      for (const other of this.threats)
        if (other !== t && !other.resolution && distance(other, t) < 3) other.hp -= 35;
  }

  private resolveContacts(previous: Map<number, Vec>, previousPlayer: Vec, difficulty: number) {
    this.threats = this.combatResolution.advance(
      this.threats,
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
        const result = applyImpact(
          { hp: this.hp, shield: this.shield },
          this.progression.armorLevel,
          impact,
        );
        this.hp = result.hp;
        this.shield = result.shield;
        this.effect(t, t.kind === 'scout' ? 1 : 2.4, true);
      },
      this.resolutions,
    );
  }
  private collectNearbyRewards() {
    this.barriers = this.rewards.nearby(this.barriers, this.x, this.routeDistanceMeters, (b) => {
      if (this.collectReward(b)) this.effect(b, 1.2);
    });
  }
  step(
    dt: number,
    targetX: number,
    targetY = 0,
    visible?: (t: Threat) => boolean,
    obstacle?: (x: number, y: number, z: number, radius: number) => boolean,
  ) {
    if (this.ended || this.completed || dt <= 0) return;
    if (this.progression.unlockedAbilities.includes('regeneration'))
      this.shield = Math.min(this.progression.shieldLevel, this.shield + 2 * dt);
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
      this.lives = Math.max(0, this.lives - 1);
    } else if (this.encounters.canFinish(this.routeDistanceMeters >= this.routeLengthMeters))
      this.completed = true;
  }
}
