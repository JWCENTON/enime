import assert from 'node:assert/strict';
import fs from 'node:fs';
import { initialProgression, applyReward } from '../src/progression.ts';
import { planRewardPairs } from '../src/systems/reward-planner.ts';
import { WeaponSystem } from '../src/systems/weapon-system.ts';
import { ProjectileCombatSystem } from '../src/systems/projectile-combat-system.ts';
import { straightWorld } from '../src/world/world-space.ts';
import { weaponModel } from '../src/config/weapons.ts';
import { capsuleHealth } from '../src/config/reward-durability.ts';
const world = straightWorld(100),
  foot = world.at(0),
  forward = world.forward(0),
  dt = 1 / 60;
const results = [];
function measure(p, level, pair, reward, hp, history) {
  const target = { ...world.at(8, 0, 1.08), id: 1, hp, max: hp };
  const frame = {
    player: foot,
    world,
    previous: new Map(),
    threats: [],
    barriers: [target],
    level,
    nearby: () => [],
    effect: () => {},
  };
  const weapon = new WeaponSystem(),
    combat = new ProjectileCombatSystem();
  let bolts = [],
    elapsed = 0;
  while (target.hp > 0 && elapsed < 30) {
    bolts.push(...weapon.fire(dt, foot, forward, p, level, []));
    bolts = combat.advance(bolts, dt, frame);
    elapsed += dt;
  }
  assert(target.hp <= 0, `Unreachable ${weaponModel(p, level)} ${hp}`);
  results.push({
    level,
    pair,
    offer: reward,
    history,
    weapon: weaponModel(p, level),
    rate: p.fireRate,
    damage: p.projectileDamage,
    projectiles: p.projectileCount,
    hp,
    seconds: +elapsed.toFixed(3),
  });
}
const plans = planRewardPairs(1, initialProgression());
function visit(p, pair, history) {
  if (pair >= plans.length) return;
  const plan = plans[pair];
  visit(p, pair + 1, [...history, 'skip']);
  for (let i = 0; i < plan.offers.length; i++) {
    const reward = plan.offers[i];
    measure(p, 1, pair + 1, reward, plan.health[i], history);
    const next = structuredClone(p);
    if (applyReward(next, reward, 1)) visit(next, pair + 1, [...history, reward]);
  }
}
visit(initialProgression(), 0, []);
for (const [level, weaponLevel, count] of [
  [1, 1, 1],
  [1, 2, 1],
  [1, 2, 2],
  [8, 5, 1],
  [8, 5, 3],
  [15, 7, 1],
  [25, 9, 1],
  [35, 12, 1],
  [50, 15, 1],
]) {
  for (const rate of [1.5, 6])
    for (const damage of [10, 80]) {
      const p = {
        ...initialProgression(),
        weaponLevel,
        projectileCount: count,
        fireRate: rate,
        projectileDamage: damage,
      };
      for (let pair = 0; pair < 4; pair++)
        measure(p, level, pair + 1, 'armor', capsuleHealth(level, pair, 'armor'), []);
    }
}
fs.writeFileSync('artifacts/v0.9.6/capsule-configurations.json', JSON.stringify(results, null, 2));
console.log(
  `PASS ${results.length} configurations; ${new Set(results.map((r) => r.weapon)).size} weapon models; ${Math.min(...results.map((r) => r.seconds))}–${Math.max(...results.map((r) => r.seconds))} seconds`,
);
