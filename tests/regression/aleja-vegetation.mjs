import assert from 'node:assert/strict';
import * as THREE from 'three';
import catalog from '../../assets/environment/aleja-05/plants.json' with { type: 'json' };
import { Vegetation05 } from '../../src/rendering/vegetation-05.ts';
import { AlejaPlantLayout } from '../../src/rendering/aleja-plant-layout.ts';
import { createAlejaWorld } from '../../src/world/aleja-geography.ts';
import { avenue } from '../../src/config/star-avenue.ts';
import { scenario, scenarioSimulation } from '../fixtures-simulation.mjs';
import { geographicWorld } from '../../src/world/geography.ts';
const world = createAlejaWorld();
const a = new AlejaPlantLayout(world).details();
assert.deepEqual(a, new AlejaPlantLayout(world).details());
assert(a.length > 50);
const textures = [new THREE.Texture(), new THREE.Texture()];
let disposed = 0;
textures.forEach((t) => t.addEventListener('dispose', () => disposed++));
const group = new Vegetation05(
  catalog,
  textures,
  Object.keys(catalog).map((id, i) => ({ id, x: i, y: 0, z: 0, yaw: 0 })),
);
assert.equal(group.children.length, 2);
assert.equal(
  group.children.reduce((sum, m) => sum + m.geometry.index.count / 3, 0),
  52,
);
for (const mesh of group.children) {
  assert.ok(mesh.geometry.attributes.uv.array.every((v) => v >= 0 && v <= 1));
  assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
}
group.dispose();
group.dispose();
assert.equal(group.children.length, 0);
assert.equal(disposed, 0);
const b = scenarioSimulation('kai', 42, 'HARD', undefined, geographicWorld);
const route = world.route;
for (const d of [...avenue.rewardDistances, ...avenue.plates.map((p) => p.distance)]) {
  const delta = route.frame(d + 3).angle - route.frame(d - 3).angle;
  assert(Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) < 0.16, `Pickup on a turn at ${d}`);
}
for (const lane of [-2.4, 2.4]) {
  const run = scenarioSimulation('kai', 42, 'HARD', { ...b.save(), level: 2 }, geographicWorld);
  const access = scenario(run);
  access.setEncounterSource(() => {});
  access.configureScenario({ threats: [], bolts: [] });
  for (let t = 0; t < 60 * 110 && !run.ended && !run.completed; t++) {
    const target = run.barriers
      .filter(
        (p) =>
          Math.sign(p.lane) === Math.sign(lane) && p.distanceMeters >= run.routeDistanceMeters - 1,
      )
      .sort((a, b) => a.distanceMeters - b.distanceMeters)[0];
    const gap = target ? target.distanceMeters - run.routeDistanceMeters : Infinity;
    const steer =
      target && gap < 24
        ? target.unlocked || gap < 3
          ? target.lane
          : run.x -
            0.214 +
            run.world.toView(run.routeDistanceMeters, target).x -
            run.world.toView(run.routeDistanceMeters, run.playerFoot).x
        : 0;
    run.step(1 / 60, steer);
    if (run.routeDistanceMeters > 207) break;
  }
  console.log('actual reward route', lane, run.claimedPairs.size, run.routeDistanceMeters, run.hp);
  assert.equal(run.claimedPairs.size, 3);
}
console.log(
  'PASS: atlas UVs, disposal ownership, deterministic placement, straight collection windows and both physical reward routes',
);
for (const distance of avenue.rewardDistances)
  for (const initialLane of [-3.7, 3.7])
    for (const chosenLane of [-2.4, 2.4]) {
      const run = scenarioSimulation('kai', 42, 'HARD', { ...b.save(), level: 2 }, geographicWorld);
      const access = scenario(run);
      access.setEncounterSource(() => {});
      const pair = run.barriers.filter((p) => Math.abs(p.distanceMeters - distance) < 0.01);
      assert.equal(pair.length, 2);
      access.configureScenario({
        distance: distance - 12.5,
        x: initialLane,
        barriers: pair,
        threats: [],
        bolts: [],
      });
      const target = pair.find((p) => Math.sign(p.lane) === Math.sign(chosenLane));
      for (let t = 0; t < 60 * 8 && !run.claimedPairs.size; t++) {
        const gap = target.distanceMeters - run.routeDistanceMeters;
        const steer =
          target.unlocked || gap < 3
            ? target.lane
            : run.x -
              0.214 +
              run.world.toView(run.routeDistanceMeters, target).x -
              run.world.toView(run.routeDistanceMeters, run.playerFoot).x;
        run.step(1 / 60, steer);
      }
      assert.equal(run.claimedPairs.size, 1, `${distance}, ${initialLane} -> ${chosenLane}`);
    }
console.log('PASS: all twelve choice/initial-lane combinations from the 12.5 m decision boundary');
