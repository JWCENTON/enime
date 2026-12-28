import { routeLengthMeters, TRAVEL_SPEED_METERS_PER_SECOND } from './route-metrics.ts';
import { impactTime, shotVelocity } from './projectiles.ts';
import { director, krakow, validPair, canTrack, type Sector } from './krakow.ts';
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
import { steer, sweptContact, type SteeringThreat, type Resolution } from './steering.ts';
import { levelConfig, type Difficulty } from './battle.ts';
export type Pilot = 'kai' | 'nova';
export type ThreatKind = 'scout' | 'heavy' | 'missile';
export interface Threat extends SteeringThreat {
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
  x: number;
  z: number;
  hp: number;
  max: number;
  unlocked: boolean;
}
export interface Bolt {
  x: number;
  y: number;
  z: number;
  power: number;
  vx?: number;
  vy?: number;
  vz?: number;
  penetration?: number;
  hitIds?: number[];
}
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
  ) {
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
    if (this.progression.evolutionStage <= 2) this.progression.physicalHeight = 1.7;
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
    return this.sector
      ? routeLengthMeters(this.level)
      : this.config.length * TRAVEL_SPEED_METERS_PER_SECOND;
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
  startLevel() {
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
      this.progression.physicalHeight = 1.7;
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
    this.spawn = 0;
    this.missile = false;
    this.heavy = false;
    this.boss = false;
    for (let i = 0; i < 150; i++)
      this.spawnThreat(
        'scout',
        -18 - Math.floor(i / 10) * 1.4 - this.random() * 1.5,
        ((i % 10) - 4.5) * 0.85 + (this.random() - 0.5) * 0.7,
        0.8 + this.random() * 4.2,
      );
    if (this.chapter) {
      const schedule = director(this.level).advance(this.config.length);
      for (const event of schedule)
        if (event.kind === 'choice') {
          const pair = validPair(event.offers, (r) => canReward(this.progression, r, this.level));
          if (pair) {
            const id = ++this.nextId;
            for (let i = 0; i < 2; i++) {
              const hp = Math.max(
                10,
                Math.round(this.damage * this.progression.projectileCount * 2),
              );
              this.barriers.push({
                id: ++this.nextId,
                pair: id,
                reward: pair[i],
                x: i ? 2.4 : -2.4,
                z: -10 - event.at * 2.2,
                hp,
                max: hp,
                unlocked: false,
              });
            }
          }
        }
    } else
      for (let i = 0; i < firstPairs.length; i++) {
        const pair = firstPairs[i].map((r, j) =>
          canReward(this.progression, r, this.level) ? r : j === 0 ? 'repair' : 'health',
        ) as Reward[];
        if (this.level > 1 && i === 3 && canReward(this.progression, 'exo', this.level))
          pair[0] = 'exo';
        if (this.level > 1 && i === 4 && canReward(this.progression, 'mech', this.level))
          pair[0] = 'mech';
        for (let j = 0; j < 2; j++) {
          const hp = Math.max(
            10,
            Math.round(this.damage * this.progression.projectileCount * (2 + i * 0.35)),
          );
          this.barriers.push({
            id: ++this.nextId,
            pair: i,
            reward: pair[j],
            x: j === 0 ? -2.4 : 2.4,
            z: -10 - i * 18,
            hp,
            max: hp,
            unlocked: false,
          });
        }
      }
  }
  spawnThreat(kind: ThreatKind, z = -40, x = (this.random() - 0.5) * 8, y = 1 + this.random() * 2) {
    if (this.threats.length >= (kind === 'scout' ? 416 : 420)) return;
    const hp =
      kind === 'scout'
        ? scoutHealth(this.level)
        : (kind === 'missile' ? 70 : 300) * this.config.health;
    this.threats.push({
      id: ++this.nextId,
      kind,
      x,
      y,
      z: Math.min(-15, z),
      vx: -x * 0.025,
      vy: 0,
      vz: 0,
      hp,
      max: hp,
      age: 0,
      readable: 0,
      telegraph: 0,
      state: 'APPROACH',
      radius: kind === 'scout' ? 0.42 : kind === 'heavy' ? 0.95 : 0.65,
      target: { x: 0, y: 1, z: 2.5 },
      startGap: 2.5 - Math.min(-15, z),
    });
  }
  evolve(stage: number) {
    if (stage <= this.stage || (this.sector && stage > 2)) return;
    this.progression.evolutionStage = stage;
    this.progression.physicalHeight = stage <= 2 ? 1.7 : stageHeight(stage);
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
    if (b.reward === 'repair') this.hp = Math.min(this.maxHp, this.hp + 35);
    else if (this.maxHp > health) this.hp += this.maxHp - health;
    if (b.reward === 'shield') this.shield += 30;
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
      seed: this.seed,
    };
  }
  persistent(): Save {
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
    const remain = this.threats.filter((t) => !t.resolution && t.z < -8).slice(0, 40);
    this.level++;
    this.startLevel();
    this.x = x;
    this.y = y;
    this.threats = this.threats.slice(0, 90);
    for (const t of remain)
      this.threats.push({
        ...t,
        bossPart: undefined,
        state: 'APPROACH',
        readable: 0,
        telegraph: 0,
      });
    this.entry = this.save();
    return true;
  }
  step(
    dt: number,
    targetX: number,
    targetY = 0,
    visible?: (t: Threat) => boolean,
    obstacle?: (x: number, y: number, z: number, radius: number) => boolean,
    map?: (p: { x: number; y: number; z: number }) => { x: number; y: number; z: number },
    muzzles?: { x: number; y: number; z: number }[],
    visibleRangeMeters = 140,
  ) {
    if (this.ended || this.completed) return;
    const previousDistance = this.routeDistanceMeters;
    this.routeDistanceMeters = Math.min(
      this.routeLengthMeters,
      this.routeDistanceMeters + dt * TRAVEL_SPEED_METERS_PER_SECOND,
    );
    const travelled = this.routeDistanceMeters - previousDistance;
    this.time += dt;
    this.totalTime += dt;
    this.transform = Math.max(0, this.transform - dt);
    const previousPlayer = { x: this.x, y: this.y + this.physicalHeight * 0.59, z: 2.5 };
    this.x += Math.max(-8 * dt, Math.min(8 * dt, Math.max(-3.7, Math.min(3.7, targetX)) - this.x));
    this.y += Math.max(
      -5 * dt,
      Math.min(5 * dt, (this.flying ? Math.max(0, Math.min(5, targetY)) : 0) - this.y),
    );
    if (
      obstacle?.(
        this.x,
        this.y + this.physicalHeight * 0.59,
        2.5,
        (0.45 * this.physicalHeight) / 1.7,
      )
    )
      this.x = previousPlayer.x;
    const cfg = this.config;
    const difficulty =
      this.difficulty === 'NORMAL' ? 0.78 : this.difficulty === 'NIGHTMARE' ? 1.25 : 1;
    if (this.chapter) {
      for (const event of this.chapter.advance(this.time)) {
        if (event.kind === 'wave') {
          for (let i = 0; i < event.count; i++) {
            const lane =
              event.formation === 'left'
                ? -2.8
                : event.formation === 'right'
                  ? 2.8
                  : event.formation === 'split'
                    ? i % 2
                      ? -2.8
                      : 2.8
                    : 0;
            this.spawnThreat(
              'scout',
              -Math.max(65, visibleRangeMeters * 0.65) - Math.floor(i / 5) * 2,
              lane + ((i % 5) - 2) * event.spacing,
              1 + this.random() * 3,
            );
          }
        } else if (event.kind === 'choice') {
        } else if (event.kind === 'boss') {
          this.bossName = event.boss;
          this.bossParts = [...event.parts];
          for (let i = 0; i < 2; i++) {
            this.spawnThreat('heavy', -25, i ? -2 : 2, 1.3);
            const part = this.threats.at(-1);
            if (part) {
              part.bossPart = event.parts[i];
              part.hp = part.max = 100 + this.level * 15;
            }
          }
        } else this.spawnThreat(event.kind, -32, event.kind === 'missile' ? -2.5 : 0, 1.4);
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
    } else {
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
    const player = { x: this.x, y: this.y + this.physicalHeight * 0.59, z: 2.5 };
    const velocity = {
      x: (player.x - previousPlayer.x) / dt,
      y: (player.y - previousPlayer.y) / dt,
      z: 0,
    };
    const previousThreats = new Map<number, { x: number; y: number; z: number }>();
    let activeScouts = this.threats.filter(
      (t) =>
        t.kind === 'scout' &&
        t.state !== 'APPROACH' &&
        t.state !== 'REPOSITION' &&
        t.state !== 'EXIT' &&
        !t.resolution,
    ).length;
    for (const t of this.threats) {
      if (t.hp <= 0 || t.resolution) continue;
      previousThreats.set(t.id, { x: t.x, y: t.y, z: t.z });
      const readable = visible ? visible(t) : Math.abs(t.x) < 5 && t.z > -30 && t.z < 2.8;
      if (t.state === 'EXIT') {
        t.age += dt;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        t.z += dt * 2;
        if (Math.abs(t.x) > 9 || t.z > 12) t.resolution = 'MISSED_ATTACK';
        continue;
      }
      if (t.bossPart) {
        t.age += dt;
        t.readable = readable ? t.readable + dt : 0;
        t.z = Math.min(-7, t.z + dt * 1.6);
        continue;
      }
      if (
        this.sector &&
        t.kind === 'scout' &&
        (t.state === 'APPROACH' || t.state === 'REPOSITION')
      ) {
        const gap = player.z - t.z;
        if (!canTrack(this.sector, t.startGap, gap, t.readable, activeScouts)) {
          t.age += dt;
          t.readable = readable ? t.readable + dt : 0;
          const reserveGap = Math.max(2, t.startGap * (1 - this.sector.trackAfter) - 0.02);
          if (gap > reserveGap) t.z += Math.min(dt * cfg.speed, gap - reserveGap);
          else {
            t.state = 'REPOSITION';
            t.z -= dt * 0.45;
            t.x = Math.max(-5, Math.min(5, t.x + Math.sin(t.age * 1.6 + t.id) * dt * 0.6));
            t.y = Math.max(0.65, Math.min(6, t.y + Math.cos(t.age * 1.2 + t.id) * dt * 0.3));
          }
          continue;
        }
        t.state = 'ACQUIRE_TARGET';
        activeScouts++;
      }
      steer(t, dt, player, velocity, readable, cfg.speed * difficulty, this.level === 1);
    }
    this.grid.separate(this.threats, dt);
    for (const t of this.threats)
      if (!t.resolution && !t.bossPart && obstacle?.(t.x, t.y, t.z, t.radius)) {
        const previous = previousThreats.get(t.id);
        if (previous) {
          t.x = previous.x;
          t.z = previous.z;
          t.y = Math.min(9, previous.y + dt * 2);
          if (obstacle?.(t.x, t.y, t.z, t.radius)) {
            t.resolution = 'ENVIRONMENT_COLLISION';
            this.bursts.push({ x: t.x, y: t.y, z: t.z, age: 0, size: 0.8 });
          }
        } else {
          t.resolution = 'ENVIRONMENT_COLLISION';
          this.bursts.push({ x: t.x, y: t.y, z: t.z, age: 0, size: 0.8 });
        }
      }
    this.grid.rebuild(this.threats);
    for (const b of this.barriers) b.z += travelled;
    this.fire -= dt;
    if (this.fire <= 0) {
      this.fire = 1 / this.progression.fireRate;
      for (let i = 0; i < this.progression.projectileCount; i++) {
        const socket = muzzles?.[i],
          origin = {
            x: this.x + (socket?.x ?? (i - (this.progression.projectileCount - 1) / 2) * 0.3),
            y: this.y + (socket?.y ?? this.physicalHeight * 0.59),
            z: 2.5 + (socket?.z ?? -0.9),
          };
        const velocity = shotVelocity(origin, this.threats);
        // Capsule takes priority only when directly in the player's chosen lane.
        if (
          this.barriers.some(
            (t) =>
              t.hp > 0 &&
              Math.abs(t.x - origin.x) < 0.7 &&
              t.z < origin.z &&
              t.z > origin.z - visibleRangeMeters,
          )
        )
          velocity.y = 0;
        this.bolts.push({
          ...origin,
          power: this.damage,
          vx: velocity.x,
          vy: velocity.y,
          vz: velocity.z,
          penetration: this.progression.unlockedAbilities.includes('pierce') ? 1 : 0,
          hitIds: [],
        });
      }
    }
    const project = map ?? ((p: { x: number; y: number; z: number }) => p);
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i],
        old = { x: b.x, y: b.y, z: b.z };
      b.x += (b.vx ?? 0) * dt;
      b.y += (b.vy ?? 0) * dt;
      b.z += (b.vz ?? -30) * dt;
      const a = project(old),
        end = project(b);
      let blockedAt = Infinity;
      if (obstacle) {
        const steps = Math.max(
          1,
          Math.ceil(Math.hypot(b.x - old.x, b.y - old.y, b.z - old.z) / 0.5),
        );
        for (let n = 1; n <= steps; n++) {
          const q = n / steps;
          if (
            obstacle(
              old.x + (b.x - old.x) * q,
              old.y + (b.y - old.y) * q,
              old.z + (b.z - old.z) * q,
              0.04,
            )
          ) {
            blockedAt = q;
            break;
          }
        }
      }
      const hits: { target: Threat | Barrier; time: number }[] = [];
      const check = (
        v: Threat | Barrier,
        radius: { x: number; y: number; z: number },
        previous: { x: number; y: number; z: number },
        current: { x: number; y: number; z: number },
      ) => {
        if (v.hp <= 0 || b.hitIds?.includes(v.id) || ('resolution' in v && v.resolution)) return;
        const t = impactTime(a, end, project(previous), project(current), radius);
        if (t !== undefined && t < blockedAt) hits.push({ target: v, time: t });
      };
      for (const t of this.threats) {
        const tolerance = Math.min(0.18, Math.max(0, (2.5 - t.z) * 0.003));
        check(
          t,
          { x: t.radius + 0.13 + tolerance, y: t.radius + 0.18 + tolerance, z: t.radius + 0.2 },
          previousThreats.get(t.id) ?? t,
          t,
        );
      }
      for (const t of this.barriers)
        check(
          t,
          { x: 0.92, y: 1.13, z: 0.92 },
          { x: t.x, y: 1.08, z: t.z - travelled },
          { x: t.x, y: 1.08, z: t.z },
        );
      hits.sort((a, b) => a.time - b.time);
      let consumed = false;
      for (const hit of hits) {
        const v = hit.target;
        if (v.hp <= 0) continue;
        v.hp -= b.power;
        if ('kind' in v && v.kind === 'scout' && v.hp <= 0) {
          const neighbour = this.grid
            .nearby(v)
            .filter(
              (t) =>
                t !== v &&
                t.kind === 'scout' &&
                t.hp > 0 &&
                !t.resolution &&
                Math.hypot(t.x - v.x, t.y - v.y, t.z - v.z) <= 1.5,
            )
            .sort(
              (a, c) =>
                Math.hypot(a.x - v.x, a.y - v.y, a.z - v.z) -
                Math.hypot(c.x - v.x, c.y - v.y, c.z - v.z),
            )[0];
          if (neighbour) {
            neighbour.hp -= this.level === 1 ? neighbour.hp : b.power * 0.5;
            this.bursts.push({
              x: neighbour.x,
              y: neighbour.y,
              z: neighbour.z,
              age: 0,
              size: 0.55,
            });
          }
        }
        this.bursts.push({
          x: v.x,
          y: 'y' in v ? v.y : 1,
          z: v.z,
          age: 0,
          size: 'unlocked' in v && v.hp <= 0 ? 0.8 : undefined,
        });
        if ((b.penetration ?? 0) > 0) {
          b.penetration!--;
          (b.hitIds ??= []).push(v.id);
        } else {
          consumed = true;
          break;
        }
      }
      if (consumed || blockedAt < Infinity || b.z < 2.5 - visibleRangeMeters)
        this.bolts.splice(i, 1);
    }
    for (const t of this.threats) {
      if (t.hp <= 0 && !t.resolution) {
        if (t.bossPart && this.chapter) {
          this.chapter.destroyPart(t.bossPart);
          this.bossParts = this.bossParts.filter((p) => p !== t.bossPart);
          if (t.bossPart === 'core') {
            this.bossCore = true;
            this.hp = Math.min(this.maxHp, this.hp + 25);
            this.rewardNotice = 'repair';
            this.transform = 2;
          } else if (!this.bossParts.length) {
            this.spawnThreat('heavy', -15, 0, 1.2);
            const core = this.threats.at(-1);
            if (core) {
              core.bossPart = 'core';
              core.hp = core.max = 200 + this.level * 25;
            }
          }
        }
        t.resolution = 'SHOT_DOWN';
        t.state = 'DESTROYED';
        this.kills++;
        this.bursts.push({ x: t.x, y: t.y, z: t.z, age: 0, size: t.kind === 'scout' ? 0.8 : 2 });
        if (t.kind === 'missile')
          for (const other of this.threats)
            if (
              other !== t &&
              !other.resolution &&
              Math.hypot(other.x - t.x, other.y - t.y, other.z - t.z) < 3
            )
              other.hp -= 35;
      }
      if (t.resolution) continue;
      const previous = previousThreats.get(t.id);
      const warned =
        t.readable >= 1.5 &&
        t.telegraph > 0 &&
        t.age - t.telegraph >= 0.9 &&
        t.state === 'INTERCEPT';
      const radius = (0.45 * this.physicalHeight) / 1.7 + t.radius;
      if (
        previous &&
        previous.z <= player.z &&
        warned &&
        sweptContact(previous, t, previousPlayer, player, radius)
      ) {
        const impact =
          (t.kind === 'missile' ? 35 : t.kind === 'heavy' ? 25 : 7) * cfg.damage * difficulty;
        const absorbed = Math.min(this.shield, impact);
        this.shield -= absorbed;
        this.hp -=
          Math.max(0, impact - absorbed) * (1 - Math.min(0.5, this.progression.armorLevel * 0.05));
        t.state = 'EXPLODE';
        t.resolution = 'PLAYER_IMPACT';
        this.bursts.push({
          x: t.x,
          y: t.y,
          z: t.z,
          age: 0,
          size: t.kind === 'scout' ? 1 : 2.4,
          impact: true,
        });
      } else if (t.z > player.z + 0.2 && t.state !== 'EXIT') {
        t.state = 'EXIT';
        t.vx = t.x >= 0 ? 3 : -3;
        t.vy = 0.8;
      }
    }
    for (const t of this.threats) if (t.resolution) this.resolutions[t.resolution]++;
    this.threats = this.threats.filter((t) => !t.resolution);
    for (const b of this.barriers) {
      if (b.hp <= 0) b.unlocked = true;
      if (
        b.unlocked &&
        !this.claimedPairs.has(b.pair) &&
        Math.abs(b.x - this.x) < 1.1 &&
        b.z >= 1 &&
        b.z < 3.6
      ) {
        if (this.collectReward(b)) this.bursts.push({ x: b.x, y: 1, z: b.z, age: 0, size: 1.2 });
      }
    }
    this.barriers = this.barriers.filter((b) => !this.claimedPairs.has(b.pair) && b.z < 4);
    this.bursts = this.bursts.filter((b) => (b.age += dt) < 0.65);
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
