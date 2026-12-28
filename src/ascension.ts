import { routeLengthMeters, TRAVEL_SPEED_METERS_PER_SECOND } from './route-metrics.ts';
import { combatConfig, playerConfig, rewardConfig, droneProfiles } from './config/combat.ts';
import { muzzleLength, weaponMount } from './config/weapons.ts';
import { WorldSpace, straightWorld, type WorldFactory } from './world/world-space.ts';
import { advanceProjectile, type Collider, type Projectile } from './physics/projectile-system.ts';
import { AimController } from './physics/aim-controller.ts';
import {
  add,
  clamp,
  distance,
  dot,
  normalize,
  rightOf,
  scale,
  subtract,
} from './physics/vector.ts';
import { updateFlight, exitFlight, type FlightThreat } from './ai/drone-ai.ts';
import { director, krakow, validPair, type Sector } from './krakow.ts';
import {
  initialProgression,
  applyReward,
  canReward,
  firstPairs,
  heightLimit,
  type Progression,
  type Reward,
} from './progression.ts';
import { stageHeight } from './campaign.ts';
import { DroneGrid } from './drone-grid.ts';
import { sweptContact, type Vec, type Resolution } from './steering.ts';
import { levelConfig, type Difficulty } from './config/difficulty.ts';
export type Pilot = 'kai' | 'nova';
export type ThreatKind = 'scout' | 'heavy' | 'missile';
export interface Threat extends FlightThreat {
  id: number;
  hp: number;
  max: number;
  startGap: number;
  bossPart?: string;
}
export interface Barrier {
  id: number;
  pair: number;
  reward: Reward;
  y: number;
  lane: number;
  distanceMeters: number;
  x: number;
  z: number;
  hp: number;
  max: number;
  unlocked: boolean;
}
export type Bolt = Projectile;
export interface Energy {
  x: number;
  y: number;
  z: number;
  value: number;
}
export interface Save {
  version: 2;
  pilot: Pilot;
  level: number;
  lives: number;
  progression: Progression;
  lost: boolean;
  seed: number;
}
export interface LegacySave {
  version: 1;
  pilot: Pilot;
  level: number;
  lives: number;
  stage: number;
  energy: number;
  damage: number;
  lost: boolean;
  seed: number;
}
export const scoutHealth = (level: number) =>
  level === 1
    ? 10
    : level === 2
      ? 15
      : level === 3
        ? 20
        : Math.min(1e12, 20 + 6 * (level - 3) ** 1.25);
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
  shotsFired = 0;
  x = 0;
  y = 0;
  ended = false;
  completed = false;
  transform = 0;
  threats: Threat[] = [];
  barriers: Barrier[] = [];
  bolts: Bolt[] = [];
  orbs: Energy[] = [];
  claimedPairs = new Set<number>();
  rewardNotice = '';
  bursts: { x: number; y: number; z: number; age: number; size?: number; impact?: boolean }[] = [];
  resolutions: Record<Resolution, number> = {
    SHOT_DOWN: 0,
    PLAYER_IMPACT: 0,
    MISSED_ATTACK: 0,
    DISENGAGED: 0,
    ENVIRONMENT_COLLISION: 0,
  };
  private grid = new DroneGrid<Threat>();
  private chapter: ReturnType<typeof director> | undefined;
  bossParts: string[] = [];
  bossCore = false;
  bossName = '';
  private bossAttack = 0;
  entry!: Save;
  private nextId = 0;
  private seed: number;
  private levelSeed = 0;
  world!: WorldSpace;
  private readonly worldFactory: WorldFactory;
  readonly aim = new AimController();
  private fire = 0;
  private spawn = 0;
  private missile = false;
  private heavy = false;
  private boss = false;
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
    this.entry = this.save();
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
      ? { ...cfg, length: this.sector.duration, speed: this.sector.speed, boss: !!this.sector.boss }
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
    this.chapter = this.sector ? director(this.level) : undefined;
    this.bossParts = [];
    this.bossCore = false;
    this.bossName = '';
    this.bossAttack = 0;
    if (this.sector) {
      this.progression.physicalHeight = playerConfig.humanHeight;
      this.progression.evolutionStage = Math.min(2, this.progression.evolutionStage);
      this.progression.flightUnlocked = false;
    }
    this.hp = this.maxHp;
    this.shield = this.progression.shieldLevel;
    this.claimedPairs.clear();
    this.ended = false;
    this.completed = false;
    this.threats = [];
    this.barriers = [];
    this.bolts = [];
    this.orbs = [];
    this.bursts = [];
    this.fire = 0;
    this.shotsFired = 0;
    this.spawn = 0;
    this.missile = false;
    this.heavy = false;
    this.boss = false;
    this.aim.reset(this.forward);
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
    if (this.chapter) {
      for (const event of director(this.level).advance(this.config.length)) {
        if (event.kind !== 'choice') continue;
        const pair = validPair(event.offers, (r) => canReward(this.progression, r, this.level));
        if (pair) this.addRewardPair(pair, 12.5 + event.at * TRAVEL_SPEED_METERS_PER_SECOND, 2);
      }
    } else {
      firstPairs.forEach((offers, i) => {
        const pair = offers.map((r, j) =>
          canReward(this.progression, r, this.level) ? r : j === 0 ? 'repair' : 'health',
        ) as Reward[];
        if (i === 3 && canReward(this.progression, 'exo', this.level)) pair[0] = 'exo';
        if (i === 4 && canReward(this.progression, 'mech', this.level)) pair[0] = 'mech';
        this.addRewardPair(pair, 12.5 + i * 18, 2 + i * 0.35);
      });
    }
  }

  private addRewardPair(offers: readonly Reward[], distanceMeters: number, hits: number) {
    const pair = ++this.nextId;
    for (let i = 0; i < offers.length; i++) {
      const lane = i ? combatConfig.capsuleLane : -combatConfig.capsuleLane;
      const position = this.world.at(distanceMeters, lane, combatConfig.capsuleHeight);
      const hp = Math.max(10, Math.round(this.damage * this.progression.projectileCount * hits));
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

  spawnThreat(kind: ThreatKind, z = -40, x = (this.random() - 0.5) * 8, y = 1 + this.random() * 2) {
    if (
      this.threats.length >=
      (kind === 'scout' ? combatConfig.maxThreats - 4 : combatConfig.maxThreats)
    )
      return;
    const gap = Math.max(17.5, 2.5 - z);
    const forecast = Math.min(gap * 0.4, 14);
    let position = this.world.offset(this.routeDistanceMeters + forecast, x, y, gap - forecast);
    if (dot(subtract(position, this.playerCenter), this.forward) < gap * 0.65)
      position = this.world.offset(this.routeDistanceMeters, x, y, gap);
    const radius = droneProfiles[kind].radius;
    position.y = Math.max(position.y, this.world.ground(position.x, position.z) + y);
    for (let n = 0; n < 12 && this.world.solid(position, radius); n++) position.y += 1.2;
    if (this.world.solid(position, radius)) return;
    const predicted = this.world.at(this.routeDistanceMeters + gap * 0.42, 0, 1.3);
    const direction = normalize(subtract(predicted, position));
    const hp =
      kind === 'scout' ? scoutHealth(this.level) : droneProfiles[kind].health * this.config.health;
    const threat: Threat = {
      ...position,
      id: ++this.nextId,
      kind,
      vx: direction.x,
      vy: direction.y,
      vz: direction.z,
      hp,
      max: hp,
      age: 0,
      readable: 0,
      telegraph: 0,
      state: 'APPROACH',
      radius,
      target: predicted,
      startGap: distance(position, this.playerCenter),
      approachDirection: direction,
    };
    this.threats.push(threat);
    return threat;
  }
  evolve(stage: number) {
    if (stage <= this.stage || (this.sector && stage > 2)) return;
    this.progression.evolutionStage = stage;
    this.progression.physicalHeight = stage <= 2 ? playerConfig.humanHeight : stageHeight(stage);
    this.transform = 2;
  }
  collectReward(b: Barrier) {
    if (
      this.claimedPairs.has(b.pair) ||
      !b.unlocked ||
      !canReward(this.progression, b.reward, this.level)
    )
      return false;
    const before = this.physicalHeight,
      health = this.maxHp;
    applyReward(this.progression, b.reward, this.level);
    this.claimedPairs.add(b.pair);
    this.rewardNotice = b.reward;
    this.transform = 2;
    if (b.reward === 'repair') this.hp = Math.min(this.maxHp, this.hp + rewardConfig.repairHealth);
    else if (this.maxHp > health) this.hp += this.maxHp - health;
    if (b.reward === 'shield') this.shield += rewardConfig.shieldStrength;
    if (this.physicalHeight > before) this.transform = 2;
    return true;
  }
  save(): Save {
    return {
      version: 2,
      pilot: this.pilot,
      level: this.level,
      lives: this.lives,
      progression: structuredClone(this.progression),
      lost: this.ended,
      seed: this.levelSeed,
    };
  }
  persistent(): Save {
    if (this.completed)
      return { ...this.save(), level: this.level + 1, seed: this.seed, lost: false };
    return { ...this.entry, lives: this.lives, lost: this.ended };
  }
  retry() {
    if (!this.ended || !this.lives) return false;
    const e = this.entry;
    this.progression = structuredClone(e.progression);
    this.seed = e.seed;
    this.startLevel();
    return true;
  }
  next() {
    if (!this.completed) return false;
    const x = this.x,
      y = this.y;
    this.level++;
    // Geographic sectors currently have separate surveyed origins; do not carry
    // old world coordinates into an unrelated local coordinate system.
    this.startLevel();
    this.x = x;
    this.y = y;
    this.entry = this.save();
    return true;
  }

  private advancePlayer(dt: number, targetX: number, targetY: number) {
    const previous = this.playerCenter;
    const lane = this.x;
    this.routeDistanceMeters = Math.min(
      this.routeLengthMeters,
      this.routeDistanceMeters + dt * TRAVEL_SPEED_METERS_PER_SECOND,
    );
    this.time += dt;
    this.totalTime += dt;
    this.transform = Math.max(0, this.transform - dt);
    this.x += clamp(
      clamp(targetX, -combatConfig.maxLane, combatConfig.maxLane) - this.x,
      -combatConfig.lateralSpeed * dt,
      combatConfig.lateralSpeed * dt,
    );
    this.y += clamp((this.flying ? clamp(targetY, 0, 5) : 0) - this.y, -5 * dt, 5 * dt);
    if (this.world.solid(this.playerCenter, combatConfig.playerRadius)) this.x = lane;
    return previous;
  }

  private advanceEncounter(dt: number, difficulty: number) {
    const cfg = this.config;
    if (this.chapter) {
      for (const event of this.chapter.advance(this.time)) {
        if (event.kind === 'wave') {
          for (let i = 0; i < event.count; i++) {
            const lane =
              event.formation === 'left'
                ? -4
                : event.formation === 'right'
                  ? 4
                  : event.formation === 'split'
                    ? i % 2
                      ? -4
                      : 4
                    : 0;
            this.spawnThreat(
              'scout',
              -combatConfig.spawnGap - Math.floor(i / 5) * 2,
              lane + ((i % 5) - 2) * event.spacing + (i >= 5 ? (i % 2 ? 3 : -3) : 0),
              1 + this.random() * 3,
            );
          }
        } else if (event.kind === 'boss') {
          this.bossName = event.boss;
          this.bossParts = [...event.parts];
          for (let i = 0; i < 2; i++) {
            const part = this.spawnThreat('heavy', -25, i ? -2 : 2, 2);
            if (part) {
              part.bossPart = event.parts[i];
              part.hp = part.max = 100 + this.level * 15;
            }
          }
        } else if (event.kind !== 'choice')
          this.spawnThreat(event.kind, -32, event.kind === 'missile' ? -2.5 : 0, 2);
      }
      if (this.bossName && !this.bossCore) {
        this.bossAttack -= dt;
        if (this.bossAttack <= 0) {
          this.bossAttack = 7;
          this.spawnThreat(
            this.bossName === 'relay' ? 'scout' : 'missile',
            -30,
            (this.random() - 0.5) * 5,
            1.5,
          );
        }
      }
      return;
    }
    this.spawn -= dt;
    if (this.spawn <= 0) {
      this.spawnThreat('scout');
      this.spawn = 1 / (cfg.throughput * difficulty);
    }
    if (this.time >= 12 && !this.missile) {
      this.spawnThreat('missile', -30, -2.5, 1.4);
      this.missile = true;
    }
    if (this.time >= 22 && !this.heavy) {
      this.spawnThreat('heavy', -25, 0, 1.5);
      this.heavy = true;
    }
    if (cfg.boss && this.time >= 34 && !this.boss) {
      this.spawnThreat('heavy', -36, 0, 2.2);
      this.boss = true;
    }
  }

  private advanceDrones(
    dt: number,
    previousPlayer: Vec,
    difficulty: number,
    visible?: (t: Threat) => boolean,
  ) {
    const player = this.playerCenter,
      forward = this.forward;
    const velocity = scale(subtract(player, previousPlayer), 1 / dt);
    const previous = new Map<number, Vec>();
    let active = this.threats.filter(
      (t) =>
        t.kind === 'scout' &&
        !t.resolution &&
        ['TRACK', 'ATTACK_TELEGRAPH', 'INTERCEPT'].includes(t.state),
    ).length;
    for (const t of this.threats) {
      if (t.hp <= 0 || t.resolution) continue;
      previous.set(t.id, { x: t.x, y: t.y, z: t.z });
      const delta = subtract(t, player),
        ahead = dot(delta, forward);
      const gap = distance(t, player);
      const readable =
        ahead > 0 &&
        (visible ? visible(t) : gap < 50 && ahead > gap * 0.55) &&
        (gap > 20 || this.world.lineClear(player, t));
      if (t.bossPart) {
        t.age += dt;
        t.readable = readable ? t.readable + dt : 0;
        continue;
      }
      const wasApproaching = t.state === 'APPROACH' || t.state === 'REPOSITION';
      updateFlight(t, dt, {
        player,
        velocity,
        forward,
        readable,
        speedScale: this.config.speed * difficulty,
        trackAfter: this.sector?.trackAfter ?? 0.68,
        mayTrack:
          t.kind !== 'scout' ||
          active <
            Math.max(
              4 + Math.floor((4 * this.routeDistanceMeters) / this.routeLengthMeters),
              this.sector?.activeLimit ?? 4,
            ),
      });
      if (wasApproaching && t.state === 'TRACK') active++;
    }
    this.grid.separate(this.threats, dt);
    for (const t of this.threats) {
      if (t.resolution || t.bossPart) continue;
      const floor = this.world.ground(t.x, t.z) + t.radius + combatConfig.droneFloorClearance;
      t.y = Math.max(t.y, floor);
      if (!this.world.solid(t, t.radius)) continue;
      const old = previous.get(t.id);
      if (old) {
        t.x = old.x;
        t.z = old.z;
        t.y = old.y + dt * 3;
        t.vy = Math.max(t.vy, 2);
      }
      if (!old || this.world.solid(t, t.radius)) {
        t.resolution = 'ENVIRONMENT_COLLISION';
        this.effect(t, 0.8);
      }
    }
    this.grid.rebuild(this.threats);
    return previous;
  }

  private aimAndFire(dt: number) {
    const forward = this.forward;
    const size = this.physicalHeight / 1.7;
    const base = add(
      add(this.playerFoot, { x: 0, y: weaponMount.height * size, z: 0 }),
      scale(forward, weaponMount.forward * size),
    );
    const targets = [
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
        priority: false,
        alive: t.hp > 0 && !t.resolution,
      })),
    ];
    const direction = this.aim.update(base, forward, targets, dt);
    this.fire -= dt;
    if (this.fire > 0) return;
    this.fire = 1 / this.progression.fireRate;
    this.shotsFired++;
    const right = normalize(rightOf(direction));
    for (let i = 0; i < this.progression.projectileCount; i++) {
      const offset = (i - (this.progression.projectileCount - 1) / 2) * weaponMount.spacing * size;
      const origin = add(
        add(base, scale(right, offset)),
        scale(direction, muzzleLength(this.progression, this.level) * size),
      );
      const velocity = scale(direction, combatConfig.projectileSpeed);
      this.bolts.push({
        ...origin,
        power: this.damage,
        vx: velocity.x,
        vy: velocity.y,
        vz: velocity.z,
        remainingRange: combatConfig.projectileRange,
        penetration: this.progression.unlockedAbilities.includes('pierce') ? 1 : 0,
        hitIds: [],
      });
    }
  }

  private advanceShots(
    dt: number,
    previous: Map<number, Vec>,
    obstacle?: (x: number, y: number, z: number, radius: number) => boolean,
  ) {
    const player = this.playerCenter;
    const colliders: Collider[] = [];
    for (const t of this.threats) {
      const tolerance = Math.min(0.18, distance(player, t) * 0.003);
      colliders.push({
        id: t.id,
        position: t,
        previous: previous.get(t.id) ?? t,
        radius: {
          x: t.radius + 0.13 + tolerance,
          y: t.radius + 0.18 + tolerance,
          z: t.radius + 0.2,
        },
        alive: () => t.hp > 0 && !t.resolution,
        hit: (power, point) => this.hitThreat(t, power, point),
      });
    }
    for (const t of this.barriers)
      colliders.push({
        id: t.id,
        position: t,
        previous: t,
        radius: { x: combatConfig.capsuleRadius, y: 1.13, z: combatConfig.capsuleRadius },
        alive: () => t.hp > 0,
        hit: (power, point) => {
          t.hp -= power;
          this.effect(point, t.hp <= 0 ? 0.8 : undefined);
        },
      });
    const solid = (p: Vec, r: number) => this.world.solid(p, r) || !!obstacle?.(p.x, p.y, p.z, r);
    this.bolts = this.bolts.filter((b) =>
      advanceProjectile(b, dt, colliders, solid, (a, b, r) => this.world.sweepFootprints(a, b, r)),
    );
  }

  private hitThreat(t: Threat, power: number, point: Vec) {
    t.hp -= power;
    this.effect(point);
    if (t.kind !== 'scout' || t.hp > 0) return;
    const nearby = this.grid
      .nearby(t)
      .filter(
        (other) =>
          other !== t &&
          other.kind === 'scout' &&
          other.hp > 0 &&
          !other.resolution &&
          distance(other, t) <= combatConfig.scoutSplashRadius,
      )
      .sort((a, b) => distance(a, t) - distance(b, t))[0];
    if (nearby) {
      nearby.hp -= this.level === 1 ? nearby.hp : power * 0.5;
      this.effect(nearby, 0.55);
    }
  }
  private effect(point: Vec, size?: number, impact = false) {
    this.bursts.push({ x: point.x, y: point.y, z: point.z, age: 0, size, impact });
  }

  private resolveDeath(t: Threat) {
    if (t.bossPart && this.chapter) {
      this.chapter.destroyPart(t.bossPart);
      this.bossParts = this.bossParts.filter((p) => p !== t.bossPart);
      if (t.bossPart === 'core') {
        this.bossCore = true;
        this.hp = Math.min(this.maxHp, this.hp + 25);
        this.rewardNotice = 'repair';
        this.transform = 2;
      } else if (!this.bossParts.length) {
        const core = this.spawnThreat('heavy', -15, 0, 1.2);
        if (core) {
          core.bossPart = 'core';
          core.hp = core.max = 200 + this.level * 25;
        }
      }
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
    const player = this.playerCenter,
      forward = this.forward;
    for (const t of this.threats) {
      if (t.hp <= 0 && !t.resolution) this.resolveDeath(t);
      if (t.resolution) continue;
      const old = previous.get(t.id);
      const warned =
        t.readable >= combatConfig.contactWarningSeconds &&
        t.telegraph > 0 &&
        t.age - t.telegraph >= combatConfig.telegraphSeconds &&
        t.state === 'INTERCEPT';
      const radius = (combatConfig.playerRadius * this.physicalHeight) / 1.7 + t.radius;
      if (
        old &&
        dot(subtract(old, previousPlayer), forward) >= -0.1 &&
        warned &&
        sweptContact(old, t, previousPlayer, player, radius)
      ) {
        const impact = droneProfiles[t.kind].impact * this.config.damage * difficulty;
        const absorbed = Math.min(this.shield, impact);
        this.shield -= absorbed;
        this.hp -=
          Math.max(0, impact - absorbed) *
          (1 -
            Math.min(
              rewardConfig.maxArmorReduction,
              this.progression.armorLevel * rewardConfig.armorReduction,
            ));
        t.state = 'EXPLODE';
        t.resolution = 'PLAYER_IMPACT';
        this.effect(t, t.kind === 'scout' ? 1 : 2.4, true);
      } else if (!t.bossPart && t.state !== 'EXIT' && dot(subtract(t, player), forward) < -0.7)
        exitFlight(t, forward);
    }
    for (const t of this.threats) if (t.resolution) this.resolutions[t.resolution]++;
    this.threats = this.threats.filter((t) => !t.resolution);
  }

  private collectNearbyRewards() {
    for (const b of this.barriers) {
      if (b.hp <= 0) b.unlocked = true;
      if (
        b.unlocked &&
        !this.claimedPairs.has(b.pair) &&
        Math.abs(b.lane - this.x) < 1.1 &&
        Math.abs(b.distanceMeters - this.routeDistanceMeters) < 1.5
      ) {
        if (this.collectReward(b)) this.effect(b, 1.2);
      }
    }
    this.barriers = this.barriers.filter(
      (b) => !this.claimedPairs.has(b.pair) && b.distanceMeters > this.routeDistanceMeters - 2,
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
    const previousPlayer = this.advancePlayer(dt, targetX, targetY);
    const difficulty =
      this.difficulty === 'NORMAL' ? 0.78 : this.difficulty === 'NIGHTMARE' ? 1.25 : 1;
    this.advanceEncounter(dt, difficulty);
    const previous = this.advanceDrones(dt, previousPlayer, difficulty, visible);
    this.aimAndFire(dt);
    this.advanceShots(dt, previous, obstacle);
    this.resolveContacts(previous, previousPlayer, difficulty);
    this.collectNearbyRewards();
    this.bursts = this.bursts.filter((b) => (b.age += dt) < combatConfig.deathEffectSeconds);
    if (this.hp <= 0) {
      this.hp = 0;
      this.ended = true;
      this.lives = Math.max(0, this.lives - 1);
    } else if (
      this.chapter
        ? this.chapter.canFinish(this.routeDistanceMeters >= this.routeLengthMeters)
        : this.routeDistanceMeters >= this.routeLengthMeters
    )
      this.completed = true;
  }
}
