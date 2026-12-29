import fs from 'node:fs';
import { Route, footprint, blocked } from '../../src/navigation.ts';
import { WorldSpace } from '../../src/world/world-space.ts';
import { RouteValidator } from '../../src/world/route-validator.ts';
import { groundHeight, gridToLocal, localToGrid } from '../../src/world/terrain-height.ts';
import source from '../../assets/world/krakow/wawel-route.json' with { type: 'json' };
import survey from '../../assets/world/krakow/sector.json' with { type: 'json' };
import terrain from '../../assets/world/krakow/wawel-terrain.json' with { type: 'json' };
import pois from '../../assets/world/krakow/wawel-poi.json' with { type: 'json' };
import castleIds from '../../assets/world/krakow/wawel-v0971-buildings.json' with { type: 'json' };
const origin = { x: -80.32, z: -54.55 };
const local = ([x, z]) => ({ x: x - origin.x, z: z - origin.z });
const absolute = (p) => [p.x + origin.x, p.z + origin.z];
const original = new Route(source.points.map(local));
const redundant = [
  [0, 100],
  [245, 280],
  [465, 525],
  [550, original.length],
];
const anchors = [original.at(0)];
for (let distance = 5; distance < original.length; distance += 5)
  if (!redundant.some(([a, b]) => distance > a && distance < b))
    anchors.push(original.at(distance));
anchors.push(original.at(original.length));
const points = [anchors[0]];
for (let i = 1; i < anchors.length - 1; i++) {
  const a = anchors[i - 1],
    b = anchors[i],
    c = anchors[i + 1];
  for (const p of [a, c]) points.push({ x: b.x + (p.x - b.x) * 0.23, z: b.z + (p.z - b.z) * 0.23 });
}
points.push(anchors.at(-1));
const route = new Route(points);
const castle = {
  pivot: { x: -50, z: -100 },
  translation: { x: 10, y: -12, z: 30 },
  yaw: -Math.PI / 6,
};
const c = Math.cos(castle.yaw),
  s = Math.sin(castle.yaw);
function transform(p) {
  const x = p.x - castle.pivot.x,
    z = p.z - castle.pivot.z;
  return {
    x: castle.pivot.x + castle.translation.x + c * x + s * z,
    z: castle.pivot.z + castle.translation.z - s * x + c * z,
  };
}
function inverse(p) {
  const x = p.x - castle.pivot.x - castle.translation.x,
    z = p.z - castle.pivot.z - castle.translation.z;
  return { x: castle.pivot.x + c * x - s * z, z: castle.pivot.z + s * x + c * z };
}
const buildings = survey.buildings.map((b) => ({
  ...b,
  points: castleIds.includes(b.id) ? b.points.map((p) => absolute(transform(local(p)))) : b.points,
}));
const collision = buildings.map((b) => footprint(b.points.map(local), b.height));
const castleCollision = buildings
  .filter((b) => castleIds.includes(b.id))
  .map((b) => footprint(b.points.map(local), b.height));
const samples = Array.from({ length: Math.ceil(route.length / 2) + 1 }, (_, i) =>
  route.at(Math.min(route.length, i * 2)),
);
const ground = (x, z) => groundHeight(x + origin.x, z + origin.z);
const world = new WorldSpace(route, ground, collision, 1.45, 0.12);
const issues = new RouteValidator().inspect(
  points,
  (d, prev) =>
    world.solidKind(world.at(d, 0, 0.9), 0.45) === 'BUILDING_HIT' ||
    world.sweepFootprints(world.at(prev, 0, 0.9), world.at(d, 0, 0.9), 0.45) !== Infinity,
);
if (issues.some((i) => i.kind !== 'TURN_REVIEW')) throw Error(JSON.stringify(issues));
function nearest(old) {
  const p = original.at(old);
  let answer = 0,
    min = Infinity;
  for (let d = 0; d < route.length; d += 0.1) {
    let q = route.at(d),
      gap = Math.hypot(p.x - q.x, p.z - q.z);
    if (gap < min) {
      answer = d;
      min = gap;
    }
  }
  return +answer.toFixed(2);
}
const distances = Object.fromEntries(
  [196, 219, 255, 210, 252, 492, 570].map((d) => [d, nearest(d)]),
);
const values = terrain.values.map((height, i) => {
  if (terrain.water[i]) return height;
  const p0 = gridToLocal(
    terrain.west + (i % terrain.width) * terrain.stepX,
    terrain.north - Math.floor(i / terrain.width) * terrain.stepY,
  );
  const p = local([p0.x, p0.z]);
  if (samples.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 7)) return height;
  let weight = 0;
  for (const [radius, amount] of [
    [4, 1],
    [9, 0.65],
    [15, 0.25],
  ])
    if (blocked(p, radius, 0, castleCollision)) {
      weight = amount;
      break;
    }
  if (!weight) return height;
  const q = inverse(p);
  return +(
    height +
    (Math.max(3, ground(q.x, q.z) + castle.translation.y) - height) * weight
  ).toFixed(3);
});
function sampleGround(p) {
  const grid = localToGrid(p.x + origin.x, p.z + origin.z);
  const ix = Math.max(0, Math.min(terrain.width - 1, (grid.e - terrain.west) / terrain.stepX)),
    iy = Math.max(0, Math.min(terrain.height - 1, (terrain.north - grid.n) / terrain.stepY));
  const x0 = Math.floor(ix),
    y0 = Math.floor(iy),
    x1 = Math.min(terrain.width - 1, x0 + 1),
    y1 = Math.min(terrain.height - 1, y0 + 1),
    a = ix - x0,
    b = iy - y0;
  const v = (x, y) => values[y * terrain.width + x];
  return a + b <= 1
    ? v(x0, y0) * (1 - a - b) + v(x1, y0) * a + v(x0, y1) * b
    : v(x1, y1) * (a + b - 1) + v(x1, y0) * (1 - b) + v(x0, y1) * (1 - a);
}
const isWater = (p) => {
  const g = localToGrid(p.x + origin.x, p.z + origin.z),
    ix = Math.round((g.e - terrain.west) / terrain.stepX),
    iy = Math.round((terrain.north - g.n) / terrain.stepY);
  return !!terrain.water[iy * terrain.width + ix];
};
const props = [];
function addProp(kind, p, distance, angle) {
  if (
    isWater(p) ||
    blocked(p, 0.3, 0, collision) ||
    samples.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 4.4)
  )
    return;
  if (props.some((q) => q.kind === kind && Math.hypot(q.x - p.x, q.z - p.z) < 2)) return;
  props.push({ kind, x: p.x, z: p.z, y: sampleGround(p), distance, angle });
}
for (const p of pois) {
  if (!['lamp', 'bench', 'waste_basket'].includes(p.kind)) continue;
  const localPoint = local([p.x, p.z]);
  let distance = 0,
    gap = Infinity;
  for (let d = 0; d <= route.length; d += 2) {
    const q = route.at(d),
      g = Math.hypot(q.x - localPoint.x, q.z - localPoint.z);
    if (g < gap) {
      gap = g;
      distance = d;
    }
  }
  if (distance <= 150 && gap > 3.9 && gap < 35)
    addProp(
      p.kind === 'waste_basket' ? 'bin' : p.kind,
      localPoint,
      distance,
      route.frame(distance).angle,
    );
}
for (let distance = 12; distance < 150; distance += 14) {
  const angle = route.frame(distance).angle;
  addProp('lamp', route.world(distance, 5.1, 0), distance, angle);
  if (distance % 28 < 14) {
    addProp('bench', route.world(distance + 2, -5.2, 0), distance + 2, angle);
    addProp('bin', route.world(distance + 4, -5.2, 0), distance + 4, angle);
  }
}
for (let distance = 10; distance < 150; distance += 2.4) {
  const angle = route.frame(distance).angle;
  const point = route.world(distance, -6.5, 0);
  if (!isWater(point)) addProp('rail', point, distance, Math.PI / 2 - angle);
}
// Mapped retaining walls are moved by the same rigid castle transform. Open the
// authored play corridor and Dragon sightline; these omissions are explicit art edits.
const osm = fs.readFileSync('assets/world/krakow/osm-source.osm', 'utf8');
const nodes = new Map();
for (const m of osm.matchAll(/<node\s+([^>]+)>/g)) {
  const id = m[1].match(/\bid="([^"]+)"/)?.[1],
    lat = Number(m[1].match(/\blat="([^"]+)"/)?.[1]),
    lon = Number(m[1].match(/\blon="([^"]+)"/)?.[1]);
  if (id && Number.isFinite(lat) && Number.isFinite(lon))
    nodes.set(id, [
      -(lat - 50.05265) * 111195,
      -(lon - 19.9321) * 111195 * Math.cos((50.05265 * Math.PI) / 180),
    ]);
}
const walls = [];
let omittedWalls = 0;
const dragon = route.world(nearest(260), 16, 0);
for (const m of osm.matchAll(/<way\b[^>]*>([\s\S]*?)<\/way>/g)) {
  const tags = Object.fromEntries(
    [...m[1].matchAll(/<tag k="([^"]+)" v="([^"]+)"/g)].map((t) => [t[1], t[2]]),
  );
  if (!['wall', 'retaining_wall'].includes(tags.barrier) && tags.historic !== 'citywalls') continue;
  const nodesInWay = [...m[1].matchAll(/<nd ref="([^"]+)"/g)].map((t) => nodes.get(t[1]));
  for (let i = 1; i < nodesInWay.length; i++) {
    const a = nodesInWay[i - 1],
      b = nodesInWay[i];
    if (!a || !b) continue;
    const sourceMid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (!(
      sourceMid[0] > -275 &&
      sourceMid[0] < 5 &&
      sourceMid[1] > -360 &&
      sourceMid[1] < -90 &&
      groundHeight(...sourceMid) > 15
    ))
      continue;
    const p = transform(local(a)),
      q = transform(local(b));
    const length = Math.hypot(q.x - p.x, q.z - p.z);
    if (length < 0.1) continue;
    const nx = (-(q.z - p.z) / length) * 0.45,
      nz = ((q.x - p.x) / length) * 0.45;
    const poly = [
      { x: p.x + nx, z: p.z + nz },
      { x: q.x + nx, z: q.z + nz },
      { x: q.x - nx, z: q.z - nz },
      { x: p.x - nx, z: p.z - nz },
    ];
    const height = Math.max(1, Math.min(9, Number(tags.height) || 3));
    const f = footprint(poly, height);
    const midpoint = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 };
    if (
      samples.some((point) => blocked(point, 7, 0, [f])) ||
      Math.hypot(midpoint.x - dragon.x, midpoint.z - dragon.z) < 16
    ) {
      omittedWalls++;
      continue;
    }
    walls.push({
      x: midpoint.x,
      z: midpoint.z,
      y: sampleGround(midpoint),
      length,
      height,
      angle: Math.atan2(q.x - p.x, q.z - p.z),
      points: poly,
    });
  }
}
const metadata = {
  roadHalfWidth: 3.4,
  dragon,
  walls,
  omittedWalls,
  source: 'wawel-route.json',
  sourceLength: original.length,
  length: route.length,
  points: points.map(absolute),
  distanceMapping: distances,
  castle,
  buildings,
  terrainValues: values,
  props,
  validation: issues,
  authored: true,
};
fs.writeFileSync('assets/world/krakow/wawel-playable-v098.json', JSON.stringify(metadata));
console.log({
  length: route.length,
  issues,
  distances,
  changedTerrain: values.filter((v, i) => v !== terrain.values[i]).length,
  props: props.length,
});
