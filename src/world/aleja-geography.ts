import data from '../../assets/world/krakow/aleja-v099.json' with { type: 'json' };
import { Route, footprint, type Point } from '../navigation.ts';
import { WorldSpace } from './world-space.ts';
import { groundHeight } from './terrain-height.ts';
import { WAWEL_ORIGIN } from './wawel-origin.ts';
import { propFootprint } from './street-prop-footprint.ts';
import { spatialCellKey } from './spatial-cell-key.ts';
import { wawelProps } from './wawel-props.ts';

export const alejaRoadHalfWidth = 4.65;
export const alejaRoadRise = 0.28;
export const alejaData = data;
export const alejaPoint = ([x, z]: number[]): Point => ({
  x: x - WAWEL_ORIGIN.x,
  z: z - WAWEL_ORIGIN.z,
});
const route = new Route(data.points.map(alejaPoint));
const profile = data.profile.map((p) => ({
  x: p.x - WAWEL_ORIGIN.x,
  z: p.z - WAWEL_ORIGIN.z,
  y: p.y,
}));
const cells = new Map<number | string, number[]>();
const cellSize = 12;
const blendWidth = 14;
const cell = (n: number) => Math.floor(n / cellSize);
for (let i = 1; i < profile.length; i++) {
  const a = profile[i - 1],
    b = profile[i];
  for (
    let x = cell(Math.min(a.x, b.x) - blendWidth);
    x <= cell(Math.max(a.x, b.x) + blendWidth);
    x++
  )
    for (
      let z = cell(Math.min(a.z, b.z) - blendWidth);
      z <= cell(Math.max(a.z, b.z) + blendWidth);
      z++
    ) {
      const key = spatialCellKey(x, z),
        list = cells.get(key) ?? [];
      list.push(i);
      cells.set(key, list);
    }
}
/** Blend the offline, continuous promenade grade into measured NMT outside the playable strip. */
export function alejaGroundHeight(x: number, z: number) {
  const natural = groundHeight(x + WAWEL_ORIGIN.x, z + WAWEL_ORIGIN.z);
  let nearest = Infinity,
    height = natural;
  for (const i of cells.get(spatialCellKey(cell(x), cell(z))) ?? []) {
    const a = profile[i - 1],
      b = profile[i],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    const range = Math.hypot(x - a.x - t * dx, z - a.z - t * dz);
    if (range < nearest) {
      nearest = range;
      height = a.y + (b.y - a.y) * t;
    }
  }
  const blend = Math.max(0, Math.min(1, (blendWidth - nearest) / 4));
  return natural + (height - natural) * blend;
}
const entryTower = wawelProps.find((p) => p.kind === 'brick-watchtower');
export const alejaProps = [
  ...data.props,
  ...(entryTower ? [{ ...entryTower, distance: 25 }] : []),
].map((p) => ({
  ...p,
  y: p.kind === 'river-launch' ? 0.27 : alejaGroundHeight(p.x, p.z) + 0.02,
}));
export function createAlejaWorld() {
  return new WorldSpace(
    route,
    alejaGroundHeight,
    [
      ...data.buildings.map((b) => ({
        ...footprint(b.points.map(alejaPoint), b.height),
        id: String(b.id),
        kind: 'building',
      })),
      ...alejaProps.filter((p) => p.kind !== 'river-launch').map(propFootprint),
    ],
    alejaRoadHalfWidth,
    alejaRoadRise,
    profile,
  );
}
