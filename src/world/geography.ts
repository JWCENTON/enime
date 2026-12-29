import { Route, footprint } from '../navigation.ts';
import { WorldSpace, straightWorld } from './world-space.ts';
import { playableGroundHeight } from './terrain-height.ts';
import wawel from '../../assets/world/krakow/wawel-playable-v098.json' with { type: 'json' };
import chapters from '../../assets/world/krakow/chapter-sectors.json' with { type: 'json' };
import { TRAVEL_SPEED_METERS_PER_SECOND } from '../route-metrics.ts';
import { levelConfig } from '../config/difficulty.ts';

export const WAWEL_ORIGIN = Object.freeze({ x: -80.32, z: -54.55 });

export function geographicWorld(level: number): WorldSpace {
  if (level === 1) {
    const point = (p: number[]) => ({ x: p[0] - WAWEL_ORIGIN.x, z: p[1] - WAWEL_ORIGIN.z });
    return new WorldSpace(
      new Route(wawel.points.map(point)),
      (x, z) => playableGroundHeight(x + WAWEL_ORIGIN.x, z + WAWEL_ORIGIN.z),
      [
        ...wawel.buildings.map((b) => footprint(b.points.map(point), b.height)),
        ...wawel.walls.map((w) => footprint(w.points, w.height)),
      ],
      wawel.roadHalfWidth,
      0.12,
    );
  }
  const data = chapters[level - 1];
  if (!data) return straightWorld(levelConfig(level).length * TRAVEL_SPEED_METERS_PER_SECOND);
  const point = (p: number[]) => ({ x: p[0], z: p[1] });
  return new WorldSpace(
    new Route(data.route.map(point)),
    () => 0,
    data.buildings.map((b) => footprint(b.points.map(point), b.height)),
    5.4,
    0.04,
  );
}
