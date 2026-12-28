import { Route, footprint } from '../navigation.ts';
import { WorldSpace, straightWorld } from './world-space.ts';
import { groundHeight } from './terrain-height.ts';
import wawel from '../../assets/world/krakow/wawel-route.json' with { type: 'json' };
import sector from '../../assets/world/krakow/sector.json' with { type: 'json' };
import chapters from '../../assets/world/krakow/chapter-sectors.json' with { type: 'json' };
import { routeLengthMeters } from '../route-metrics.ts';

export const WAWEL_ORIGIN = Object.freeze({ x: -80.32, z: -54.55 });

export function geographicWorld(level: number): WorldSpace {
  if (level === 1) {
    const point = (p: number[]) => ({ x: p[0] - WAWEL_ORIGIN.x, z: p[1] - WAWEL_ORIGIN.z });
    return new WorldSpace(
      new Route(wawel.points.map(point)),
      (x, z) => groundHeight(x + WAWEL_ORIGIN.x, z + WAWEL_ORIGIN.z),
      sector.buildings.map((b) => footprint(b.points.map(point), b.height)),
      1.45,
      0.12,
    );
  }
  const data = chapters[Math.min(chapters.length - 1, level - 1)];
  if (!data) return straightWorld(routeLengthMeters(level));
  const point = (p: number[]) => ({ x: p[0], z: p[1] });
  return new WorldSpace(
    new Route(data.route.map(point)),
    () => 0,
    data.buildings.map((b) => footprint(b.points.map(point), b.height)),
    5.4,
    0.04,
  );
}
