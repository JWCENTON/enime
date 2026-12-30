import assert from 'node:assert/strict';
import data from '../../assets/world/krakow/wawel-playable-v0981.json' with { type: 'json' };
import { geographicWorld } from '../../src/world/geography.ts';
import { capsuleHealth } from '../../src/config/reward-durability.ts';
import { scenarioSimulation } from '../fixtures-simulation.mjs';
const world = geographicWorld(1);
const posts = data.props.filter((p) => p.kind === 'wisla-post');
for (const rail of data.props.filter((p) => p.kind === 'wisla-balustrade-240')) {
  const half = rail.scaleX * 1.2 + 0.27;
  for (const sign of [-1, 1]) {
    const x = rail.x + sign * half * Math.cos(rail.angle),
      z = rail.z - sign * half * Math.sin(rail.angle);
    assert(
      posts.some((p) => Math.hypot(p.x - x, p.z - z) < 0.03),
      'rail endpoints must meet actual posts',
    );
  }
}
for (const p of data.props.filter((p) => p.kind === 'lamp')) {
  const a = { x: p.x - 2, y: world.ground(p.x, p.z) + 1.5, z: p.z },
    b = { ...a, x: p.x + 2 };
  assert(world.sweepFootprints(a, b, 0.605) < Infinity);
  const top = { ...a, y: a.y + 6 };
  assert(
    world.sweepFootprints(top, { ...top, x: p.x + 2 }, 0.605) === Infinity ||
      world.solid(top, 0.605),
  );
}
assert.deepEqual(
  [0, 1, 2, 3].map((i) => capsuleHealth(1, i, 'boost-shield')),
  [40, 50, 60, 60],
);
const battle = scenarioSimulation('nova', 42, 'HARD', undefined, geographicWorld);
assert.equal(battle.threats.length, 0);
battle.step(1 / 60, 0);
assert.equal(battle.threats.length, 1);
for (let i = 0; i < 60; i++) battle.step(1 / 60, 0);
assert(battle.threats.length <= 1);
console.log(
  'PASS: rail anchors, physical lamp sweeps, static durability and sequential tutorial opening',
);
