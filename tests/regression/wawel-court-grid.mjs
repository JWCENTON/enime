import assert from 'node:assert/strict';
import { geographicWorld, WAWEL_ORIGIN as o } from '../../src/world/geography.ts';
import { gridToLocal, localToGrid } from '../../src/world/terrain-height.ts';
import t from '../../assets/world/krakow/wawel-terrain.json' with { type: 'json' };
import { courtTerrainCap } from '../../src/world/wawel-court.ts';
const w = geographicWorld(1),
  r = w.route,
  end = r.frame(r.length),
  cap = courtTerrainCap(r, w.ground(end.x, end.z), Math.hypot(t.stepX, t.stepY));
function inspect(after) {
  let max = -Infinity,
    n = 0;
  function h(x, y) {
    const p = gridToLocal(t.west + x * t.stepX, t.north - y * t.stepY);
    p.x -= o.x;
    p.z -= o.z;
    const height = w.ground(p.x, p.z);
    return after ? cap(p, height) : height;
  }
  for (let i = -90; i <= 90; i++)
    for (let j = -40; j <= 200; j++) {
      let p = w.offset(r.length, i / 10, 0, j / 10),
        g = localToGrid(p.x + o.x, p.z + o.z),
        u = (g.e - t.west) / t.stepX,
        v = (t.north - g.n) / t.stepY,
        x = Math.floor(u),
        y = Math.floor(v),
        a = u - x,
        b = v - y;
      const z =
        a + b <= 1
          ? h(x, y) * (1 - a - b) + h(x + 1, y) * a + h(x, y + 1) * b
          : h(x + 1, y + 1) * (a + b - 1) + h(x + 1, y) * (1 - b) + h(x, y + 1) * (1 - a);
      const diff = z - w.ground(p.x, p.z) - 0.345;
      max = Math.max(max, diff);
      if (diff > 0) n++;
    }
  return { max, n };
}
const before = inspect(false),
  after = inspect(true);
assert.equal(after.n, 0);
assert.ok(after.max < -0.1);
console.log('PASS: terrain clearance against nominal paving at 10 cm intervals', { before, after });
