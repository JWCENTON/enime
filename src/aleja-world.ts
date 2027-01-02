import courtLight from '../assets/textures/aleja-court.png?url';
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import {
  createAlejaWorld,
  alejaProps,
  alejaRoadHalfWidth,
  alejaRoadRise,
} from './world/aleja-geography';
import { WAWEL_ORIGIN } from './world/wawel-origin';
import { court } from './world/wawel-court';
import layout from '../assets/environment/golden-hour/terrace-layout.json';
import { terrainMesh, riverMesh } from './wawel-terrain';
import { wawelSurface } from './rendering/wawel-surfaces';
import { createWawelSky } from './rendering/wawel-sky';
import { BoulevardKit } from './rendering/boulevard-kit';
import { StaticModuleBatches, type ModulePlacement } from './rendering/static-module-batches';
import { createCourtSurface } from './rendering/court-surface';
import { goldenLampGlows } from './rendering/golden-lamp-glows';
import { treeShadows } from './rendering/wawel-tree-shadows';
import { applyWorldView, disposeOwnedWorld } from './rendering/world-view';
import type { WorldSpace } from './world/world-space';

const unit = new THREE.Vector3(1, 1, 1);
function smoothstep(a: number, b: number, x: number) {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/** A continuous stone surface shares the same graded terrain as simulation. */
function promenade(world: WorldSpace) {
  const positions: number[] = [],
    lighting: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const start = court.forward + court.depth / 2 - 0.38,
    end = world.route.length + 24,
    rows = Math.ceil((end - start) / 0.65),
    columns = 8;
  const shades: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const d = start + ((end - start) * i) / rows;
    const half =
      alejaRoadHalfWidth + 4.7 * smoothstep(world.route.length - 36, world.route.length - 12, d);
    for (let j = 0; j <= columns; j++) {
      // Match the flat outer border of the entry terrace, then follow the bend.
      const along = smoothstep(start + 1.1, start + 7, d);
      const lane = half * ((2 * j) / columns - 1);
      const path = world.route.world(d, lane, 0);
      const edge = world.offset(0, lane * (1 + 0.58 * (1 - along)), 0, d);
      const p = {
        x: THREE.MathUtils.lerp(edge.x, path.x, along),
        z: THREE.MathUtils.lerp(edge.z, path.z, along),
      };
      const warm = 1 - smoothstep(start, start + 6, d);
      shades.push(1 + 0.36 * warm, 1 + 0.12 * warm, 1 - 0.08 * warm);
      const rise = THREE.MathUtils.lerp(0.345, alejaRoadRise + 0.04, along);
      positions.push(p.x, world.ground(p.x, p.z) + rise - (i === 0 ? 0.025 : 0), p.z);
      uv.push(p.x / 4.2, p.z / 4.2);
      lighting.push(0.5 + (half * ((2 * j) / columns - 1)) / 20, d / 256);
      if (i < rows && j < columns) {
        const a = i * (columns + 1) + j,
          b = a + columns + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  geometry.setAttribute('uv1', new THREE.Float32BufferAttribute(lighting, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const baked = new THREE.TextureLoader().load(courtLight);
  baked.flipY = false;
  baked.channel = 1;
  baked.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshStandardMaterial({
    emissive: 0xffffff,
    emissiveMap: baked,
    emissiveIntensity: 0.84,
    ...wawelSurface('concrete_pavement_02'),
    vertexColors: true,
    color: 0xb6bdc9,
    roughness: 0.72,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  return new THREE.Mesh(geometry, material);
}
function placement(p: (typeof alejaProps)[number]): ModulePlacement {
  return {
    x: p.x,
    y: p.y,
    z: p.z,
    yaw: p.angle,
    scale: new THREE.Vector3(p.scaleX, p.scaleY, p.scaleZ),
  };
}
function entryCourt(
  world: WorldSpace,
  assets: ReadonlyMap<string, GLTF>,
  modules: StaticModuleBatches,
  group: THREE.Group,
) {
  const center = world.offset(0, 0, 0, court.forward),
    yaw = -world.route.frame(0).angle;
  const paving = createCourtSurface(assets, world, center, yaw);
  if (paving) group.add(paving);
  for (const name of ['FlagPL', 'Planter', 'StoneRail3', 'Quay3']) {
    const positions = layout
      .filter((p) => p.mesh === name)
      .map((p) => {
        const [x, y, z] = p.xyz,
          wx = center.x + Math.cos(yaw) * x + Math.sin(yaw) * z,
          wz = center.z - Math.sin(yaw) * x + Math.cos(yaw) * z;
        return {
          x: wx,
          y: world.ground(wx, wz) + y,
          z: wz,
          yaw: yaw + (p.yawDeg * Math.PI) / 180,
          scale: unit,
        };
      });
    modules.batch('plac05', name, positions);
  }
  return paving;
}
function landscape(world: WorldSpace, modules: StaticModuleBatches) {
  const shrubs: ModulePlacement[] = [];
  modules.detailBatches(
    'wawel02',
    'Wall6',
    alejaProps.filter((p) => p.kind === 'retaining-wall').map(placement),
  );
  modules.detailBatches(
    'wawel02',
    'GateTower',
    alejaProps
      .filter((p) => p.kind === 'brick-watchtower')
      .map((p) => ({ ...placement(p), scale: new THREE.Vector3(1.18, 1.08, 1.18) })),
  );
  const trees = alejaProps.filter((p) => ['linden', 'maple', 'poplar'].includes(p.kind));
  const varieties = ['Lipa', 'Klon', 'Topola', 'Kasztan'];
  const names = trees.map((p, i) =>
    p.kind === 'poplar' ? 'Topola' : p.kind === 'maple' ? 'Klon' : i % 3 === 0 ? 'Kasztan' : 'Lipa',
  );
  for (const name of varieties)
    modules.detailBatches(
      'aleja-trees',
      name,
      trees.flatMap((p, i) => {
        if (names[i] !== name) return [];
        const item = placement(p);
        item.yaw += i * 2.4;
        item.scale.multiplyScalar(0.87 + (0.16 * (i % 5)) / 4);
        return [item];
      }),
    );
  for (let d = 31; d < world.route.length - 25; d += 4.5) {
    const p = world.at(d, 7.8 + 1.2 * Math.sin(d * 0.7));
    p.y = world.ground(p.x, p.z);
    shrubs.push({ ...p, yaw: d * 0.81, scale: new THREE.Vector3(0.82, 0.74, 0.82) });
  }
  modules.batch('green04', 'Shrub', shrubs);
  modules.batch(
    'green04',
    'Groundcover',
    shrubs.filter((_, i) => i % 2 === 0),
  );
}

/** Pitched brick parapet segments stay seated on the riverbank grade. */
function parapet(world: WorldSpace) {
  const props = alejaProps.filter((p) => p.kind === 'low-quay');
  const base = new THREE.InstancedMesh(
    new THREE.BoxGeometry(2.95, 0.74, 0.43),
    new THREE.MeshStandardMaterial({
      ...wawelSurface('brick_wall_006'),
      color: 0xb67857,
      roughness: 0.9,
    }),
    props.length,
  );
  const cap = new THREE.InstancedMesh(
    new THREE.BoxGeometry(2.98, 0.14, 0.56),
    new THREE.MeshStandardMaterial({ color: 0xc2b7a4, roughness: 0.87 }),
    props.length,
  );
  const dummy = new THREE.Object3D();
  props.forEach((p, i) => {
    const along = world.forward(p.distance);
    const slope =
      (world.ground(p.x + along.x, p.z + along.z) - world.ground(p.x - along.x, p.z - along.z)) / 2;
    dummy.rotation.set(0, p.angle, Math.atan(slope), 'YXZ');
    dummy.position.set(p.x, p.y + 0.37, p.z);
    dummy.updateMatrix();
    base.setMatrixAt(i, dummy.matrix);
    dummy.position.y = p.y + 0.81;
    dummy.updateMatrix();
    cap.setMatrixAt(i, dummy.matrix);
  });
  base.computeBoundingSphere();
  cap.computeBoundingSphere();
  return [base, cap];
}

/** Offline mapped architecture plus shared riverside assets; prepared in the existing sector cache. */
export function* buildAlejaSector(
  scene: THREE.Scene,
  model: (name: string) => THREE.Object3D | undefined,
  assets: ReadonlyMap<string, GLTF>,
) {
  const world = createAlejaWorld(),
    group = new THREE.Group();
  scene.add(group);
  scene.background = new THREE.Color(0x9e9db5);
  scene.fog = new THREE.Fog(0x9ca9bd, 85, 270);
  group.add(terrainMesh(WAWEL_ORIGIN.x, WAWEL_ORIGIN.z, world, true), promenade(world));
  const river = riverMesh(WAWEL_ORIGIN.x, WAWEL_ORIGIN.z),
    sky = createWawelSky();
  group.add(river.mesh, sky);
  yield;
  for (const name of ['wawel-v09810', 'aleja-architecture-v099']) {
    const object = model(name);
    if (object) group.add(object);
  }
  const skyline = model('aleja-horizon');
  if (skyline) {
    const d = world.route.length,
      center = world.at(d);
    skyline.position.set(center.x, center.y, center.z);
    skyline.rotation.y = -world.route.frame(d).angle;
    group.add(skyline);
  }
  const boulevard = new BoulevardKit(
    assets,
    alejaProps.filter((p) =>
      [
        'lamp',
        'bench',
        'bin',
        'flower-trough',
        'wisla-post',
        'wisla-balustrade-240',
        'river-launch',
      ].includes(p.kind),
    ),
  );
  group.add(
    boulevard.group,
    goldenLampGlows(world, alejaProps, true),
    treeShadows(
      world,
      alejaProps
        .filter((p) => ['linden', 'maple', 'poplar'].includes(p.kind))
        .map((p) => ({ x: p.x, z: p.z, height: 5 * p.scaleY })),
    ),
  );
  yield;
  const modules = new StaticModuleBatches(assets, group);
  const entryPaving = entryCourt(world, assets, modules, group);
  landscape(world, modules);
  group.add(...parapet(world));
  return {
    kind: 'Aleja Gwiazd',
    group,
    route: world.route,
    cameraBlocked(x: number, y: number, z: number, r: number) {
      return world.solid(group.worldToLocal(new THREE.Vector3(x, y, z)), r);
    },
    setVisualTime(time: number) {
      river.material.uniforms.time.value = time;
    },
    update(distance: number) {
      const p = world.at(distance);
      sky.position.set(p.x, p.y + 5, p.z);
      const dusk = smoothstep(0, world.route.length, distance);
      sky.material.uniforms.blueHour.value = dusk;
      river.material.uniforms.twilight.value = dusk;
      applyWorldView(group, world, distance);
    },
    dispose(deferred = false) {
      boulevard.dispose();
      modules.dispose();
      if (entryPaving) {
        entryPaving.removeFromParent();
        entryPaving.geometry.dispose();
        (entryPaving.material as THREE.Material).dispose();
      }
      disposeOwnedWorld(scene, group, deferred);
    },
  };
}
