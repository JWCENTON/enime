import assert from 'node:assert/strict';
import { geographicWorld } from '../../src/world/geography.ts';
import { avenue } from '../../src/config/star-avenue.ts';
const first = geographicWorld(1),
  second = geographicWorld(2);
const end = first.at(first.route.length),
  start = second.at(0);
assert.ok(Math.hypot(end.x - start.x, end.z - start.z) < 0.001);
assert.ok(Math.abs(end.y - start.y) < 0.03, `${end.y} vs ${start.y}`);
for (const lane of [-3.5, 0, 3.5]) {
  let previous = second.at(0, lane, 0.9);
  for (let d = 0.25; d <= second.route.length; d += 0.25) {
    const point = second.at(d, lane, 0.9);
    assert.equal(second.solidKind(point, 0.45), undefined, `blocked at ${d}, ${lane}`);
    assert.equal(second.sweepFootprints(previous, point, 0.45), Infinity, `swept at ${d}, ${lane}`);
    previous = point;
  }
}
for (const p of avenue.plates)
  assert.equal(second.solidKind(second.at(p.distance, p.lane, 0.9), 0.45), undefined);
console.log(`Stage 2 ${second.route.length.toFixed(3)} m, continuous entry, all three lanes clear`);
