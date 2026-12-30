import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import assert from 'node:assert/strict';
import { impactTime } from '../../src/projectiles.ts';
import { AimController } from '../../src/physics/aim-controller.ts';
import { scale } from '../../src/physics/vector.ts';
for (const fps of [15, 30, 60, 120]) {
  const dt = 1 / fps;
  let start = { x: 0, y: 1, z: 0 },
    target = { x: 0, y: 1.6, z: -5 },
    hit = false;
  const v = scale(
    new AimController().update(
      start,
      { x: 0, y: 0, z: -1 },
      [{ id: 1, position: target, radius: 0.5, priority: false, alive: true }],
      1,
      'AIM_ASSIST',
    ),
    30,
  );
  for (let f = 0; f < fps; f++) {
    const end = { x: start.x + v.x * dt, y: start.y + v.y * dt, z: start.z + v.z * dt },
      next = { ...target, z: target.z + dt };
    if (impactTime(start, end, target, next, { x: 0.55, y: 0.6, z: 0.55 }) !== undefined) {
      hit = true;
      break;
    }
    start = end;
    target = next;
  }
  assert(hit, 'CCD at ' + fps);
}
assert.equal(
  new AimController().update(
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: -1 },
    [{ id: 1, position: { x: 3, y: 4, z: -10 }, radius: 0.4, priority: false, alive: true }],
    1,
  ).y,
  0,
);
const b = scenarioSimulation();
assert(b.barriers.length >= 6);
assert(b.barriers[0].z < -15);
const t = b.barriers[0];
scenario(b).configureScenario({ threats: [] });
scenario(b).configureScenario({ x: t.x });
scenario(b).configureScenario({ bolts: [{ x: t.x, y: 1, z: t.z + 1, power: t.hp }] });
b.step(0.06, t.x);
assert(t.hp <= 0);
assert(t.unlocked);
const p = scenarioSimulation();
scenario(p).configureScenario({ completed: true });
scenario(p).configureScenario({ x: -2 });
p.next();
assert.equal(p.level, 2);
console.log(
  'PASS: swept projectile at 15/30/60/120 fps, lane aim, planned rewards, capsule impact, progression',
);
