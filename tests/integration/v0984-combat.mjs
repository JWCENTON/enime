import assert from 'node:assert/strict';
import { createThreat } from '../../src/ai/threat-factory.ts';
import { iskraCombatActive } from '../../src/config/iskra.ts';
import { straightWorld } from '../../src/world/world-space.ts';
import { ProjectileCombatSystem } from '../../src/systems/projectile-combat-system.ts';
const world = straightWorld(100);
const t = createThreat('scout', -20, 0, 4.5, {
  world,
  routeDistance: 0,
  player: { x: 0, y: 1, z: 0 },
  forward: { x: 0, y: 0, z: -1 },
  level: 1,
  healthScale: 1,
  population: 0,
  oneHitScouts: true,
  id: () => 1,
});
assert(t);
assert(t.arrivalRemaining > 0);
const system = new ProjectileCombatSystem();
const shot = () => ({
  x: t.x,
  y: 1,
  z: t.z + 2,
  power: 10,
  vx: 0,
  vy: 0,
  vz: -30,
  remainingRange: 65,
});
const frame = {
  player: { x: 0, y: 1, z: 0 },
  world,
  previous: new Map(),
  threats: [t],
  barriers: [],
  level: 1,
  wawel: true,
  nearby: () => [],
  effect: () => {},
};
assert.equal(system.advance([shot()], 0.1, frame).length, 1);
assert.equal(t.hp, 10);
t.arrivalRemaining = 0;
assert(iskraCombatActive(t, world.surfaceHeight(t.x, t.z)));
assert.equal(system.advance([shot()], 0.1, frame).length, 0);
assert.equal(t.hp, 0);
const reserved = { ...t, id: 2, hp: 10, environmentFlight: { x: 0, y: 0, z: -1 } };
frame.threats = [reserved];
assert.equal(system.advance([shot()], 0.1, frame).length, 1);
assert.equal(reserved.hp, 10);
console.log(
  'PASS: arrival warning is non-colliding, first active shot and reserved Dragon formation immunity',
);
