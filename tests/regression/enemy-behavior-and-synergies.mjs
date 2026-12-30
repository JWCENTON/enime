import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import assert from 'node:assert/strict';
import { capsuleHealth } from '../../src/config/reward-durability.ts';
import { archetypes, waveArchetype, droneProfile } from '../../src/config/enemy-archetypes.ts';
import { AimController } from '../../src/physics/aim-controller.ts';
import { advanceProjectile } from '../../src/physics/projectile-system.ts';
import { applyReward, initialProgression } from '../../src/progression.ts';
assert(capsuleHealth(15, 2, 'pierce') > capsuleHealth(1, 0, 'rate'));
assert.equal(Object.keys(archetypes).length, 9);
const encountered = new Set();
for (let level = 1; level <= 15; level++)
  for (let wave = 0; wave < 30; wave++)
    for (let i = 0; i < 12; i++) encountered.add(waveArchetype(level, i, wave));
assert.equal(encountered.size, 9);
assert(droneProfile('scout', 'kamikaze').impact > droneProfile('scout').impact);
const aim = new AimController();
const origin = { x: 0, y: 1, z: 0 };
const forward = { x: 0, y: 0, z: -1 };
const direction = aim.update(
  origin,
  forward,
  [
    {
      id: 1,
      position: { x: 0, y: 1, z: -20 },
      velocity: { x: 2, y: 0, z: 0 },
      radius: 0.4,
      priority: false,
      alive: true,
    },
  ],
  1,
  'AIM_ASSIST',
);
assert(direction.x > 0);
let hits = 0;
const p = { ...origin, power: 10, vx: 0, vy: 0, vz: -30 };
const target = { x: 0, y: 1, z: -2 };
assert.equal(
  advanceProjectile(
    p,
    0.1,
    [
      {
        id: 1,
        position: target,
        previous: target,
        radius: { x: 1, y: 1, z: 1 },
        alive: () => true,
        hit: () => hits++,
      },
    ],
    () => false,
  ),
  false,
);
assert.equal(hits, 1);
const progression = initialProgression();
assert(applyReward(progression, 'shield', 8));
assert(applyReward(progression, 'regeneration', 8));
assert(applyReward(progression, 'electricity', 8));
assert(applyReward(progression, 'pierce', 8));
assert.equal(progression.physicalHeight, 1.7);
console.log(
  'PASS: V0.9.5 durability, archetype introduction, predictive aim, projectile removal and progression synergy',
);

import { releasePayload } from '../../src/ai/drone-payload.ts';
import { sectorObjectives } from '../../src/campaign/sector-objectives.ts';
import { straightWorld } from '../../src/world/world-space.ts';
for (const [archetype, count] of [
  ['sniper', 1],
  ['carrier', 2],
]) {
  const parent = {
    archetype,
    kind: 'heavy',
    x: 0,
    y: 2,
    z: -10,
    hp: 100,
    age: 4,
    readable: 3,
    telegraph: 3,
    state: 'ATTACK_TELEGRAPH',
    vx: 0,
    vy: 0,
    vz: 1,
  };
  const context = {
    player: { x: 0, y: 1, z: 0 },
    forward: { x: 0, y: 0, z: -1 },
    world: straightWorld(100),
  };
  const payloads = [];
  releasePayload(parent, context, (kind, origin) => payloads.push({ kind, origin }));
  releasePayload(parent, context, (kind, origin) => payloads.push({ kind, origin }));
  assert.equal(payloads.length, count);
  assert(payloads.every((p) => p.origin.z < -7));
  assert.equal(parent.state, 'EXIT');
  const hidden = { ...parent, payloadReleased: false, state: 'ATTACK_TELEGRAPH', readable: 0 };
  releasePayload(hidden, context, () => assert.fail('Unreadable launch'));
}
assert.equal(sectorObjectives(2, 80, 100).medal, 'gold');
assert.equal(sectorObjectives(1, 80, 100).medal, 'silver');
assert.equal(sectorObjectives(0, 20, 100).medal, 'bronze');
console.log('PASS: visible sniper/carrier payload origin, one launch, optional medal criteria');

import { AttackSlots } from '../../src/ai/attack-slots.ts';
import { campaignWaveArchetype } from '../../src/config/enemy-archetypes.ts';
const scout = { kind: 'scout', hp: 10, state: 'TRACK' };
const heavy = { kind: 'heavy', hp: 300, state: 'TRACK' };
const slots = new AttackSlots(2, [scout, heavy]);
assert(slots.available(scout));
assert(!slots.available(heavy));
assert(slots.available({ kind: 'missile' }));
slots.reserve(scout);
assert(!slots.available(scout));
for (let wave = 0; wave < 32; wave++) {
  const types = Array.from({ length: 12 }, (_, i) => campaignWaveArchetype(15, i, wave));
  assert(types.filter((t) => archetypes[t].body === 'heavy').length <= 1);
}
console.log('PASS: independent scout/heavy attack budgets and bounded escort waves');

import { WeaponSystem } from '../../src/systems/weapon-system.ts';
import { applyImpact } from '../../src/systems/damage-system.ts';
const combo = initialProgression();
const muzzle = { x: 0, y: 0, z: 0 },
  heading = { x: 0, y: 0, z: -1 };
for (const reward of ['double', 'pierce', 'explosive', 'electricity', 'rate'])
  assert(applyReward(combo, reward, 10));
const paired = new WeaponSystem().fire(1, muzzle, heading, combo, 10, []);
assert.equal(paired.length, 2);
assert(paired.every((p) => p.penetration === 1 && p.explosive && p.electric && p.vx === 0));
assert(combo.fireRate > 1.5);
assert(applyReward(combo, 'triple', 10));
const spread = new WeaponSystem().fire(1, muzzle, heading, combo, 10, []);
assert.equal(spread.length, 3);
assert(spread[0].vx < 0 && spread[2].vx > 0 && spread[1].vx === 0);
const absorbed = applyImpact({ hp: 100, shield: 30 }, 2, 50);
assert.equal(absorbed.shield, 0);
assert.equal(absorbed.hp, 82);
const regen = scenarioSimulation();
scenario(regen).configureScenarioEquipment({
  shieldLevel: 30,
  unlockedAbilities: [...regen.progression.unlockedAbilities, 'regeneration'],
});
scenario(regen).configureScenario({ shield: 10 });
regen.step(0.1, 0);
assert(Math.abs(regen.shield - 10.2) < 1e-8);
console.log(
  'PASS: double/piercing, explosive/rate, electrical/piercing, triple spread, armor/shield and regeneration',
);
