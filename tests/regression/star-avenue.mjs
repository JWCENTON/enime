import assert from 'node:assert/strict';
import * as THREE from 'three';
import { StarAvenue, avenue } from '../../src/systems/star-avenue.ts';
import { StarAvenueRenderer } from '../../src/rendering/star-avenue-renderer.ts';
import { scenario, scenarioSimulation } from '../fixtures-simulation.mjs';
import { geographicWorld } from '../../src/world/geography.ts';
import { CombatResolutionSystem } from '../../src/systems/combat-resolution-system.ts';
import { IskraLaserSystem } from '../../src/systems/iskra-laser-system.ts';
import { straightWorld } from '../../src/world/world-space.ts';
const s = new StarAvenue();
s.advance(1, avenue.plates[0].distance - 2, 3, avenue.plates[0].distance + 2, 3);
assert.equal(s.next, 1);
s.advance(1, avenue.plates[1].distance - 2, 3, avenue.plates[1].distance + 2, 3);
assert.equal(s.next, 2);
for (const p of avenue.plates.slice(2))
  s.advance(0.1, p.distance - 2, p.lane, p.distance + 2, p.lane);
assert.equal(s.count, 3);
assert.equal(s.remaining, 6);
assert.equal(s.next, -1);
s.advance(0, 185, 0, 185, 0);
assert.equal(s.remaining, 6);
s.advance(6, 185, 0, 186, 0);
assert.equal(s.remaining, 0);
s.reset();
assert.equal(s.count, 0);
assert.equal(s.next, 0);
s.advance(1, 70, 3, 200, 3);
assert.equal(s.next, -1);
assert.equal(s.count, 0);
const first = scenarioSimulation('kai', 42, 'HARD', undefined, geographicWorld);
assert.equal(first.stars, undefined);
for (const fps of [15, 30, 60, 120]) {
  const b = scenarioSimulation('kai', 42, 'HARD', { ...first.save(), level: 2 }, geographicWorld);
  const d = scenario(b);
  d.setEncounterSource(() => {});
  d.configureScenario({
    distance: avenue.plates[0].distance - 8,
    barriers: [],
    threats: [],
    bolts: [],
    x: -1.85,
  });
  const scene = new THREE.Scene(),
    renderer = new StarAvenueRenderer(scene);
  renderer.update(b);
  const marker = scene.getObjectByName('star-pointer');
  assert.ok(marker.visible);
  const check = () => {
    const p = avenue.plates[b.stars.next];
    const v = b.world.toView(b.routeDistanceMeters, b.world.at(p.distance, p.lane));
    assert.ok(
      Math.abs(marker.position.x - v.x) < 0.001 &&
        Math.abs(marker.position.z - v.z) < 0.001 &&
        marker.position.y > v.y,
    );
  };
  check();
  for (let i = 0; i < fps * 32 && b.stars.count < 3; i++) {
    b.step(1 / fps, avenue.plates[b.stars.next]?.lane ?? 0);
    renderer.update(b);
    if (b.stars.next >= 0 && marker.visible) check();
  }
  assert.equal(b.stars.count, 3);
  assert.equal(marker.visible, true);
  assert.equal(b.stars.remaining, 6);
  const t = d.spawnThreat('scout', -12, -3, 1.8);
  assert.ok(t);
  const pos = [t.x, t.y, t.z];
  b.step(1 / fps, 3.7);
  assert.deepEqual([t.x, t.y, t.z], pos);
  for (let i = 0; i < fps * 6 - 1; i++) b.step(1 / fps, 3.7);
  assert.equal(b.stars.remaining, 0);
  assert.equal(b.restart(), true);
  assert.equal(b.lives, 2);
  assert.equal(b.stars.count, 0);
  assert.equal(b.stars.remaining, 0);
  const reloaded = scenarioSimulation('kai', 42, 'HARD', b.persistent(), geographicWorld);
  assert.equal(reloaded.lives, 2);
  assert.equal(reloaded.stars.count, 0);
  renderer.update(first);
  assert.equal(scene.children[0].visible, false);
  renderer.dispose();
  assert.equal(scene.children.length, 0);
}
console.log(
  'PASS: Stage 2 stars, skips, pause, pulse, reset, arrow alignment, cleanup, 15/30/60/120 Hz',
);

for (let a = 0; a < 3; a++)
  for (let b = a + 1; b < 4; b++)
    for (let c = b + 1; c < 5; c++) {
      const state = new StarAvenue();
      for (const [i, p] of avenue.plates.entries()) {
        const lane = [a, b, c].includes(i) ? p.lane : p.lane < 0 ? 3.5 : -3.5;
        state.advance(0.1, p.distance - 2, lane, p.distance + 2, lane);
      }
      assert.equal(state.count, 3);
      assert.ok(state.remaining > 5.7);
      assert.equal(state.next, -1);
      for (const i of [a, b, c]) assert.ok(state.collected(i));
    }
console.log('PASS: all ten combinations of three plates');
for (let a = 0; a < 3; a++)
  for (let b = a + 1; b < 4; b++)
    for (let c = b + 1; c < 5; c++) {
      const pilot = scenarioSimulation(
        'nova',
        42,
        'HARD',
        { ...first.save(), pilot: 'nova', level: 2 },
        geographicWorld,
      );
      const diagnostics = scenario(pilot);
      diagnostics.setEncounterSource(() => {});
      diagnostics.configureScenario({
        distance: avenue.plates[0].distance - 8,
        barriers: [],
        threats: [],
        bolts: [],
        x: 0,
      });
      for (let i = 0; i < 60 * 34 && pilot.stars.next >= 0; i++) {
        const index = pilot.stars.next,
          p = avenue.plates[index];
        const lane = [a, b, c].includes(index) ? p.lane : p.lane < 0 ? 3.5 : -3.5;
        pilot.step(1 / 60, lane);
      }
      assert.equal(pilot.stars.count, 3);
      for (const i of [a, b, c]) assert.ok(pilot.stars.collected(i));
    }
console.log('PASS: ten physical steering combinations with NOVA');

const point = { x: 0, y: 1, z: 0 };
const f = { x: 0, y: 0, z: -1 };
const scout = {
  id: 1,
  kind: 'scout',
  hp: 30,
  max: 30,
  state: 'INTERCEPT',
  age: 4,
  readable: 3,
  telegraph: 1,
  radius: 0.8,
  ...point,
};
const contact = new CombatResolutionSystem();
const resolutions = { PLAYER_IMPACT: 0 };
let impacts = 0;
const context = {
  pulse: true,
  player: point,
  previousPlayer: point,
  forward: f,
  height: 1.7,
  previous: new Map([[1, { ...point, z: -1 }]]),
};
assert.equal(
  contact.advance(
    [scout],
    context,
    () => {},
    () => impacts++,
    resolutions,
  ).length,
  1,
);
assert.equal(impacts, 0);
assert.equal(scout.resolution, undefined);
const drone = { ...scout, x: 0, y: 1.5, z: -10, headingYaw: 0, state: 'TRACK', age: 0 };
const laser = new IskraLaserSystem();
const frame = {
  playerCenter: point,
  forward: f,
  world: straightWorld(100),
  routeDistanceMeters: 100,
  routeLengthMeters: 100,
  threats: [drone],
};
laser.advance(frame, () => impacts++);
assert.equal(drone.laser?.phase, 'WARNING');
frame.pulse = true;
for (let i = 0; i < 180; i++) laser.advance(frame, () => impacts++);
assert.equal(drone.laser, undefined);
assert.equal(impacts, 0);
frame.pulse = false;
laser.advance(frame, () => impacts++);
assert.equal(drone.laser?.phase, 'WARNING');
assert.equal(impacts, 0);
console.log('PASS: frozen contact and laser cancellation; fresh laser warning on resume');
