import fs from 'node:fs';
import { Vector3 } from 'three';
import { geographicWorld, WAWEL_ORIGIN } from '../src/world/geography.ts';
import { campaignRegistry } from '../src/campaign/campaign-registry.ts';
import { CameraController } from '../src/rendering/camera-controller.ts';
import buildings from '../assets/world/krakow/sector.json' with { type: 'json' };
import pois from '../assets/world/krakow/wawel-poi.json' with { type: 'json' };
const world = geographicWorld(1);
const targets = buildings.buildings
  .filter((b) =>
    /Baszta Sandomierska|Baszta Złodziejska|Baszta Senatorska|Wieża Zygmuntowska|Bazylika archikatedralna/.test(
      b.name,
    ),
  )
  .map((b) => ({
    name: b.name,
    x: b.points.reduce((sum, p) => sum + p[0], 0) / b.points.length - WAWEL_ORIGIN.x,
    z: b.points.reduce((sum, p) => sum + p[1], 0) / b.points.length - WAWEL_ORIGIN.z,
    height: b.name.includes('Zygmuntowska') ? 35 : b.height,
  }));
const dragon = pois.find((p) => p.name === 'Smok Wawelski');
targets.push({
  name: dragon.name,
  x: dragon.x - WAWEL_ORIGIN.x,
  z: dragon.z - WAWEL_ORIGIN.z,
  height: 2.55,
});
const camera = new CameraController();
camera.resize(390, 844);
const result = targets.map((t) => ({
  ...t,
  ground: world.ground(t.x, t.z),
  frustumSamples: [],
  clearTopSamples: [],
}));
for (let d = 0; d <= world.route.length; d += 2) {
  const battle = {
    world,
    routeDistanceMeters: d,
    physicalHeight: 1.7,
    playerFoot: world.at(d),
    level: 1,
    sector: campaignRegistry.sector(1),
  };
  camera.prepare(battle, 2 / 2.2);
  camera.fit(battle, (x, y, z, r) => world.solid(world.fromView(d, { x, y, z }), r), 2 / 2.2);
  const eye = world.fromView(d, camera.camera.position);
  for (const t of result) {
    const point = { x: t.x, y: t.ground + t.height, z: t.z };
    const v = world.toView(d, point);
    const p = new Vector3(v.x, v.y, v.z).project(camera.camera);
    if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1) {
      t.frustumSamples.push(d);
      if (world.lineClear(eye, point)) t.clearTopSamples.push(d);
    }
  }
}
fs.mkdirSync('docs/evidence/v0.9.7.1', { recursive: true });
fs.writeFileSync(
  'docs/evidence/v0.9.7.1/landmark-audit.json',
  JSON.stringify(
    {
      routeLength: world.route.length,
      stepMeters: 2,
      measurement:
        'mapped footprint centroid at estimated top; lineClear is a terrain/building proxy, not rendered pixel visibility',
      result,
    },
    null,
    2,
  ),
);
console.table(
  result.map((t) => ({
    name: t.name,
    frustum: t.frustumSamples.length,
    clear: t.clearTopSamples.length,
    first: t.frustumSamples[0],
    last: t.frustumSamples.at(-1),
  })),
);
