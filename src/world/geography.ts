import { wawelProps } from './wawel-props.ts';
import { Route, footprint } from '../navigation.ts';
import { WorldSpace, straightWorld } from './world-space.ts';
import { playableGroundHeight } from './terrain-height.ts';
import wawel from '../../assets/world/krakow/wawel-playable-v0981.json' with { type: 'json' };
import finalRoute from '../../assets/world/krakow/wawel-route-v0985.json' with { type: 'json' };
import chapters from '../../assets/world/krakow/chapter-sectors.json' with { type: 'json' };
import { TRAVEL_SPEED_METERS_PER_SECOND } from '../route-metrics.ts';
import { levelConfig } from '../config/difficulty.ts';

import { WAWEL_ORIGIN } from './wawel-origin.ts';
import { propFootprint } from './street-prop-footprint.ts';
import { createAlejaWorld } from './aleja-geography.ts';
export { WAWEL_ORIGIN } from './wawel-origin.ts';

export function geographicWorld(level: number): WorldSpace {
  if (level === 1) {
    const point = (p: number[]) => ({ x: p[0] - WAWEL_ORIGIN.x, z: p[1] - WAWEL_ORIGIN.z });
    return new WorldSpace(
      new Route(finalRoute.points.map(point)),
      (x, z) => playableGroundHeight(x + WAWEL_ORIGIN.x, z + WAWEL_ORIGIN.z),
      [
        ...wawel.buildings.map((b) => ({
          ...footprint(b.points.map(point), b.height),
          id: String(b.id),
          kind: 'building',
        })),
        ...wawel.walls.map((w) => ({
          ...footprint(w.points, w.height),
          id: `wall:${w.x}:${w.z}`,
          kind: 'wall',
        })),
        ...wawelProps.filter((p) => p.kind !== 'river-launch').map(propFootprint),
      ],
      wawel.roadHalfWidth,
      wawel.roadRise,
      wawel.promenadeProfile,
    );
  }
  if (level === 2) return createAlejaWorld();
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
