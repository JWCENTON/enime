import assert from 'node:assert/strict';
import { impactTime, shotVelocity } from '../src/projectiles.ts';
import { Ascension } from '../src/ascension.ts';
for (const fps of [15, 30, 60, 120]) {
  const dt = 1 / fps;
  let start = { x: 0, y: 1, z: 0 },
    target = { x: 0, y: 1.6, z: -5 },
    hit = false;
  const v = shotVelocity(start, [{ ...target, hp: 10, radius: 0.5 }]);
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
  shotVelocity({ x: 0, y: 1, z: 0 }, [{ x: 3, y: 4, z: -10, hp: 10, radius: 0.4 }]).y,
  0,
);
const b = new Ascension();
assert(b.barriers.length >= 6);
assert(b.barriers[0].z < -15);
const t = b.barriers[0];
b.threats = [];
b.x = t.x;
b.bolts = [{ x: t.x, y: 1, z: t.z + 1, power: t.hp }];
b.step(0.06, t.x);
assert(t.hp <= 0);
assert(t.unlocked);
const p = new Ascension();
p.completed = true;
p.x = -2;
p.next();
assert.equal(p.level, 2);
console.log(
  'PASS: swept projectile at 15/30/60/120 fps, lane aim, planned rewards, capsule impact, progression',
);
