import assert from 'node:assert/strict';
import { WeaponSystem } from '../../src/systems/weapon-system.ts';
import { ProjectileCombatSystem } from '../../src/systems/projectile-combat-system.ts';
import { initialProgression, RewardRegistry } from '../../src/progression.ts';
import { RewardSystem } from '../../src/systems/reward-system.ts';
import { createThreat } from '../../src/ai/threat-factory.ts';
import { updateFlight } from '../../src/ai/drone-ai.ts';
import { straightWorld } from '../../src/world/world-space.ts';
import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
const world = straightWorld(100);
const foot = { x: 0, y: 0, z: 0 },
  forward = { x: 0, y: 0, z: -1 };
const definition = {
  body: 'scout',
  speed: 1.8,
  health: 4,
  impact: 2,
  prediction: 1.3,
  warning: 1.5,
};
let nextId = 0;
const context = {
  world,
  routeDistance: 0,
  player: { ...foot, y: 1 },
  forward,
  level: 1,
  healthScale: 1,
  population: 0,
  id: () => ++nextId,
};
const normal = createThreat('scout', -30, 0, 3, context);
const custom = createThreat('scout', -30, 0, 3, context, undefined, definition);
assert.equal(custom.hp, 40);
const flight = {
  player: context.player,
  velocity: foot,
  forward,
  readable: true,
  speedScale: 1,
  trackAfter: 0.68,
  mayTrack: false,
};
for (let i = 0; i < 60; i++) {
  updateFlight(normal, 1 / 60, flight);
  updateFlight(custom, 1 / 60, flight);
}
assert(custom.z > normal.z);
const battle = scenarioSimulation('nova', 42, 'HARD', undefined, () => world);
scenario(battle).configureScenario({ threats: [custom], barriers: [] });
const prior = custom.z;
battle.step(1 / 30, 0);
assert(custom.z > prior);
assert.equal(battle.threats[0].definition, definition);
const weapon = new WeaponSystem([
  {
    model: 'fixture-dual',
    muzzleLength: 0.6,
    available: () => true,
    projectileSpeed: 40,
    damageMultiplier: 2,
    firePattern: () => ({
      count: 2,
      offset: (i) => (i ? 1 : -1),
      spread: (i) => (i ? 0.02 : -0.02),
    }),
  },
]);
const bolts = weapon.fire(1, foot, forward, initialProgression(), 1, []);
assert.equal(bolts.length, 2);
assert(bolts.every((b) => b.power === 20 && Math.abs(Math.hypot(b.vx, b.vy, b.vz) - 40) < 1e-8));
assert(bolts[0].vx < 0 && bolts[1].vx > 0);
assert(Math.abs(bolts[0].z + 0.9) < 1e-8);
const targets = bolts.map((b, i) => ({
  id: i + 100,
  x: b.x + b.vx * 0.25,
  y: 4,
  z: b.z + b.vz * 0.25,
  hp: 100,
  max: 100,
  kind: 'scout',
  radius: 0.42,
}));
const remaining = new ProjectileCombatSystem().advance(bolts, 0.3, {
  player: foot,
  world,
  previous: new Map(),
  threats: targets,
  barriers: [],
  level: 1,
  nearby: () => [],
  effect: () => {},
});
assert.equal(remaining.length, 0);
assert(targets.every((t) => t.hp === 80));
const reward = new RewardRegistry({
  fixture: {
    category: 'weapon',
    reserve: false,
    available: (p) => p.technologyLevel === 0,
    apply: (p) => {
      p.technologyLevel++;
      p.projectileDamage += 5;
    },
  },
});
const equipment = initialProgression();
const capsule = {
  id: 1,
  pair: 1,
  reward: 'fixture',
  hp: 0,
  max: 10,
  unlocked: true,
  lane: 0,
  x: 0,
  y: 1,
  z: 0,
  distanceMeters: 0,
};
const rewards = new RewardSystem();
assert(rewards.collectWith(capsule, equipment, 1, { hp: 100, shield: 0 }, reward));
assert.equal(equipment.projectileDamage, 15);
assert(!rewards.collectWith(capsule, equipment, 1, { hp: 100, shield: 0 }, reward));
assert.equal(new WeaponSystem().fire(1, foot, forward, equipment, 1, [])[0].power, 15);
assert.throws(() => {
  battle.hp = 0;
}, TypeError);
assert.throws(() => {
  battle.completed = true;
}, TypeError);
console.log(
  'PASS: custom enemy flight and simulation, custom weapon pattern and actual impacts, reward acquisition and damage, runtime scalar ownership',
);
