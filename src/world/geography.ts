import { wawelProps } from './wawel-props.ts';
import { Route, footprint } from '../navigation.ts';
import { WorldSpace, straightWorld } from './world-space.ts';
import { playableGroundHeight } from './terrain-height.ts';
import wawel from '../../assets/world/krakow/wawel-playable-v0981.json' with { type: 'json' };
import finalRoute from '../../assets/world/krakow/wawel-route-v0985.json' with { type: 'json' };
import chapters from '../../assets/world/krakow/chapter-sectors.json' with { type: 'json' };
import { TRAVEL_SPEED_METERS_PER_SECOND } from '../route-metrics.ts';
import { levelConfig } from '../config/difficulty.ts';

export const WAWEL_ORIGIN = Object.freeze({ x: -80.32, z: -54.55 });

function propFootprint(prop: (typeof wawel.props)[number]) {
  const size: Record<string, readonly [number, number, number]> = {
    lamp: [0.3, 0.3, 3.8],
    linden: [0.35, 0.35, 5.5],
    maple: [0.35, 0.35, 6],
    poplar: [0.35, 0.35, 7],
    'flower-trough': [0.95, 0.5, 0.8],
    'brick-watchtower': [3.5, 3.5, 15],
    bench: [1.05, 0.43, 1.05],
    bin: [0.35, 0.35, 1],
    'wisla-post': [0.27, 0.27, 1.05],
    'wisla-balustrade-240': [1.2 * prop.scaleX, 0.2, 1.0],
  };
  const [x, z, height] = size[prop.kind] ?? [0.3, 0.3, 1];
  return {
    ...footprint(
      [
        [-x, -z],
        [x, -z],
        [x, z],
        [-x, z],
      ].map(([a, b]) => ({
        x: prop.x + a * Math.cos(prop.angle) + b * Math.sin(prop.angle),
        z: prop.z - a * Math.sin(prop.angle) + b * Math.cos(prop.angle),
      })),
      height,
    ),
    id: `${prop.kind}:${prop.x}:${prop.z}`,
    kind: prop.kind,
    ballistic: prop.kind === 'brick-watchtower',
  };
}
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
