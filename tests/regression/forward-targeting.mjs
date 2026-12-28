import assert from 'node:assert/strict';
import { WeaponSystem } from '../../src/systems/weapon-system.ts';
import { ProjectileCombatSystem } from '../../src/systems/projectile-combat-system.ts';
import { advanceProjectile } from '../../src/physics/projectile-system.ts';
import { initialProgression } from '../../src/progression.ts';
import { straightWorld } from '../../src/world/world-space.ts';
const progression = initialProgression();
const foot = { x: 0, y: 0, z: 0 },
  forward = { x: 0, y: 0, z: -1 };
const target = (id, x, y = 1, z = -10) => ({
  id,
  position: { x, y, z },
  velocity: { x: 3, y: 0, z: 0 },
  radius: 0.42,
  alive: true,
  priority: false,
});
const weapon = new WeaponSystem();
const [bolt] = weapon.fire(1, foot, forward, progression, 1, [target(1, 2)]);
assert.equal(weapon.aim.selectedTarget, undefined);
assert.equal(bolt.vx, 0);
assert.equal(bolt.vy, 0);
const velocity = [bolt.vx, bolt.vy, bolt.vz];
weapon.fire(1, { ...foot, x: 2 }, { x: 1, y: 0, z: 0 }, progression, 1, [target(1, -2)]);
assert.deepEqual([bolt.vx, bolt.vy, bolt.vz], velocity);
const world = straightWorld(100);
function drone(id, x, y) {
  return { id, x, y, z: -10, hp: 100, max: 100, kind: 'scout', radius: 0.42 };
}
function shoot(threats, barriers = [], obstacle) {
  const [bullet] = new WeaponSystem().fire(
    1,
    foot,
    forward,
    progression,
    1,
    threats.map((t) => target(t.id, t.x, t.y, t.z)),
  );
  return new ProjectileCombatSystem().advance([bullet], 0.5, {
    player: foot,
    world,
    previous: new Map(),
    threats,
    barriers,
    level: 1,
    nearby: () => [],
    effect: () => {},
    obstacle,
  });
}
const outside = drone(1, 2, 1),
  inside = drone(2, 0, 1),
  elevated = drone(3, 0, 1.25);
assert.equal(shoot([outside]).length, 1);
assert.equal(outside.hp, 100);
assert.equal(shoot([inside]).length, 0);
assert.equal(inside.hp, 90);
assert.equal(shoot([elevated]).length, 0);
assert.equal(elevated.hp, 90);
const tooHigh = drone(5, 0, 3.5);
assert.equal(shoot([tooHigh]).length, 1);
assert.equal(tooHigh.hp, 100);
const blocked = drone(4, 0, 1.25);
shoot([blocked], [], (_x, _y, z) => z < -4 && z > -5);
assert.equal(blocked.hp, 100);
const barriers = [-2.4, 2.4].map((x, i) => ({ id: i + 10, x, y: 1, z: -10, hp: 20, max: 20 }));
shoot([], barriers);
assert(barriers.every((b) => b.hp === 20));
const aligned = { ...barriers[0], x: 0 };
shoot([], [aligned]);
assert.equal(aligned.hp, 10);
assert.equal(bolt.homingTarget, undefined);
progression.unlockedAbilities.push('homing');
const [homing] = new WeaponSystem().fire(1, foot, forward, progression, 1, [target(1, 0)]);
assert.equal(homing.homingTarget, 1);
const oldX = homing.vx;
advanceProjectile(
  homing,
  0.1,
  [
    {
      id: 1,
      position: { x: 4, y: 1, z: -10 },
      previous: { x: 4, y: 1, z: -10 },
      radius: { x: 0.4, y: 0.4, z: 0.4 },
      alive: () => true,
      hit: () => {},
    },
  ],
  () => false,
);
assert.notEqual(homing.vx, oldX);
console.log(
  'PASS: forward-only aim, lateral miss, direct and elevated hit, obstacles, capsule alignment, immutable launch velocity, explicit homing',
);
