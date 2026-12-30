import fs from 'node:fs';
import old from '../../tests/fixtures/wawel-route-v094.json' with { type: 'json' };
import current from '../../assets/world/krakow/wawel-route.json' with { type: 'json' };
import data from '../../assets/world/krakow/sector.json' with { type: 'json' };
const root = 'artifacts/v0.9.4.1/screenshots';
fs.mkdirSync(root, { recursive: true });
const points = [...old.points, ...current.points];
const minX = Math.min(...points.map((p) => p[0])) - 30,
  maxX = Math.max(...points.map((p) => p[0])) + 30,
  minZ = Math.min(...points.map((p) => p[1])) - 30,
  maxZ = Math.max(...points.map((p) => p[1])) + 30;
const s = Math.min(900 / (maxZ - minZ), 700 / (maxX - minX));
const pixel = ([x, z]) => [(z - minZ) * s + 35, (x - minX) * s + 65];
const coords = (pts) => pts.map((p) => pixel(p).join(',')).join(' ');
const buildings = data.buildings.filter((b) =>
  b.points.some(([x, z]) => x >= minX && x <= maxX && z >= minZ && z <= maxZ),
);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="980" height="820" viewBox="0 0 980 820"><rect width="980" height="820" fill="#13263a"/><text x="24" y="32" font-family="Arial" font-size="23" fill="white">Wawel · OSM route collision review</text>${buildings.map((b) => `<polygon points="${coords(b.points)}" fill="${['295376289', '85151350'].includes(b.id) ? '#e5a152' : '#456075'}" stroke="#22394b" stroke-width="1"/>`).join('')}<polyline points="${coords(old.points)}" fill="none" stroke="#f76155" stroke-width="4"/><polyline points="${coords(current.points)}" fill="none" stroke="#5bf1dc" stroke-width="4"/>${data.buildings
  .filter((b) => ['295376289', '85151350'].includes(b.id))
  .map((b) => {
    const [x, y] = pixel(b.points[0]);
    return `<text x="${x + 4}" y="${y - 4}" font-family="Arial" font-size="14" fill="#ffda87">${b.id}</text>`;
  })
  .join(
    '',
  )}<text x="24" y="770" font-family="Arial" fill="#f76155" font-size="18">Original · ${old.length.toFixed(2)} m</text><text x="360" y="770" font-family="Arial" fill="#5bf1dc" font-size="18">Corrected outdoor route · ${current.length.toFixed(2)} m</text><text x="24" y="799" font-family="Arial" fill="#a8becd" font-size="14">© OpenStreetMap contributors · ODbL 1.0 · local projected metres</text></svg>`;
fs.writeFileSync(root + '/route-comparison.svg', svg);
