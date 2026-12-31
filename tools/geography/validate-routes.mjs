import fs from 'node:fs';
import { Route, footprint } from '../../src/navigation.ts';
import { WorldSpace } from '../../src/world/world-space.ts';
import { groundHeight } from '../../src/world/terrain-height.ts';
import { geographicWorld, WAWEL_ORIGIN } from '../../src/world/geography.ts';
import { RouteValidator } from '../../src/world/route-validator.ts';
const dir = 'assets/world/krakow/';
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const argument = (flag) =>
  process.argv.includes(flag) ? process.argv[process.argv.indexOf(flag) + 1] : undefined;
const wawel = read(argument('--wawel') ?? dir + 'wawel-route-v0985.json');
const chapters = read(argument('--chapter') ?? dir + 'chapter-sectors.json');
const sector = read(dir + 'sector.json');
const validator = new RouteValidator();
const reference = [50.05, 19.93];
const global = (p, origin) => {
  const lat = origin[0] - p.z / 111195;
  const lon = origin[1] + p.x / (111195 * Math.cos((origin[0] * Math.PI) / 180));
  return {
    x: (lon - reference[1]) * 111195 * Math.cos((reference[0] * Math.PI) / 180),
    z: -(lat - reference[0]) * 111195,
  };
};
const report = [];
let end;
for (let level = 1; level <= chapters.length; level++) {
  const first = level === 1;
  const activeAleja = level === 2 && !argument('--chapter');
  const row = chapters[level - 1];
  const offset = first || activeAleja ? WAWEL_ORIGIN : { x: 0, z: 0 };
  const point = ([x, z]) => ({ x: x - offset.x, z: z - offset.z });
  const points = activeAleja
    ? geographicWorld(2).route.points
    : (first ? wawel.points : row.route).map(point);
  const world = activeAleja
    ? geographicWorld(2)
    : first && !argument('--wawel') && !argument('--chapter')
      ? geographicWorld(1)
      : new WorldSpace(
          new Route(points),
          first ? (x, z) => groundHeight(x + offset.x, z + offset.z) : () => 0,
          (first ? sector.buildings : row.buildings).map((b) =>
            footprint(b.points.map(point), b.height),
          ),
          first ? 1.45 : 5.4,
          first ? 0.12 : 0.04,
        );
  const origin = first || activeAleja ? sector.origin : row.origin;
  const translate = (p) =>
    first || activeAleja
      ? global({ x: -(p.z + offset.z), z: p.x + offset.x }, origin)
      : global(p, origin);
  const issues = validator.inspect(
    points,
    (d, prior) =>
      world.solidKind(world.at(d, 0, 0.9), 0.45) === 'BUILDING_HIT' ||
      world.sweepFootprints(world.at(prior, 0, 0.9), world.at(d, 0, 0.9), 0.45) !== Infinity,
  );
  const connection = end && validator.connection(end, translate(points[0]));
  if (connection) issues.push(connection);
  end = translate(points.at(-1));
  report.push({ level, length: world.route.length, issues });
}
fs.mkdirSync('artifacts/v0.9.6', { recursive: true });
fs.writeFileSync('artifacts/v0.9.6/route-audit.json', JSON.stringify(report, null, 2));
console.log(
  report.map((r) => ({ level: r.level, length: r.length, issues: r.issues.map((i) => i.kind) })),
);
if (
  process.argv.includes('--strict') &&
  report.some((r) => r.issues.some((i) => i.kind !== 'TURN_REVIEW'))
)
  process.exitCode = 1;
