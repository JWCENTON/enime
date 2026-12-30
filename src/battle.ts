import {
  moveLegacyEnemies,
  advanceLegacyShots,
  resolveLegacyCasualties,
  scheduleLegacyBoss,
} from './legacy-battle-combat.ts';
import { levelConfig, type Difficulty, type SegmentType } from './config/difficulty.ts';
export { levelConfig, type Difficulty, type SegmentType };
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
    const positions = this.moveFormation(dt, target);
    this.scheduleRewards(c);
    this.scheduleEnemies(dt, c, diff);
    moveLegacyEnemies(this, positions, dt, c, diff);
    const w = weaponStats[this.weapon];
    this.fireWeapons(dt, positions, w);
    advanceLegacyShots(this, dt, w);
    resolveLegacyCasualties(this, positions, c);
  }
  private moveFormation(dt: number, target: number) {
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
    return positions;
  }
  private scheduleRewards(c: ReturnType<typeof levelConfig>) {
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
  }
  private scheduleEnemies(dt: number, c: ReturnType<typeof levelConfig>, diff: number) {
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
    scheduleLegacyBoss(this, c);
  }
  private fireWeapons(
    dt: number,
    positions: { s: Soldier; x: number; z: number }[],
    w: (typeof weaponStats)[number],
  ) {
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
  }
}
