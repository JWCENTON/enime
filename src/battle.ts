export type Difficulty = 'NORMAL' | 'HARD' | 'NIGHTMARE';
export type SegmentType =
  | 'RECRUITMENT'
  | 'COMBAT'
  | 'WEAPON_UPGRADE'
  | 'RESCUE'
  | 'BRANCHING_PATH'
  | 'NARROW_BRIDGE'
  | 'BONUS'
  | 'BOSS_ARENA';
export type Reward =
  | 'recruit'
  | 'rescue'
  | 'weapon'
  | 'rate'
  | 'damage'
  | 'double'
  | 'triple'
  | 'pierce'
  | 'explosive'
  | 'freeze'
  | 'shield'
  | 'multiply';
export interface Enemy {
  id: number;
  x: number;
  z: number;
  hp: number;
  max: number;
  speed: number;
  type: number;
  attack: number;
  born: number;
  slow: number;
}
export interface Target {
  id: number;
  x: number;
  z: number;
  hp: number;
  max: number;
  reward: number;
  kind: Reward;
}
export interface Shot {
  x: number;
  z: number;
  start: number;
  power: number;
  penetration: number;
  speed: number;
  hitIds: number[];
}
export interface Effect {
  x: number;
  z: number;
  kind: 'hit' | 'burst' | 'recruit' | 'weapon' | 'death';
  size: number;
}
export interface Soldier {
  id: number;
  hp: number;
  max: number;
}
export interface Upgrades {
  damage: number;
  rate: number;
  count: number;
  speed: number;
  penetration: number;
  critical: number;
  criticalDamage: number;
  splash: number;
  armor: number;
  health: number;
  shield: number;
  freeze: boolean;
}
export interface Checkpoint {
  version: 1;
  level: number;
  completed: number;
  soldiers: Soldier[];
  weapon: number;
  upgrades: Upgrades;
  difficulty: Difficulty;
  kills: number;
  lives?: number;
  lost?: boolean;
  seed?: number;
}
export const weapons = [
  'Karabin',
  'PM',
  'Karabin szturmowy',
  'Strzelba',
  'Dwa karabiny',
  'Minigun',
  'Miotacz',
  'Granatnik',
  'Laser',
  'Plazma',
  'Tesla',
  'Rakiety',
];
export const weaponStats = [
  [10, 1.5, 1, 29, 0, 0],
  [10, 2.1, 1, 30, 0, 0],
  [13, 2.4, 1, 34, 0, 0],
  [9, 1.7, 3, 26, 0, 0],
  [12, 2.5, 2, 32, 0, 0],
  [10, 4, 1, 38, 1, 0],
  [10, 5, 2, 18, 0, 0.4],
  [50, 1.3, 1, 23, 0, 1.1],
  [30, 4, 1, 52, 2, 0],
  [40, 2.5, 1, 35, 1, 0.6],
  [30, 3, 1, 42, 3, 0.5],
  [90, 1.1, 1, 26, 0, 1.6],
] as const;
export function levelConfig(level: number) {
  const n = Math.max(1, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(level) || 1)),
    p = Math.log1p(n - 1);
  const health = Math.min(1e12, 1 + 0.4 * (n - 1) + 0.055 * (n - 1) ** 2);
  return {
    id: n,
    environment: ['The Last Bridge', 'Storm Coast', 'Industrial Crossing', 'Night Passage'][
      Math.floor((n - 1) / 10) % 4
    ],
    length: Math.min(90, 60 + (n - 1) * 4),
    health,
    speed: Math.min(5, 1 + 0.15 * (n - 1) ** 0.78),
    damage: Math.min(1e8, 1 + 0.22 * (n - 1) ** 1.25),
    mutant: Math.min(1e14, 300 * health),
    throughput: Math.min(24, 1 + 0.75 * (n - 1) ** 0.85),
    attackInterval: Math.max(0.35, 1.2 / (1 + p * 0.22)),
    boss: n % 5 === 0,
    segments: [
      'RECRUITMENT',
      'RESCUE',
      'WEAPON_UPGRADE',
      'BRANCHING_PATH',
      'COMBAT',
      'NARROW_BRIDGE',
      'BONUS',
      'BOSS_ARENA',
    ] as SegmentType[],
  };
}
export const levels = Array.from({ length: 10 }, (_, i) => levelConfig(i + 1));
export const formation = (count: number, i: number) => {
  const columns = Math.min(5, Math.ceil(Math.sqrt(count * 1.6))),
    row = Math.floor(i / columns),
    width = Math.min(columns, count - row * columns);
  return { x: ((i % columns) - (width - 1) / 2) * 0.48, z: 2.5 - row * 0.55 };
};
const initialUpgrades = (): Upgrades => ({
  damage: 1,
  rate: 1,
  count: 0,
  speed: 1,
  penetration: 0,
  critical: 0,
  criticalDamage: 2,
  splash: 0,
  armor: 0,
  health: 100,
  shield: 0,
  freeze: false,
});
export const rewardName = (kind: Reward, n: number) =>
  ({
    recruit: '+' + n + ' ŻOŁ.',
    rescue: 'RATUNEK +' + n,
    weapon: weapons[n] ?? 'BROŃ',
    rate: '+' + n + '% SZYBK.',
    damage: '+' + n + '% DMG',
    double: '2 STRZAŁY',
    triple: '3 STRZAŁY',
    pierce: 'PRZEBICIE',
    explosive: 'WYBUCH',
    freeze: 'MRÓZ',
    shield: 'OSŁONA',
    multiply: 'x' + n + ' ARMIA',
  })[kind];
export class Battle {
  lives = 3;
  entry!: Checkpoint;
  time = 0;
  totalTime = 0;
  x = 0;
  kills = 0;
  weapon = 0;
  ended = false;
  completed = false;
  victory = false;
  level = 1;
  soldiers: Soldier[] = [];
  upgrades = initialUpgrades();
  enemies: Enemy[] = [];
  targets: Target[] = [];
  shots: Shot[] = [];
  effects: Effect[] = [];
  boss: Enemy | undefined;
  bossPhase = 0;
  bossTimer = 0;
  bossDefeated = false;
  dividers: { x: number; z: number; length: number }[] = [];
  private id = 0;
  private fireTimer = 0;
  private spawnTimer = 0;
  private event = 0;
  private randomState: number;
  difficulty: Difficulty;
  constructor(difficulty: Difficulty = 'HARD', seed = 12345, checkpoint?: Checkpoint) {
    this.difficulty = difficulty;
    this.randomState = checkpoint?.seed ?? seed;
    if (checkpoint) {
      this.lives = checkpoint.lives ?? 3;
      this.level = checkpoint.level;
      this.weapon = checkpoint.weapon;
      this.upgrades = { ...checkpoint.upgrades };
      this.soldiers = checkpoint.soldiers.map((s) => ({ ...s }));
      this.kills = checkpoint.kills;
      this.id = Math.max(0, ...this.soldiers.map((s) => s.id));
    } else this.recruit(1);
    this.startLevel();
    this.entry = this.checkpoint();
    if (checkpoint?.lost) {
      this.ended = true;
      this.soldiers = [];
    }
  }
  get squad() {
    return this.soldiers.length;
  }
  get defense() {
    return this.squad
      ? (100 * this.soldiers.reduce((a, s) => a + s.hp, 0)) /
          this.soldiers.reduce((a, s) => a + s.max, 0)
      : 0;
  }
  get config() {
    return levelConfig(this.level);
  }
  get dps() {
    const w = weaponStats[this.weapon];
    return (
      this.squad *
      w[0] *
      this.upgrades.damage *
      w[1] *
      this.upgrades.rate *
      (w[2] + this.upgrades.count)
    );
  }
  random() {
    this.randomState = (Math.imul(this.randomState, 1664525) + 1013904223) >>> 0;
    return this.randomState / 4294967296;
  }
  recruit(n: number) {
    for (let i = 0; i < n && this.squad < 36; i++)
      this.soldiers.push({ id: ++this.id, hp: this.upgrades.health, max: this.upgrades.health });
  }
  startLevel() {
    this.time = 0;
    this.completed = false;
    this.bossDefeated = false;
    this.boss = undefined;
    this.enemies = [];
    this.targets = [];
    this.shots = [];
    this.dividers = [];
    this.event = 0;
    this.fireTimer = 0;
    this.spawnTimer = 0;
    const initial = Math.min(420, 180 + Math.max(0, this.level - 1) * 45);
    for (let i = 0; i < initial; i++)
      this.spawn(
        -20 - Math.floor(i / 12) * 1.07 - this.random() * 0.32,
        0,
        ((i % 12) - 5.5) * 0.62 + (this.random() - 0.5) * 0.32,
      );
    this.addTarget(0, -5, 'recruit', 1, 20);
    this.addTarget(2.7, -15, 'rescue', 1, 40);
    this.addTarget(-2.7, -18, 'rate', 10, 40);
    this.addTarget(-2.7, -52, 'weapon', Math.min(11, this.weapon + 1), 100 + this.level * 10);
    this.addTarget(2.7, -35, 'recruit', this.level === 1 ? 1 : 2, 60);
    this.dividers.push({ x: 0, z: -42, length: 5 });
  }
  addTarget(x: number, z: number, kind: Reward, reward: number, hp: number) {
    this.targets.push({ id: ++this.id, x, z, kind, reward, hp, max: hp });
  }
  spawn(z: number, type = 0, x = (this.random() - 0.5) * 5.5) {
    const c = this.config,
      max =
        type === 3
          ? c.mutant
          : type === 6
            ? c.mutant * 3
            : type === 2
              ? 30 * c.health * 3
              : 30 * c.health;
    if (this.enemies.length >= 500) return;
    this.enemies.push({
      id: ++this.id,
      x,
      z,
      hp: max,
      max,
      speed:
        (type === 3 ? 0.48 : type === 1 ? 1.8 : type === 6 ? 0.75 : 0.48) *
        c.speed *
        (0.9 + this.random() * 0.2),
      type,
      attack: 0,
      born: this.time,
      slow: 0,
    });
  }
  apply(kind: Reward, n: number) {
    const u = this.upgrades;
    switch (kind) {
      case 'recruit':
      case 'rescue':
        this.recruit(n);
        break;
      case 'multiply':
        this.recruit(Math.min(8, this.squad * (n - 1)));
        break;
      case 'weapon':
        this.weapon = Math.max(this.weapon, Math.min(11, n));
        break;
      case 'rate':
        u.rate = Math.min(3, u.rate + n / 100);
        break;
      case 'damage':
        u.damage = Math.min(5, u.damage + n / 100);
        break;
      case 'double':
        u.count = Math.max(u.count, 1);
        break;
      case 'triple':
        u.count = Math.max(u.count, 2);
        break;
      case 'pierce':
        u.penetration = Math.min(3, u.penetration + 1);
        break;
      case 'explosive':
        u.splash = Math.max(u.splash, 0.8);
        break;
      case 'freeze':
        u.freeze = true;
        break;
      case 'shield':
        u.shield = Math.min(50, u.shield + 20);
        break;
    }
  }
  chooseReward(index: number) {
    if (!this.completed || this.victory) return;
    const rewards: [Reward, number][] = [
      ['recruit', 1],
      ['damage', 15],
      ['rate', 10],
    ];
    const r = rewards[index];
    if (!r) return;
    this.apply(...r);
    this.level++;
    for (const s of this.soldiers) s.hp = s.max;
    this.startLevel();
    this.entry = this.checkpoint();
  }
  checkpoint(): Checkpoint {
    return {
      version: 1,
      level: this.level,
      completed: this.level - 1,
      soldiers: this.soldiers.map((s) => ({ ...s })),
      weapon: this.weapon,
      upgrades: { ...this.upgrades },
      difficulty: this.difficulty,
      kills: this.kills,
      lives: this.lives,
      seed: this.randomState,
    };
  }
  save(): Checkpoint {
    return { ...this.entry, lives: this.lives, lost: this.ended };
  }
  retry() {
    if (!this.ended || this.lives <= 0) return false;
    const entry = this.entry;
    this.soldiers = entry.soldiers.map((s) => ({ ...s }));
    this.weapon = entry.weapon;
    this.upgrades = { ...entry.upgrades };
    this.kills = entry.kills;
    this.randomState = entry.seed ?? 12345;
    this.ended = false;
    this.startLevel();
    return true;
  }
  hit(x: number, z: number, kind: Effect['kind'], size = 1) {
    this.effects.push({ x, z, kind, size });
  }
  step(dt: number, target: number) {
    if (this.ended || this.completed) return;
    this.effects.length = 0;
    this.time += dt;
    this.totalTime += dt;
    const c = this.config,
      diff = this.difficulty === 'NORMAL' ? 0.75 : this.difficulty === 'NIGHTMARE' ? 1.3 : 1;
    const next = Math.max(-3.7, Math.min(3.7, target)),
      oldX = this.x;
    this.x += Math.max(-dt * 8, Math.min(dt * 8, next - this.x));
    for (const d of this.dividers) {
      d.z += dt * 2.2;
      if (Math.abs(d.z - 2.5) < d.length / 2 + 1 && oldX * d.x <= 0 && oldX * this.x < 0)
        this.x = oldX < 0 ? -0.75 : 0.75;
    }
    const positions = this.soldiers.map((s, i) => {
      const f = formation(this.squad, i);
      return { s, x: this.x + f.x, z: f.z };
    });
    for (const t of this.targets) t.z += dt * 2.2;
    if (this.time > 20 + this.event * 9 && this.time < c.length - 5) {
      const kinds: Reward[] =
        this.level === 1
          ? ['recruit', 'rate', 'recruit', 'damage']
          : this.level === 2
            ? ['recruit', 'rate', 'weapon', 'rescue']
            : [
                'recruit',
                'rate',
                'weapon',
                'multiply',
                'rescue',
                'double',
                'shield',
                'pierce',
                'explosive',
                'freeze',
                'triple',
              ];
      const kind = kinds[this.event % kinds.length],
        n =
          kind === 'weapon'
            ? Math.min(11, this.weapon + 1)
            : kind === 'rate'
              ? 10
              : kind === 'damage'
                ? 15
                : kind === 'multiply'
                  ? 2
                  : this.level === 1
                    ? 1
                    : 2;
      this.addTarget(
        this.event % 2 ? 2.7 : -2.7,
        -14,
        kind,
        n,
        50 + this.level * 10 + this.event * 10,
      );
      this.event++;
    }
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.time < c.length - 13) {
      const type =
        this.level >= 9 && this.random() < 0.08
          ? 5
          : this.level >= 7 && this.random() < 0.1
            ? 4
            : this.level >= 5 && this.random() < 0.15
              ? 2
              : this.level >= 3 && this.random() < 0.2
                ? 1
                : 0;
      this.spawn(-30, type);
      this.spawnTimer = 1.1 / (diff * c.throughput);
    }
    if (this.time >= 20 && !this.bossDefeated && !this.boss) {
      this.spawn(-10, 3, 0);
      this.boss = this.enemies.at(-1);
      this.bossTimer = 5;
    }
    if (
      c.boss &&
      this.time >= c.length - 16 &&
      this.bossDefeated &&
      !this.enemies.some((e) => e.type === 6)
    ) {
      this.spawn(-13, 6, 0);
      this.boss = this.enemies.at(-1);
      this.bossDefeated = false;
    }
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      let nearest = positions[0],
        distance = Infinity;
      for (const p of positions) {
        const dist = Math.hypot(p.x - e.x, p.z - e.z);
        if (dist < distance) {
          distance = dist;
          nearest = p;
        }
      }
      if (!nearest) break;
      const radius = e.type === 3 || e.type === 6 ? 1.25 : 0.48;
      const ranged = e.type === 5 ? 4 : radius + 0.3;
      if (distance <= ranged) {
        e.attack -= dt;
        if (e.attack <= 0) {
          let damage =
            (e.type === 3 ? 22 : e.type === 6 ? 30 : e.type === 4 ? 18 : 7) * c.damage * diff;
          damage = Math.max(0.2, damage - this.upgrades.armor);
          const shield = Math.min(this.upgrades.shield, damage);
          this.upgrades.shield -= shield;
          nearest.s.hp -= damage - shield;
          e.attack = e.type === 5 ? 2 : c.attackInterval;
          this.hit(nearest.x, nearest.z, 'hit');
          if (e.type === 4) e.hp = 0;
        }
      } else {
        const speed = e.speed * diff * (e.slow > 0 ? 0.5 : 1);
        e.slow = Math.max(0, e.slow - dt);
        const steer =
          e.z > -0.8
            ? Math.max(-0.65, Math.min(0.65, nearest.x - e.x))
            : Math.sin(e.id * 1.73 + this.time * 0.18) * 0.14;
        const nx = Math.max(-4.4, Math.min(4.4, e.x + steer * speed * dt)),
          nz = e.z + Math.sign(nearest.z - e.z) * speed * dt;
        const blocked = this.dividers.some(
          (d) => Math.abs(nz - d.z) < d.length / 2 && Math.abs(nx - d.x) < radius,
        );
        const giant =
          this.boss &&
          this.boss !== e &&
          this.boss.hp > 0 &&
          Math.hypot(nx - this.boss.x, nz - this.boss.z) < 1.2;
        if (!blocked && !giant) {
          e.x = nx;
          e.z = nz;
        } else e.x = Math.max(-4.4, Math.min(4.4, e.x + Math.sign(e.x || 1) * speed * dt * 0.5));
      }
    }
    const w = weaponStats[this.weapon];
    this.fireTimer -= dt;
    if (this.fireTimer <= 0) {
      this.fireTimer = 1 / (w[1] * this.upgrades.rate);
      const count = w[2] + this.upgrades.count;
      for (const p of positions)
        if (p.s.hp > 0)
          for (let j = 0; j < count; j++) {
            const z = p.z - 0.6;
            this.shots.push({
              x: p.x + (j - (count - 1) / 2) * 0.16,
              z,
              start: z,
              power:
                w[0] *
                this.upgrades.damage *
                (this.random() < this.upgrades.critical ? this.upgrades.criticalDamage : 1),
              penetration: w[4] + this.upgrades.penetration,
              speed: w[3] * this.upgrades.speed,
              hitIds: [],
            });
          }
    }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i],
        old = s.z;
      s.z -= s.speed * dt;
      let victim: Enemy | Target | undefined;
      const check = (e: Enemy | Target, r: number) => {
        if (
          e.hp > 0 &&
          !s.hitIds.includes(e.id) &&
          Math.abs(e.x - s.x) < r &&
          e.z >= s.z - 0.35 &&
          e.z <= old + 0.35 &&
          (!victim || e.z > victim.z)
        )
          victim = e;
      };
      for (const e of this.enemies) check(e, e.type === 3 || e.type === 6 ? 1.05 : 0.33);
      for (const t of this.targets) check(t, 0.85);
      if (
        this.dividers.some(
          (d) =>
            Math.abs(s.x - d.x) < 0.22 && old >= d.z - d.length / 2 && s.z <= d.z + d.length / 2,
        )
      ) {
        this.shots.splice(i, 1);
        continue;
      }
      if (victim) {
        const v = victim as Enemy | Target;
        v.hp -= s.power;
        this.hit(v.x, v.z, 'hit');
        s.hitIds.push(v.id);
        const splash = Math.max(w[5], this.upgrades.splash);
        if (splash > 0)
          for (const e of this.enemies)
            if (e !== v && Math.hypot(e.x - v.x, e.z - v.z) < splash) e.hp -= s.power * 0.5;
        if ('slow' in v && this.upgrades.freeze) v.slow = 2;
        if (s.penetration-- <= 0) this.shots.splice(i, 1);
      } else if (s.start - s.z > 29) this.shots.splice(i, 1);
    }
    this.enemies = this.enemies.filter((e) => {
      if (e.hp > 0) return true;
      this.kills++;
      this.hit(e.x, e.z, 'death', e.type === 3 ? 3 : 1);
      if (e === this.boss) {
        this.boss = undefined;
        this.bossDefeated = true;
      }
      return false;
    });
    this.targets = this.targets.filter((t) => {
      if (t.hp <= 0) {
        this.apply(t.kind, t.reward);
        this.hit(t.x, t.z, t.kind === 'recruit' || t.kind === 'rescue' ? 'recruit' : 'weapon', 2);
        return false;
      }
      return t.z < 4;
    });
    for (const p of positions) if (p.s.hp <= 0) this.hit(p.x, p.z, 'death', 1.5);
    this.soldiers = this.soldiers.filter((s) => s.hp > 0);
    if (!this.squad) {
      this.ended = true;
      this.lives = Math.max(0, this.lives - 1);
    }
    if (!this.ended && this.time >= c.length && (!c.boss || this.bossDefeated)) {
      this.completed = true;
      this.victory = false;
    }
  }
}
