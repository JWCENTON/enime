import assert from 'node:assert/strict';
import variant from '../../assets/world/krakow/wawel-playable-v098.json' with { type: 'json' };
import survey from '../../assets/world/krakow/wawel-route.json' with { type: 'json' };
import terrain from '../../assets/world/krakow/wawel-terrain.json' with { type: 'json' };
import { geographicWorld, WAWEL_ORIGIN } from '../../src/world/geography.ts';
import { localToGrid } from '../../src/world/terrain-height.ts';
import { Route } from '../../src/navigation.ts';
import { RouteValidator } from '../../src/world/route-validator.ts';
const original = new Route(survey.points.map(([x, z]) => ({ x, z })));
const world = geographicWorld(1);
assert(Math.abs(original.length - 576.0478617567526) < 0.001);
assert(world.route.length < original.length);
assert(Math.abs(world.route.length - variant.length) < 1e-9);
assert(
  Math.hypot(...variant.points[0].map((value, index) => value - survey.points[0][index])) < 1e-9,
);
assert(
  Math.hypot(...variant.points.at(-1).map((value, index) => value - survey.points.at(-1)[index])) <
    1e-9,
);
const issues = new RouteValidator().inspect(
  world.route.points,
  (d, previous) =>
    world.sweepFootprints(world.at(previous, 0, 0.9), world.at(d, 0, 0.9), 0.45) !== Infinity,
);
assert.deepEqual(issues, []);
for (let distance = 0; distance <= world.route.length; distance += 0.5) {
  for (const lane of [-3.7, 0, 3.7]) {
    const p = world.at(distance, lane, 0.8);
    assert(!world.solid(p, 0.45), `Blocked ${distance} ${lane}`);
    const grid = localToGrid(p.x + WAWEL_ORIGIN.x, p.z + WAWEL_ORIGIN.z);
    const x = Math.round((grid.e - terrain.west) / terrain.stepX),
      y = Math.round((terrain.north - grid.n) / terrain.stepY);
    assert(!terrain.water[y * terrain.width + x], `Water ${distance}`);
  }
}
for (const wall of variant.walls) {
  const point = { x: wall.x, z: wall.z, y: world.ground(wall.x, wall.z) + 0.6 };
  assert(world.solid(point, 0.1));
}
function orientation(a, b, c) {
  return (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
}
const points = world.route.points;
for (let i = 1; i < points.length; i++)
  for (let j = i + 2; j < points.length; j++) {
    const [a, b, c, d] = [points[i - 1], points[i], points[j - 1], points[j]];
    assert(
      !(
        orientation(a, b, c) * orientation(a, b, d) < 0 &&
        orientation(c, d, a) * orientation(c, d, b) < 0
      ),
      'Route self intersection',
    );
  }
console.log(
  'PASS: offline playable route, preserved source endpoints, 3 lanes, wall collisions, no water or self-intersections',
);
