import playable from '../../assets/world/krakow/wawel-playable-v0981.json' with { type: 'json' };
import pois from '../../assets/world/krakow/wawel-poi.json' with { type: 'json' };
import terrace from '../../assets/environment/golden-hour/terrace-layout.json' with { type: 'json' };
import { wawelProps } from '../world/wawel-props.ts';
import { WAWEL_ORIGIN } from '../world/wawel-origin.ts';
import { court, courtCoordinates } from '../world/wawel-court.ts';
import type { WorldSpace } from '../world/world-space';
import type { Plant05 } from './vegetation-05';

/** Existing Wawel prop and POI locations, with the shared campaign vegetation palette. */
export function wawelPlantLayout(world: WorldSpace): Plant05[] {
  const plants: Plant05[] = [];
  const route = world.route;
  const samples = Array.from({ length: Math.ceil(route.length / 5) + 1 }, (_, i) => ({
    d: Math.min(route.length, i * 5),
    ...route.at(Math.min(route.length, i * 5)),
  }));
  const project = courtCoordinates(route);
  const clear = (x: number, y: number, z: number, r: number) => {
    const p = { x, y, z };
    const f = project(p);
    return (
      !(
        Math.abs(f.lateral) < court.width / 2 + 1.5 && Math.abs(f.forward) < court.depth / 2 + 1.5
      ) && world.sweepFootprints(p, p, r, true) === Infinity
    );
  };
  const yaw = (d: number, x: number, z: number) => {
    const a = route.at(d - 25);
    return Math.atan2(a.x - x, a.z - z);
  };
  const props = wawelProps.filter((p) => ['linden', 'maple', 'poplar'].includes(p.kind));
  for (const p of props) {
    const id = p.kind === 'linden' ? 'lipa' : p.kind === 'maple' ? 'klon' : 'topola';
    plants.push({
      ...p,
      id,
      height: (p.kind === 'poplar' ? 7.62 : p.kind === 'maple' ? 4.96 : 5.97) * p.scaleY,
      yaw: yaw(p.distance, p.x, p.z),
      tint: 0xe9e0ca,
    });
  }
  addPoi(plants, world, samples, props, clear, yaw);
  for (let d = 12, i = 0; d < 250; d += 5.5, i++) {
    if (d > 202 && d < 226) continue;
    const p = world.at(d, 7.2 + 1.8 * Math.sin(d * 0.9));
    p.y = world.ground(p.x, p.z);
    if (!clear(p.x, p.y, p.z, 0.7)) continue;
    const id = ['tawula', 'bukszpan', 'berberys', 'kostrzewa', 'rozplenica', 'trawa'][i % 6];
    const angle = yaw(d, p.x, p.z);
    plants.push(
      { ...p, id, height: 0.65, yaw: angle, tint: 0xe9e0ca },
      { ...p, id, height: 0.55, yaw: angle + 1.1, tint: 0xe9e0ca },
    );
  }
  for (const [lane, forward, size] of [
    [5.8, 24, 0.62],
    [8.4, 30, 0.82],
    [4.1, 35, 0.55],
  ]) {
    const p = world.offset(route.length, lane, 0, forward);
    p.y = world.ground(p.x, p.z);
    if (p.y > 0.8 && clear(p.x, p.y, p.z, size))
      plants.push({
        ...p,
        id: 'kasztanowiec',
        height: 6.36 * size,
        yaw: yaw(route.length, p.x, p.z),
        tint: 0xe9e0ca,
      });
  }
  addFlowers(plants, world, yaw);
  addIvy(plants, world, samples);
  return plants;
}

function addPoi(
  plants: Plant05[],
  world: WorldSpace,
  samples: { d: number; x: number; z: number }[],
  props: typeof wawelProps,
  clear: (x: number, y: number, z: number, r: number) => boolean,
  yaw: (d: number, x: number, z: number) => number,
) {
  for (const p of pois) {
    if (p.kind !== 'tree') continue;
    const x = p.x - WAWEL_ORIGIN.x,
      z = p.z - WAWEL_ORIGIN.z,
      y = world.ground(x, z);
    if (
      props.some((q) => Math.hypot(q.x - x, q.z - z) < 0.1) ||
      Math.hypot(playable.dragon.x - x, playable.dragon.z - z) < 5
    )
      continue;
    let nearest = samples[0],
      distance = Infinity;
    for (const s of samples) {
      const gap = Math.hypot(x - s.x, z - s.z);
      if (gap < distance) {
        distance = gap;
        nearest = s;
      }
    }
    const height = 4.7 + Math.abs(Math.sin(p.x * 7 + p.z)) * 4;
    if (distance < 6 || distance > 125 || !clear(x, y, z, height * 0.4)) continue;
    const id = ['lipa', 'brzoza', 'dab', 'grab'][
      Math.floor(Math.abs(Math.sin(p.x * 12.7 + p.z * 4.3)) * 4)
    ];
    plants.push({ x, y, z, id, height, yaw: yaw(nearest.d, x, z), tint: 0xe9e0ca });
  }
}

function addFlowers(
  plants: Plant05[],
  world: WorldSpace,
  yaw: (d: number, x: number, z: number) => number,
) {
  const route = world.route;
  for (const p of wawelProps.filter((p) => p.kind === 'flower-trough'))
    for (const offset of [-0.48, 0.48]) {
      const x = p.x + Math.cos(p.angle) * offset * p.scaleX,
        z = p.z - Math.sin(p.angle) * offset * p.scaleX;
      plants.push({
        x,
        y: p.y + 0.65 * p.scaleY,
        z,
        id: offset < 0 ? 'pelargonia' : 'margerytki',
        height: 0.38,
        yaw: yaw(p.distance, x, z),
        tint: 0xe9e0ca,
      });
    }
  const c = world.offset(route.length, 0, 0, court.forward),
    angle = -route.frame(route.length).angle;
  for (const p of terrace.filter((p) => p.mesh === 'Planter')) {
    const [x, y, z] = p.xyz,
      wx = c.x + Math.cos(angle) * x + Math.sin(angle) * z,
      wz = c.z - Math.sin(angle) * x + Math.cos(angle) * z;
    plants.push({
      x: wx,
      y: world.ground(wx, wz) + y + 0.65,
      z: wz,
      id: 'margerytki',
      height: 0.45,
      yaw: yaw(route.length, wx, wz),
      tint: 0xe9e0ca,
    });
  }
}

function addIvy(
  plants: Plant05[],
  world: WorldSpace,
  samples: { d: number; x: number; z: number }[],
) {
  playable.walls.forEach((wall, i) => {
    if (i % 3 !== 0 || wall.length < 3) return;
    const near = samples.reduce(
      (best, p) =>
        Math.hypot(p.x - wall.x, p.z - wall.z) < Math.hypot(best.x - wall.x, best.z - wall.z)
          ? p
          : best,
      samples[0],
    );
    if (Math.hypot(near.x - wall.x, near.z - wall.z) > 24) return;
    const yaw = wall.angle + Math.PI / 2,
      nx = Math.sin(yaw),
      nz = Math.cos(yaw);
    const sign = Math.sign((near.x - wall.x) * nx + (near.z - wall.z) * nz);
    const x = wall.x + nx * 0.59 * sign,
      z = wall.z + nz * 0.59 * sign;
    if (world.ground(x, z) > wall.y + wall.height - 1) return;
    plants.push({
      x,
      y: wall.y + wall.height - 0.15,
      z,
      id: 'bluszcz-zwis',
      height: Math.min(1.7, wall.height * 0.55),
      yaw: yaw + (sign < 0 ? Math.PI : 0),
      tint: 0xe9e0ca,
    });
  });
}
