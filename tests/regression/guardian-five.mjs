import assert from 'node:assert/strict';
import { ProjectileCombatSystem } from '../../src/systems/projectile-combat-system.ts';
import { guardianLights, lightPosition } from '../../src/config/guardian-lights.ts';
function fire(x, z, yaw, fps, blocked = false, existing, velocity = { vx: 0, vz: -30 }) {
  const t = existing ?? {
    id: 1,
    kind: 'heavy',
    bossPart: 'guardian',
    x: 0,
    y: 2,
    z: 0,
    age: 10,
    hp: 240,
    headingYaw: yaw,
  };
  const events = [];
  const frame = {
    player: { x, y: 1, z },
    previous: new Map(),
    level: 1,
    wawel: true,
    threats: [t],
    barriers: [],
    nearby: () => [],
    world: {
      surfaceHeight: () => 0,
      ballisticClear: () => true,
      solidKind: () => undefined,
      footprintImpact: () => ({ time: blocked ? 0.1 : Infinity }),
    },
    effect: (p, size, kind) => events.push(kind),
  };
  const system = new ProjectileCombatSystem();
  let shots = [{ x, z, y: 1, power: 10, penetration: 2, vy: 0, ...velocity }];
  for (let i = 0; i < fps && shots.length; i++) shots = system.advance(shots, 1 / fps, frame);
  return { t, events, shots };
}
assert.equal(guardianLights.length, 5);
for (const fps of [15, 30, 60, 120]) {
  for (const light of guardianLights) {
    const yaw = light.id.startsWith('rear') ? (light.x > 0 ? 0.31 : -0.31) : 0;
    const p = lightPosition({ x: 0, y: 2, z: 0 }, yaw, light);
    const { t, events, shots } = fire(p.x, 6, yaw, fps);
    assert.equal(t.hp, 230, light.id);
    assert.equal(t.guardianFlashUntil, t.age + 0.18);
    if (fps === 60) console.log(light.id, 'HP 240 ->', t.hp, 'flash', t.guardianFlashUntil - t.age);
    assert.deepEqual(events, ['guardian-eye']);
    assert.equal(shots.length, 0);
    assert.equal(fire(p.x, 6, yaw, fps, true).t.hp, 240);
  }
  for (const x of [0.55, -0.55, 1.52, -1.52]) {
    const armor = fire(x, 6, 0, fps);
    assert.equal(armor.t.hp, 240);
    assert.equal(armor.t.guardianFlashUntil, undefined);
    assert.deepEqual(armor.events, ['guardian-armor']);
    if (fps === 60) console.log('Armor lane', x, 'HP 240 ->', armor.t.hp);
  }
}
const repeat = fire(0, 6, 0, 60).t;
repeat.age += 0.1;
assert.equal(fire(0, 6, 0, 60, false, repeat).t.hp, 220);
assert.equal(repeat.guardianFlashUntil, repeat.age + 0.18);
const side = guardianLights.find((light) => light.id === 'front1');
const sidePoint = lightPosition({ x: 0, y: 2, z: 0 }, 0, side);
assert.equal(fire(6, sidePoint.z, 0, 60, false, undefined, { vx: -30, vz: 0 }).t.hp, 230);
console.log('guardian-five PASS: renewal and side impact');
