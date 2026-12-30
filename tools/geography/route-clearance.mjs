import fs from 'node:fs';
import { RouteValidator } from '../../src/world/route-validator.ts';
import { blocked, footprint, Route } from '../../src/navigation.ts';
const dir = 'assets/world/krakow/';
const source = fs.readFileSync(dir + 'osm-source.osm', 'utf8');
const data = JSON.parse(fs.readFileSync(dir + 'sector.json'));
const previous = JSON.parse(fs.readFileSync('tests/fixtures/wawel-route-v094.json'));
// The previous requested Podzamcze coordinate was inside the cathedral complex.
// Use the western entrance of the named Podzamcze street from the original OSM extract.
previous.anchors[2].requested = [50.0550084, 19.9334343];
const origin = data.origin;
const points = new Map();
const coord = (lat, lon) => ({
  x: -(lat - origin[0]) * 111195,
  z: -(lon - origin[1]) * 111195 * Math.cos((origin[0] * Math.PI) / 180),
});
for (const match of source.matchAll(
  /<node\b[^>]*\bid="(\d+)"[^>]*\blat="([^"]+)"[^>]*\blon="([^"]+)"/g,
))
  points.set(match[1], coord(Number(match[2]), Number(match[3])));
const buildings = data.buildings.map((b) =>
  footprint(
    b.points.map(([x, z]) => ({ x, z })),
    b.height,
  ),
);
const clearance = 0.53;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clear = (a, b) => {
  const candidates = buildings.filter(
    (f) =>
      f.minX <= Math.max(a.x, b.x) + clearance &&
      f.maxX >= Math.min(a.x, b.x) - clearance &&
      f.minZ <= Math.max(a.z, b.z) + clearance &&
      f.maxZ >= Math.min(a.z, b.z) - clearance,
  );
  const count = Math.max(1, Math.ceil(distance(a, b) / 0.15));
  for (let i = 0; i <= count; i++)
    if (
      blocked(
        { x: a.x + ((b.x - a.x) * i) / count, z: a.z + ((b.z - a.z) * i) / count },
        clearance,
        1,
        candidates,
      )
    )
      return false;
  return true;
};
const graph = new Map();
const allowed = new Set([
  'footway',
  'path',
  'pedestrian',
  'cycleway',
  'living_street',
  'residential',
  'service',
  'steps',
  'tertiary',
  'secondary',
]);
for (const w of source.matchAll(/<way\b[^>]*>([\s\S]*?)<\/way>/g)) {
  const tags = Object.fromEntries(
    [...w[1].matchAll(/<tag k="([^"]+)" v="([^"]+)"\s*\/>/g)].map((t) => [t[1], t[2]]),
  );
  if (
    !allowed.has(tags.highway) ||
    ['private', 'no'].includes(tags.access) ||
    tags.indoor === 'yes' ||
    (tags.tunnel && tags.tunnel !== 'no') ||
    Number(tags.layer ?? 0) < 0 ||
    ['private', 'no'].includes(tags.foot) ||
    tags.covered === 'yes'
  )
    continue;
  const refs = [...w[1].matchAll(/<nd ref="(\d+)"\s*\/>/g)].map((r) => r[1]);
  for (let i = 1; i < refs.length; i++) {
    const a = refs[i - 1],
      b = refs[i],
      p = points.get(a),
      q = points.get(b);
    if (!p || !q || !clear(p, q)) continue;
    const cost =
      distance(p, q) *
      (['footway', 'path', 'pedestrian', 'cycleway'].includes(tags.highway)
        ? 1
        : tags.highway === 'steps'
          ? 1.4
          : 2.5);
    for (const [u, v] of [
      [a, b],
      [b, a],
    ]) {
      if ((tags['oneway:foot'] === 'yes' && u === b) || (tags['oneway:foot'] === '-1' && u === a))
        continue;
      if (!graph.has(u)) graph.set(u, []);
      graph.get(u).push({ v, cost, way: tags.name ?? tags.highway });
    }
  }
}
const start = previous.anchors[0].node;
function search(start) {
  const costs = new Map([[start, 0]]),
    parents = new Map(),
    queue = new Set([start]);
  while (queue.size) {
    let u;
    for (const id of queue) if (!u || costs.get(id) < costs.get(u)) u = id;
    queue.delete(u);
    for (const edge of graph.get(u) ?? []) {
      const c = costs.get(u) + edge.cost;
      if (c < (costs.get(edge.v) ?? Infinity)) {
        costs.set(edge.v, c);
        parents.set(edge.v, { u, way: edge.way });
        queue.add(edge.v);
      }
    }
  }
  return { costs, parents };
}
let current = start;
const route = [start],
  ways = [],
  anchors = [];
for (const anchor of previous.anchors) {
  const target = coord(...anchor.requested);
  const { costs, parents } = search(current);
  const nearest =
    anchor.name === 'Podzamcze' && costs.has('2067207837')
      ? '2067207837'
      : [...costs.keys()].sort(
          (a, b) => distance(points.get(a), target) - distance(points.get(b), target),
        )[0];
  if (!nearest || distance(points.get(nearest), target) > 100)
    throw Error('No accessible anchor ' + anchor.name);
  const part = [];
  let n = nearest;
  while (n !== current) {
    part.push(n);
    const p = parents.get(n);
    ways.push(p.way);
    n = p.u;
  }
  route.push(...part.reverse());
  current = nearest;
  const p = points.get(nearest);
  anchors.push({
    ...anchor,
    node: nearest,
    actual: [
      origin[0] - p.x / 111195,
      origin[1] - p.z / (111195 * Math.cos((origin[0] * Math.PI) / 180)),
    ],
  });
}
const routeNodes = [];
for (const node of route) {
  if (routeNodes.at(-1) === node) continue;
  if (routeNodes.at(-2) === node) routeNodes.pop();
  else routeNodes.push(node);
}
const path = routeNodes.map((id) => points.get(id));
if (path.length < 2) throw Error('Empty route');
const routeIssues = new RouteValidator().inspect(path);
if (routeIssues.some((i) => i.kind !== 'TURN_REVIEW')) throw Error(JSON.stringify(routeIssues));
const length = new Route(path).length;
console.log({ length, previous: previous.length, anchors, ways: [...new Set(ways)] });
fs.writeFileSync(
  dir + 'wawel-route.json',
  JSON.stringify({
    source: 'OSM connected outdoor pedestrian graph; building clearance filtered',
    anchors,
    points: path.map((p) => [p.x, p.z]),
    length,
    ways: [...new Set(ways)],
  }),
);
const lengths = JSON.parse(fs.readFileSync(dir + 'route-lengths.json'));
lengths[0] = length;
fs.writeFileSync(dir + 'route-lengths.json', JSON.stringify(lengths));
