import fs from 'node:fs';
import { CatmullRomCurve3, Vector3 } from 'three';
import { Route, footprint, blocked } from '../../src/navigation.ts';
import { groundHeight, playableGroundHeight } from '../../src/world/terrain-height.ts';
import { RouteValidator } from '../../src/world/route-validator.ts';
const dir = 'assets/world/krakow/';
const read = (file) => JSON.parse(fs.readFileSync(dir + file));
const write = (file, value) => fs.writeFileSync(dir + file, JSON.stringify(value) + '\n');
const previous = read('wawel-route-v0985.json');
const source = read('sector.json');
const river = read('wawel-river-area.json');
const start = previous.points.at(-1),
  before = previous.points.at(-2);
const tangent = new Vector3(start[0] - before[0], 0, start[1] - before[1]).normalize();
const startVector = new Vector3(start[0], 0, start[1]);
// Keep the approved court exit tangent, then join surveyed ways 154078448 and 1173073672;
// the final curve enters mapped Plac Wielkiej Armii Napoleona (262667394).
const controls = [
  startVector,
  startVector.clone().addScaledVector(tangent, 20),
  ...[
    [-95, -57],
    [-112, -48],
    [-137, -45],
    [-159, -45],
    [-180, -40],
    [-191.9, -34.88],
    [-215.26, -19.59],
    [-229, -21],
    [-244, -34],
    [-258, -45],
  ].map(([x, z]) => new Vector3(x, 0, z)),
];
const curve = new CatmullRomCurve3(controls);
const route = new Route(
  curve.getSpacedPoints(Math.ceil(curve.getLength() / 1.25)).map((p) => ({ x: p.x, z: p.z })),
);
const near = source.buildings
  .filter((b) => b.points.some(([x, z]) => x > -350 && x < 50 && z > -230 && z < 120))
  .map((b) => {
    if (b.id !== '378540425') return b;
    // Owner-approved compression: bring the Powisle glass pavilion alongside the plaza.
    const points = [
      [187, 8.3],
      [209, 8.3],
      [209, 14.8],
      [187, 14.8],
      [187, 8.3],
    ]
      .map(([d, l]) => route.world(d, l, 0))
      .map((p) => [p.x, p.z]);
    return { ...b, points, height: 3.2, sourcePoints: b.points };
  });
const footprints = near.map((b) =>
  footprint(
    b.points.map(([x, z]) => ({ x, z })),
    b.height,
  ),
);
function inside(x, z, points) {
  let c = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i],
      b = points[j];
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
const wet = (x, z) => inside(x, z, river.outer) && !river.holes.some((p) => inside(x, z, p));
const issues = new RouteValidator().inspect(route.points, (d, prior) =>
  [-3.7, 0, 3.7].some((l) => {
    const p = route.world(d, l, 0),
      q = route.world(prior, l, 0);
    return blocked(p, 0.45, 1, footprints) || blocked(q, 0.45, 1, footprints) || wet(p.x, p.z);
  }),
);
if (issues.length) throw Error(JSON.stringify(issues));
const smooth = (a, b, t) => {
  const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const initial = playableGroundHeight(...start);
const profile = [];
for (let d = -12; d < route.length + 26; d += 1.25) {
  const p = route.at(d);
  const sample = Array.from({ length: 7 }, (_, i) => route.at(d + (i - 3) * 2)).reduce(
    (a, p) => a + groundHeight(p.x, p.z) / 7,
    0,
  );
  const ramp = initial + (1.2 - initial) * smooth(20, 65, d);
  const base = ramp + (sample - ramp) * smooth(60, 79, d);
  const y = base + (4.9 - base) * smooth(route.length - 30, route.length - 13, d);
  profile.push({ ...p, y });
}
const props = [];
const offset = { x: -80.32, z: -54.55 };
function add(kind, d, l, scaleX = 1, scaleY = scaleX, scaleZ = scaleX) {
  const p = route.world(d, l, 0);
  const bank = ['wisla-post', 'low-quay'].includes(kind);
  if (kind !== 'river-launch' && ((!bank && wet(p.x, p.z)) || blocked(p, 0.35, 1, footprints)))
    return;
  props.push({
    kind,
    x: p.x - offset.x,
    z: p.z - offset.z,
    y: 0,
    distance: d,
    angle: -route.frame(d).angle,
    scaleX,
    scaleY,
    scaleZ,
  });
}
for (let d = 31; d < route.length - 16; d += 13) {
  add('lamp', d, -5.05);
  add('lamp', d + 5, 5.7);
}
for (let d = 35; d < route.length - 24; d += 17) {
  add('bench', d, 6.0);
  add('bin', d + 2.2, 6.25);
  add('flower-trough', d + 7, 6.6, 0.8);
}
for (let d = 27; d < route.length - 17; d += 9.5) {
  const s = 0.72 + 0.35 * Math.abs(Math.sin(d * 0.8));
  add(['linden', 'maple', 'poplar'][Math.floor(d) % 3], d, 9.5 + 3 * Math.sin(d * 0.2), s, s, s);
}
for (let d = 31; d < 150; d += 5.5) {
  const n = props.length;
  add('retaining-wall', d, 11.3 + 1.3 * Math.sin(d * 0.08), 0.94, 0.72, 1);
  if (props.length > n) props.at(-1).angle += Math.PI / 2;
}
for (const d of [178, 190, 204, 217]) {
  add('lamp', d, -7.2);
  add('lamp', d, 6.8);
  add('flower-trough', d + 3, -8.7, 1);
  add('linden', d, -11, 0.85);
}
// Quay modules follow the near bank; the steel balustrade begins beyond the lower ramp.
let prev;
for (let d = 26; d < 165; d += 2.83) {
  if (d < 70) {
    const n = props.length;
    add('low-quay', d, -4.85, 0.94, 1, 1);
    if (props.length > n) props.at(-1).angle += Math.PI / 2;
    continue;
  }
  const n = props.length;
  add('wisla-post', d, -4.85);
  if (props.length === n) {
    prev = undefined;
    continue;
  }
  const post = props.at(-1);
  if (prev) {
    const dx = post.x - prev.x,
      dz = post.z - prev.z;
    props.push({
      ...post,
      kind: 'wisla-balustrade-240',
      x: (post.x + prev.x) / 2,
      z: (post.z + prev.z) / 2,
      distance: (d + prev.distance) / 2,
      angle: Math.atan2(-dz, dx),
      scaleX: (Math.hypot(dx, dz) - 0.54) / 2.4,
    });
  }
  prev = post;
}
for (const d of [69, 104, 144]) {
  for (let lane = -12; lane >= -35; lane -= 2) {
    const p = route.world(d, lane, 0);
    if (wet(p.x, p.z)) {
      add('river-launch', d, lane, 1.45, 1.08, 1.12);
      props.at(-1).angle += Math.PI / 2;
      break;
    }
  }
}
const data = {
  source: 'OSM ways 154078448,1173073672; plaza 262667394; GUGiK NMT; approved V0985 court exit',
  origin: source.origin,
  length: route.length,
  points: route.points.map((p) => [p.x, p.z]),
  profile,
  buildings: near,
  props,
};
write('aleja-v099.json', data);
const rows = read('chapter-sectors.json');
const geographic = ([x, z]) => [-z, x];
rows[1] = {
  level: 2,
  name: 'Aleja Gwiazd',
  road: 'Bulwar Czerwieński / Plac Wielkiej Armii Napoleona',
  namedMatch: true,
  origin: source.origin,
  route: data.points.map(geographic),
  buildings: near.map((b) => ({ ...b, points: b.points.map(geographic) })),
  length: route.length,
};
write('chapter-sectors.json', rows);
const lengths = read('route-lengths.json');
lengths[1] = route.length;
write('route-lengths.json', lengths);
console.log(
  'Route length',
  route.length,
  'issues',
  issues,
  'buildings',
  near.length,
  'props',
  props.length,
  'boats',
  props.filter((p) => p.kind === 'river-launch').length,
);
