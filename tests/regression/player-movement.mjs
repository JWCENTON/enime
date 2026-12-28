import assert from 'node:assert/strict';
import old from '../fixtures/wawel-route-v094.json' with { type: 'json' };
import { Route, footprint } from '../../src/navigation.ts';
import { WorldSpace } from '../../src/world/world-space.ts';
import { geographicWorld, WAWEL_ORIGIN } from '../../src/world/geography.ts';
import { PlayerMovementSystem } from '../../src/systems/player-movement-system.ts';
import sector from '../../assets/world/krakow/sector.json' with { type: 'json' };
const movement = new PlayerMovementSystem();
const toLocal = ([x, z]) => ({ x: x - WAWEL_ORIGIN.x, z: z - WAWEL_ORIGIN.z });
const oldRoute = new Route(old.points.map(toLocal));
const footprints = ['295376289', '85151350']
  .map((id) => sector.buildings.find((b) => b.id === id))
  .map((b) => footprint(b.points.map(toLocal), b.height));
for (const [i, distance] of [345, 578].entries()) {
  const world = new WorldSpace(oldRoute, () => 0, [footprints[i]]);
  const start = { distance, lane: 0, altitude: 0 };
  const result = movement.advance(world, start, 10, 0, 0, false, 1.7);
  assert(result.distance < (i === 0 ? 350 : 580.317));
  assert(!world.solid(world.at(result.distance, 0, 0.9), 0.45));
}
const wall = new WorldSpace(
  new Route([
    { x: 0, z: 0 },
    { x: 0, z: -20 },
  ]),
  () => 0,
  [
    footprint(
      [
        { x: -2, z: -5 },
        { x: 2, z: -5 },
        { x: 2, z: -5.02 },
        { x: -2, z: -5.02 },
      ],
      4,
    ),
  ],
);
const result = movement.advance(wall, { distance: 0, lane: 0, altitude: 0 }, 10, 0, 0, false, 1.7);
assert(result.distance < 5 && result.distance > 4);
for (let level = 1; level <= 15; level++) {
  const world = geographicWorld(level);
  let p = { distance: 0, lane: 0, altitude: 0 };
  for (let i = 0; i < Math.ceil((world.route.length / 2.2) * 60) + 60; i++) {
    p = movement.advance(world, p, 1 / 60, 0, 0, false, 1.7);
    if (p.distance >= world.route.length) break;
  }
  assert(Math.abs(p.distance - world.route.length) < 1e-6, `Sector ${level} remains traversable`);
}
console.log(
  'PASS: both original building conflicts block movement; thin wall sweep; all 15 geographic routes traversable',
);
import { RoadSurfaceIndex } from '../../src/world/road-surface-index.ts';
const roadPoints = [
  { x: 0, z: 0 },
  { x: 0, z: -8 },
  { x: 12, z: -8 },
  { x: 18, z: 4 },
];
const index = new RoadSurfaceIndex(roadPoints, 1.45);
for (let x = -3; x <= 21; x += 0.3)
  for (let z = -11; z <= 7; z += 0.3) {
    const expected = roadPoints.slice(1).some((b, i) => {
      const a = roadPoints[i],
        dx = b.x - a.x,
        dz = b.z - a.z,
        t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - a.x - t * dx, z - a.z - t * dz) <= 1.45;
    });
    assert.equal(index.contains(x, z), expected);
  }
console.log('PASS: indexed road sampling is equivalent to exact segment search');
