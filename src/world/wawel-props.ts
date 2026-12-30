import { Route } from '../navigation.ts';
import type { Point } from '../navigation.ts';
import playable from '../../assets/world/krakow/wawel-playable-v0981.json' with { type: 'json' };
import original from '../../assets/world/krakow/wawel-playable-v098.json' with { type: 'json' };
import { playableGroundHeight } from './terrain-height.ts';
import finalRoute from '../../assets/world/krakow/wawel-route-v0985.json' with { type: 'json' };
import { court, courtCoordinates } from './wawel-court.ts';
const origin = { x: -80.32, z: -54.55 };
const route = new Route(playable.points.map(([x, z]) => ({ x: x - origin.x, z: z - origin.z })));
export type WawelProp = (typeof playable.props)[number];
function lane(p: WawelProp) {
  const f = route.frame(p.distance);
  return (p.x - f.x) * Math.cos(f.angle) + (p.z - f.z) * Math.sin(f.angle);
}
function onGround(kind: string, distance: number, lateral: number, scale = 1): WawelProp {
  const p: Point = route.world(distance, lateral, 0);
  return {
    kind,
    x: p.x,
    z: p.z,
    y: playableGroundHeight(p.x + origin.x, p.z + origin.z) + 0.02,
    distance,
    angle: -route.frame(distance).angle,
    scaleX: scale,
    scaleY: scale,
    scaleZ: scale,
  };
}
const retained = playable.props.filter((p) => p.kind !== 'bench' || lane(p) > 0);
const trees = retained.map((p) =>
  p.kind === 'linden'
    ? { ...p, kind: p.distance % 3 < 1 ? 'linden' : p.distance % 3 < 2 ? 'maple' : 'poplar' }
    : p,
);
const planters = trees
  .filter((p) => p.kind === 'bench' && p.distance < 150)
  .map((p) => onGround('flower-trough', p.distance + 3.4, 6.6, 0.82));
const originalRoute = new Route(
  original.points.map(([x, z]) => ({ x: x - origin.x, z: z - origin.z })),
);
export const wawelPavement = new Route([
  ...playable.promenadeProfile,
  ...Array.from({ length: 24 }, (_, i) => originalRoute.at(253.5 + i * 1.5)),
]);
export const pavementHalfWidth = (distance: number) =>
  playable.roadHalfWidth +
  Math.max(0, 1 - Math.abs(distance - 260) / 14) * 0.8 -
  Math.min(1.7, Math.max(0, (distance - 272) / 16));
const towerPoint = originalRoute.world(277, 10.5, 0);
const tower = {
  ...onGround('brick-watchtower', 277, 10.5, 1.08),
  ...towerPoint,
  y: playableGroundHeight(towerPoint.x + origin.x, towerPoint.z + origin.z) + 0.02,
};
const finalRails: WawelProp[] = [];
const lastPost = trees.find((p) => p.kind === 'wisla-post');
if (lastPost) {
  const approach = new Route(
    finalRoute.points.map(([x, z]) => ({ x: x - origin.x, z: z - origin.z })),
  );
  const project = courtCoordinates(approach);
  let previous: WawelProp | undefined;
  for (let distance = lastPost.distance; distance < wawelPavement.length; distance += 2.83) {
    const p = wawelPavement.world(distance, -pavementHalfWidth(distance) - 0.22, 0);
    // Reserve the entire post footprint before placing either the post or its span.
    if (project(p).forward + 0.39 >= -court.depth / 2) break;
    const post: WawelProp = {
      ...lastPost,
      ...p,
      distance,
      y: playableGroundHeight(p.x + origin.x, p.z + origin.z) + 0.02,
    };
    if (!previous) {
      finalRails.push(post);
      previous = post;
      continue;
    }
    const dx = post.x - previous.x,
      dz = post.z - previous.z,
      len = Math.hypot(dx, dz);
    const x = (post.x + previous.x) / 2,
      z = (post.z + previous.z) / 2;
    finalRails.push(post, {
      ...post,
      kind: 'wisla-balustrade-240',
      x,
      z,
      y: playableGroundHeight(x + origin.x, z + origin.z) + 0.02,
      angle: Math.atan2(-dz, dx),
      scaleX: (len - 0.54) / 2.4,
    });
    previous = post;
  }
}
const boat = onGround('river-launch', 86, -24, 0.85);
const riverLamps = Array.from({ length: 12 }, (_, i) => onGround('lamp', 8 + i * 16.5, -4.95));
export const wawelProps: readonly WawelProp[] = Object.freeze([
  ...trees.filter((p) => p.kind !== 'wisla-post' && p.kind !== 'wisla-balustrade-240'),
  ...planters,
  ...riverLamps,
  ...finalRails,
  tower,
  { ...boat, y: 0.27 },
]);
