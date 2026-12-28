import { Ascension } from '../src/ascension.ts';
import { geographicWorld } from '../src/world/geography.ts';
import { initialProgression, category } from '../src/progression.ts';
import { mkdirSync, appendFileSync } from 'node:fs';
const strategies = [
  'idle',
  'beginner',
  'aggressive',
  'defensive',
  'balanced',
  'advanced',
  ...(process.argv[5] === 'adaptive' ? ['adaptive'] : []),
].filter((s) => !process.argv[5] || s === process.argv[5]);
const runs = Number(process.argv[2] ?? 100);
const mode = process.argv[3] ?? 'isolated';
const output = process.argv[4] ?? `artifacts/v0.9.5/balance/${mode}-${Date.now()}.jsonl`;
mkdirSync('artifacts/v0.9.5/balance', { recursive: true });
const worlds = new Map();
const world = (level) => {
  if (!worlds.has(level)) worlds.set(level, geographicWorld(level));
  return worlds.get(level);
};
const dt = 1 / 30;
function lane(b, strategy) {
  if (strategy === 'idle') return 0;
  const choices = b.barriers.filter(
    (t) =>
      t.distanceMeters - b.routeDistanceMeters < 25 &&
      t.distanceMeters >= b.routeDistanceMeters - 1,
  );
  const preferred = strategy === 'defensive' ? 'defense' : 'weapon';
  const adaptive = strategy === 'adaptive';
  const recovery =
    adaptive && b.hp < b.maxHp * 0.8
      ? (choices.find((t) => t.reward === 'repair') ??
        choices.find((t) => t.reward === 'armor' || t.reward === 'shield'))
      : undefined;
  const defensiveChoice =
    adaptive && b.progression.armorLevel < Math.floor(b.level / 2)
      ? choices.find((t) => t.reward === 'armor')
      : undefined;
  const reward =
    recovery ??
    defensiveChoice ??
    choices.find((t) => category(t.reward) === preferred) ??
    choices[0];
  if (reward) {
    const projected = b.world.toView(b.routeDistanceMeters, reward);
    return projected.x;
  }
  if (strategy === 'beginner') return 0;
  const enemies = b.threats
    .map((t) => ({ t, p: b.world.toView(b.routeDistanceMeters, t) }))
    .filter(({ p }) => p.z < -2 && p.z > -40 && Math.abs(p.x) < 4);
  const boss = enemies.find(({ t }) => t.bossPart);
  if (boss) return boss.p.x;
  if (strategy === 'aggressive') return enemies.sort((a, c) => c.p.z - a.p.z)[0]?.p.x ?? 0;
  if (strategy === 'advanced' || strategy === 'adaptive') {
    const danger = enemies.find(({ t, p }) => t.state === 'INTERCEPT' && p.z > -7);
    if (danger) return danger.p.x > 0 ? -3 : 3;
    return enemies.sort((a, c) => c.p.z - a.p.z)[0]?.p.x ?? Math.sin(b.time * 0.9) * 2;
  }
  return Math.sin(b.time * (strategy === 'defensive' ? 1.4 : 0.9)) * 2.7;
}
function attempt(b, strategy) {
  const initialKills = b.kills;
  let firstDamage = null,
    firstUpgrade = null,
    maxInactivity = 0,
    empty = 0,
    damage = 0;
  let priorHp = b.hp,
    priorShield = b.shield;
  const upgrades = [];
  while (!b.ended && !b.completed && b.time < b.config.length + 90) {
    const before = b.claimedPairs.size;
    b.step(dt, lane(b, strategy));
    const hurt = Math.max(0, priorHp - b.hp) + Math.max(0, priorShield - b.shield);
    if (hurt > 0) {
      firstDamage ??= b.time;
      damage += hurt;
    }
    priorHp = b.hp;
    priorShield = b.shield;
    if (b.claimedPairs.size > before) {
      firstUpgrade ??= b.time;
      upgrades.push(b.rewardNotice);
    }
    empty = b.threats.length ? 0 : empty + dt;
    maxInactivity = Math.max(maxInactivity, empty);
  }
  return {
    level: b.level,
    completed: b.completed,
    elapsed: b.time,
    remainingHealth: b.hp,
    lives: b.lives,
    kills: b.kills - initialKills,
    damage,
    firstDamage,
    firstUpgrade,
    maxInactivity,
    upgrades,
    equipment: structuredClone(b.progression),
    resolutions: { ...b.resolutions },
    damageSources: b.combatStatistics,
  };
}
for (const strategy of strategies)
  for (let seed = 1; seed <= runs; seed++) {
    if (mode === 'continuous') {
      const b = new Ascension('nova', seed, 'HARD', undefined, world);
      const attempts = [];
      while (b.level <= 15 && b.lives && attempts.length < 45) {
        attempts.push(attempt(b, strategy));
        if (b.completed) b.next();
        else if (b.ended) b.retry();
        else break;
      }
      appendFileSync(
        output,
        JSON.stringify({ strategy, seed, attempts, complete: b.level > 15, lives: b.lives }) + '\n',
      );
    } else {
      for (let level = 1; level <= 15; level++) {
        const b = new Ascension(
          'nova',
          seed,
          'HARD',
          {
            version: 2,
            pilot: 'nova',
            level,
            lives: 3,
            progression: initialProgression(),
            lost: false,
            seed,
          },
          world,
        );
        appendFileSync(output, JSON.stringify({ strategy, seed, ...attempt(b, strategy) }) + '\n');
      }
    }
    console.log(strategy, seed, mode);
  }
