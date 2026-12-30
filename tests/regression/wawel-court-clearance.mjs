import assert from 'node:assert/strict';
import { geographicWorld } from '../../src/world/geography.ts';
import { wawelProps } from '../../src/world/wawel-props.ts';
import { court, courtCoordinates } from '../../src/world/wawel-court.ts';

const world = geographicWorld(1);
const project = courtCoordinates(world.route);
const posts = wawelProps.filter((p) => p.kind === 'wisla-post');
const spans = wawelProps.filter((p) => p.kind === 'wisla-balustrade-240');
assert.ok(posts.length > 1);
assert.equal(spans.length, posts.length - 1);
const clearance = -court.depth / 2 - project(posts.at(-1)).forward;
assert.ok(clearance > 0.38 && clearance < 3.3, String(clearance));
for (const part of [...posts, ...spans]) {
  const { lateral, forward } = project(part);
  assert.ok(Math.abs(lateral) > court.width / 2 || forward < -court.depth / 2);
}
for (const forward of [-1.76, 0.97, 3.64]) {
  const p = world.offset(world.route.length, -5.2, 0, forward);
  p.y = world.ground(p.x, p.z) + 0.6;
  assert.equal(world.solid(p, 0.18), false);
}
console.log('PASS: promenade ends outside arena, clearance in metres', clearance);
