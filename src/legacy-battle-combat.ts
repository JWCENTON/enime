import type { Battle, Enemy, Soldier, Shot, Target } from './battle.ts';
import type { levelConfig } from './config/difficulty.ts';
type Config = ReturnType<typeof levelConfig>;
type Position = { s: Soldier; x: number; z: number };
type Weapon = readonly [number, number, number, number, number, number];
function attackSoldier(
  battle: Battle,
  e: Enemy,
  nearest: Position,
  dt: number,
  c: Config,
  diff: number,
) {
  e.attack -= dt;
  if (e.attack <= 0) {
    let damage = (e.type === 3 ? 22 : e.type === 6 ? 30 : e.type === 4 ? 18 : 7) * c.damage * diff;
    damage = Math.max(0.2, damage - battle.upgrades.armor);
    const shield = Math.min(battle.upgrades.shield, damage);
    battle.upgrades.shield -= shield;
    nearest.s.hp -= damage - shield;
    e.attack = e.type === 5 ? 2 : c.attackInterval;
    battle.hit(nearest.x, nearest.z, 'hit');
    if (e.type === 4) e.hp = 0;
  }
}
function moveEnemy(
  battle: Battle,
  e: Enemy,
  nearest: Position,
  dt: number,
  radius: number,
  diff: number,
) {
  const speed = e.speed * diff * (e.slow > 0 ? 0.5 : 1);
  e.slow = Math.max(0, e.slow - dt);
  const steer =
    e.z > -0.8
      ? Math.max(-0.65, Math.min(0.65, nearest.x - e.x))
      : Math.sin(e.id * 1.73 + battle.time * 0.18) * 0.14;
  const nx = Math.max(-4.4, Math.min(4.4, e.x + steer * speed * dt)),
    nz = e.z + Math.sign(nearest.z - e.z) * speed * dt;
  const blocked = battle.dividers.some(
    (d) => Math.abs(nz - d.z) < d.length / 2 && Math.abs(nx - d.x) < radius,
  );
  const giant =
    battle.boss &&
    battle.boss !== e &&
    battle.boss.hp > 0 &&
    Math.hypot(nx - battle.boss.x, nz - battle.boss.z) < 1.2;
  if (!blocked && !giant) {
    e.x = nx;
    e.z = nz;
  } else e.x = Math.max(-4.4, Math.min(4.4, e.x + Math.sign(e.x || 1) * speed * dt * 0.5));
}
export function moveLegacyEnemies(
  battle: Battle,
  positions: Position[],
  dt: number,
  c: Config,
  diff: number,
) {
  for (const e of battle.enemies) {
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
    if (distance <= ranged) attackSoldier(battle, e, nearest, dt, c, diff);
    else moveEnemy(battle, e, nearest, dt, radius, diff);
  }
}
function findVictim(battle: Battle, s: Shot, old: number) {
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
  for (const e of battle.enemies) check(e, e.type === 3 || e.type === 6 ? 1.05 : 0.33);
  for (const t of battle.targets) check(t, 0.85);

  return victim;
}
function damageVictim(battle: Battle, s: Shot, victim: Enemy | Target, w: Weapon) {
  const v = victim as Enemy | Target;
  v.hp -= s.power;
  battle.hit(v.x, v.z, 'hit');
  s.hitIds.push(v.id);
  const splash = Math.max(w[5], battle.upgrades.splash);
  if (splash > 0)
    for (const e of battle.enemies)
      if (e !== v && Math.hypot(e.x - v.x, e.z - v.z) < splash) e.hp -= s.power * 0.5;
  if ('slow' in v && battle.upgrades.freeze) v.slow = 2;
  return s.penetration-- <= 0;
}
export function advanceLegacyShots(battle: Battle, dt: number, w: Weapon) {
  for (let i = battle.shots.length - 1; i >= 0; i--) {
    const s = battle.shots[i],
      old = s.z;
    s.z -= s.speed * dt;
    const victim = findVictim(battle, s, old);
    if (
      battle.dividers.some(
        (d) => Math.abs(s.x - d.x) < 0.22 && old >= d.z - d.length / 2 && s.z <= d.z + d.length / 2,
      )
    ) {
      battle.shots.splice(i, 1);
      continue;
    }
    if (victim) {
      if (damageVictim(battle, s, victim, w)) battle.shots.splice(i, 1);
    } else if (s.start - s.z > 29) battle.shots.splice(i, 1);
  }
}
export function resolveLegacyCasualties(battle: Battle, positions: Position[], c: Config) {
  battle.enemies = battle.enemies.filter((e) => {
    if (e.hp > 0) return true;
    battle.kills++;
    battle.hit(e.x, e.z, 'death', e.type === 3 ? 3 : 1);
    if (e === battle.boss) {
      battle.boss = undefined;
      battle.bossDefeated = true;
    }
    return false;
  });
  battle.targets = battle.targets.filter((t) => {
    if (t.hp <= 0) {
      battle.apply(t.kind, t.reward);
      battle.hit(t.x, t.z, t.kind === 'recruit' || t.kind === 'rescue' ? 'recruit' : 'weapon', 2);
      return false;
    }
    return t.z < 4;
  });
  for (const p of positions) if (p.s.hp <= 0) battle.hit(p.x, p.z, 'death', 1.5);
  battle.soldiers = battle.soldiers.filter((s) => s.hp > 0);
  if (!battle.squad) {
    battle.ended = true;
    battle.lives = Math.max(0, battle.lives - 1);
  }
  if (!battle.ended && battle.time >= c.length && (!c.boss || battle.bossDefeated)) {
    battle.completed = true;
    battle.victory = false;
  }
}

export function scheduleLegacyBoss(battle: Battle, c: Config) {
  if (battle.time >= 20 && !battle.bossDefeated && !battle.boss) {
    battle.spawn(-10, 3, 0);
    battle.boss = battle.enemies.at(-1);
    battle.bossTimer = 5;
  }
  if (
    c.boss &&
    battle.time >= c.length - 16 &&
    battle.bossDefeated &&
    !battle.enemies.some((e) => e.type === 6)
  ) {
    battle.spawn(-13, 6, 0);
    battle.boss = battle.enemies.at(-1);
    battle.bossDefeated = false;
  }
}
