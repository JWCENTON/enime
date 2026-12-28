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
