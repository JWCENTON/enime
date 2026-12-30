import fs from 'node:fs';
import { Route } from '../../src/navigation.ts';
import { geographicWorld, WAWEL_ORIGIN } from '../../src/world/geography.ts';
import source from '../../assets/world/krakow/wawel-route.json' with { type: 'json' };
import survey from '../../assets/world/krakow/sector.json' with { type: 'json' };
import river from '../../assets/world/krakow/wawel-river-area.json' with { type: 'json' };
import playable from '../../assets/world/krakow/wawel-playable-v098.json' with { type: 'json' };
import pois from '../../assets/world/krakow/wawel-poi.json' with { type: 'json' };
const root = 'artifacts/v0.9.8';
fs.mkdirSync(root, { recursive: true });
const w = geographicWorld(1);
const oldLength = new Route(source.points.map(([x, z]) => ({ x, z }))).length;
const p0 = pois.find((p) => p.name === 'Smok Wawelski');
const project = (p) => [p[0] + 300, p[1] + 370];
const line = (points) => points.map((p) => project(p).join(',')).join(' ');
const markers = [
  { label: 'Start · Dżok', distance: 0 },
  { label: 'Bulwar · 100 m', distance: 100 },
  { label: 'Smok · atak', distance: playable.distanceMapping['219'] },
  { label: 'Podzamcze', distance: w.route.length },
];
const panel = (title, points, buildings, offset, dragon) => {
  const structures = buildings
    .map(
      (b) =>
        `<polygon points="${line(b.points)}" fill="#98735a" stroke="#463d35" stroke-width=".6"/>`,
    )
    .join('');
  const route = `<polyline points="${line(points)}" fill="none" stroke="#ffe76c" stroke-width="3"/>`;
  const [x, y] = project(dragon);
  return `<g transform="translate(${offset} 45)"><rect width="570" height="435" rx="8" fill="#345b40"/><svg width="570" height="435" viewBox="0 0 570 435"><polygon points="${line(river.outer)}" fill="#286d99"/>${structures}${route}<circle cx="${x}" cy="${y}" r="5" fill="#ff7839"/><text x="${x + 8}" y="${y}" fill="white" font-size="12">Smok</text></svg><text x="8" y="-13" fill="#eaffff" font-size="18">${title}</text></g>`;
};
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1180" height="510" viewBox="0 0 1180 510"><rect width="1180" height="510" fill="#101c29"/>${panel('OSM surveyed route · ' + oldLength.toFixed(2) + ' m', source.points, survey.buildings, 10, [p0.x, p0.z])}${panel('Playable route · ' + w.route.length.toFixed(2) + ' m', playable.points, playable.buildings, 600, [playable.dragon.x + WAWEL_ORIGIN.x, playable.dragon.z + WAWEL_ORIGIN.z])}<text x="12" y="500" fill="#ccc" font-size="12">Yellow: route · brown: buildings · blue: river · orange: landmark · source OpenStreetMap / GUGiK</text></svg>`;
fs.writeFileSync(root + '/route-comparison.svg', svg);
const result = markers.map((m) => ({
  label: m.label,
  distance: m.distance,
  player: w.at(m.distance),
  ...(m.label.includes('Smok') ? { landmark: playable.dragon } : {}),
}));
fs.writeFileSync('docs/evidence/v0.9.8/landmark-positions.json', JSON.stringify(result, null, 2));
