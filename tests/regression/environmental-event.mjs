import assert from 'node:assert/strict';
import {
  EnvironmentalEventSystem,
  insideFlame,
} from '../../src/systems/environmental-event-system.ts';
import { scenarioSimulation } from '../fixtures-simulation.mjs';
import { geographicWorld } from '../../src/world/geography.ts';
import { straightWorld } from '../../src/world/world-space.ts';

for (const seed of [1, 2, 3]) {
  const battle = scenarioSimulation('nova', seed, 'HARD', undefined, geographicWorld);
  const eventIds = new Set();
  let active = 0;
  for (let i = 0; i < 3200 && !battle.ended; i++) {
    battle.step(1 / 30, Math.sin(i / 90) * 2);
    assert(battle.threats.length <= 12);
    for (const t of battle.threats) if (t.environmentFlight) eventIds.add(t.id);
    if (battle.environmentEvents[0]?.phase === 'ACTIVE') active += 1 / 30;
  }
  assert.equal(eventIds.size, 3);
  assert.equal(battle.environmentEvents[0]?.phase, 'COMPLETE');
  assert(battle.environmentEvents[0]?.kills >= 1 && battle.environmentEvents[0]?.kills <= 3);
  assert(Math.abs(active - 2) < 0.08);
}
const system = new EnvironmentalEventSystem();
const world = straightWorld(100);
const frame = { world, routeDistanceMeters: 10, threats: [] };
const custom = {
  id: 'test-foundry',
  prepareDistance: 8,
  triggerDistance: 10,
  warmup: 0.5,
  duration: 1,
  landmark: { x: 4, z: -25, height: 2 },
  destination: { distance: 25, lane: 2, height: 2 },
  formation: [],
  radius: 1,
};
system.reset([custom]);
system.advance(frame, 0.25, () => undefined);
assert.equal(system.views[0].id, 'test-foundry');
assert.equal(system.views[0].phase, 'TELEGRAPH');
system.advance(frame, 0.25, () => undefined);
assert.equal(system.views[0].phase, 'ACTIVE');
system.advance(frame, 1, () => undefined);
assert.equal(system.views[0].phase, 'COMPLETE');
system.advance(frame, 1, () => undefined);
assert.equal(system.views[0].elapsed, 1.5);
// The second authored event also exercises the actual spawn port and damage policy.
system.reset([{ ...custom, formation: [0] }]);
frame.routeDistanceMeters = 8;
const spawn = () => {
  const threat = { id: 100, hp: 10, x: 0, y: 0, z: 0 };
  frame.threats.push(threat);
  return threat;
};
for (let i = 0; i < 180; i++) {
  system.advance(frame, 1 / 60, spawn);
  for (const threat of frame.threats) {
    if (!threat.environmentFlight || threat.hp <= 0) continue;
    for (const axis of ['x', 'y', 'z']) threat[axis] += threat.environmentFlight[axis] / 60;
  }
  frame.routeDistanceMeters += 2.2 / 60;
}
assert.equal(frame.threats.length, 1);
assert.equal(frame.threats[0].hp, 0);
assert.equal(system.views[0].kills, 1);
assert.equal(system.views[0].phase, 'COMPLETE');
system.reset([custom]);
assert.equal(system.views.length, 0);

assert(insideFlame({ x: 0, y: 2, z: 0 }, { x: 0, y: 2, z: 10 }, { x: 0, y: 2, z: 5 }, 1));
assert(!insideFlame({ x: 0, y: 2, z: 0 }, { x: 0, y: 2, z: 10 }, { x: 3, y: 2, z: 5 }, 1));
console.log(
  'Environmental events: real geographic flyby, up to 3 physical defeats, 2 s duration, reusable event definition and once-per-attempt lifecycle',
);
