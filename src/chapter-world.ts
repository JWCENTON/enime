import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { buildAlejaSector } from './aleja-world';
import chapterData from '../assets/world/krakow/chapter-sectors.json';
import { geographicWorld } from './world/geography';
import { applyWorldView, disposeOwnedWorld } from './rendering/world-view';
import { surfaceTexture } from './surfaces';
export const chapterSectors = chapterData;
export function* buildChapterSector(
  scene: THREE.Scene,
  level: number,
  model: (name: string) => THREE.Object3D | undefined,
  assets: ReadonlyMap<string, GLTF> = new Map(),
  textures: ReadonlyMap<string, THREE.Texture> = new Map(),
) {
  if (level === 2) return yield* buildAlejaSector(scene, model, assets, textures);
  const data = chapterData[level - 1] ?? {
    name: 'Arena treningowa NEXUS',
    buildings: [],
    route: [],
    origin: [0, 0],
  };
  const group = new THREE.Group();
  scene.add(group);
  const world = geographicWorld(level),
    route = world.route;
  const morning = level <= 5,
    damaged = level >= 6 && level <= 10;
  scene.background = new THREE.Color(morning ? 0x9ebdce : damaged ? 0x778497 : 0x687d98);
  scene.fog = new THREE.Fog(scene.background, 60, 220);
  const groundSurface = surfaceTexture('grass');
  groundSurface.map.repeat.set(400, 400);
  groundSurface.normalMap.repeat.set(400, 400);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(800, 800),
    new THREE.MeshStandardMaterial({ color: morning ? 0x677a52 : 0x43494e, ...groundSurface }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.12;
  group.add(ground);
  const masonry = new THREE.MeshStandardMaterial({
      color: morning ? 0xc1aa8d : 0x9b8d85,
      roughness: 0.88,
    }),
    roof = new THREE.MeshStandardMaterial({ color: 0x775345, roughness: 0.8 });
  const roadMat = new THREE.MeshStandardMaterial({ ...surfaceTexture('asphalt'), roughness: 0.86 }),
    pavingMat = new THREE.MeshStandardMaterial({ ...surfaceTexture('stone'), roughness: 0.9 });
  const strip = (offset: number, width: number, mat: THREE.Material, y: number) => {
    const verts: number[] = [],
      uv: number[] = [];
    const behindA = route.world(0, offset - width / 2, 20),
      behindB = route.world(0, offset + width / 2, 20),
      startA = route.world(0, offset - width / 2, 0),
      startB = route.world(0, offset + width / 2, 0);
    for (const p of [behindA, behindB, startA, startA, behindB, startB]) {
      verts.push(p.x, y, p.z);
      uv.push(p.x * 0.2, p.z * 0.2);
    }
    for (let d = 0; d < route.length; d += 2) {
      const a = route.world(d, offset - width / 2, 0),
        b = route.world(d, offset + width / 2, 0),
        c = route.world(Math.min(route.length, d + 2), offset - width / 2, 0),
        e = route.world(Math.min(route.length, d + 2), offset + width / 2, 0);
      for (const p of [a, b, c, c, b, e]) {
        verts.push(p.x, y, p.z);
        uv.push(p.x * 0.2, p.z * 0.2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    mat.side = THREE.DoubleSide;
    group.add(new THREE.Mesh(g, mat));
  };
  strip(0, 8, roadMat, 0.02);
  strip(-4.7, 1.4, pavingMat, 0.04);
  strip(4.7, 1.4, pavingMat, 0.04);
  const windows: { x: number; y: number; z: number; angle: number }[] = [];
  function* addMappedBuildings() {
    let buildingIndex = 0;
    for (const b of data.buildings) {
      if (++buildingIndex % 8 === 0) yield;
      const pts = b.points.map((p) => new THREE.Vector2(p[0], -p[1]));
      if (pts.length < 4) continue;
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), {
        depth: b.height,
        bevelEnabled: false,
      });
      const m = new THREE.Mesh(g, masonry);
      m.rotation.x = -Math.PI / 2;
      group.add(m);
      for (let i = 1; i < b.points.length; i++) {
        const a = b.points[i - 1],
          c = b.points[i],
          dx = c[0] - a[0],
          dz = c[1] - a[1],
          length = Math.hypot(dx, dz);
        if (length < 2) continue;
        for (let floor = 1; floor < Math.min(5, b.height / 3); floor++)
          for (let n = 1; n < Math.min(8, length / 2); n++) {
            const t = n / Math.ceil(length / 2);
            windows.push({
              x: a[0] + dx * t,
              y: floor * 3,
              z: a[1] + dz * t,
              angle: Math.atan2(-dx, dz),
            });
          }
      }

      const x = b.points.reduce((s, p) => s + p[0], 0) / b.points.length,
        z = b.points.reduce((s, p) => s + p[1], 0) / b.points.length;
      const w = Math.min(
          12,
          Math.max(...b.points.map((p) => p[0])) - Math.min(...b.points.map((p) => p[0])),
        ),
        d = Math.min(
          12,
          Math.max(...b.points.map((p) => p[1])) - Math.min(...b.points.map((p) => p[1])),
        );
      if (w > 2 && d > 2) {
        const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), roof);
        top.position.set(x, b.height + 0.12, z);
        group.add(top);
      }
    }
  }
  yield* addMappedBuildings();
  const cube = new THREE.BoxGeometry(1, 1, 1),
    steel = new THREE.MeshStandardMaterial({ color: 0x354854, metalness: 0.6, roughness: 0.5 }),
    cyan = new THREE.MeshBasicMaterial({ color: 0x56e5ef });
  const facade = new THREE.InstancedMesh(
    cube,
    new THREE.MeshStandardMaterial({ color: 0x263e50, metalness: 0.3, roughness: 0.4 }),
    Math.max(1, windows.length),
  );
  windows.forEach((v, i) => {
    const a = new THREE.Object3D();
    a.position.set(v.x, v.y, v.z);
    a.rotation.y = v.angle;
    a.scale.set(0.12, 1.3, 0.8);
    a.updateMatrix();
    facade.setMatrixAt(i, a.matrix);
  });
  facade.count = windows.length;
  group.add(facade);
  const props = new THREE.InstancedMesh(cube, steel, 160),
    lights = new THREE.InstancedMesh(cube, cyan, 80),
    dummy = new THREE.Object3D();
  for (let i = 0; i < 80; i++) {
    const p = route.world(Math.min(route.length, Math.floor(i / 2) * 5), i % 2 ? 5.8 : -5.8, 0);
    dummy.position.set(p.x, 1.6, p.z);
    dummy.scale.set(0.12, 3.2, 0.12);
    dummy.updateMatrix();
    props.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 3.25;
    dummy.scale.set(0.3, 0.18, 0.3);
    dummy.updateMatrix();
    lights.setMatrixAt(i, dummy.matrix);
  }
  props.count = 80;
  group.add(props, lights);
  function attachLandmarkModels() {
    // Landmark geometry is anchored to named mapped footprints, never placed on arbitrary open ground.
    for (const b of data.buildings) {
      const name = /Sukiennice/i.test(b.name)
        ? 'sukiennice'
        : /Bazylika Wniebowzięcia/i.test(b.name)
          ? 'mariacki'
          : /Brama Floriańska/i.test(b.name)
            ? 'florian-gate'
            : /Barbakan/i.test(b.name)
              ? 'barbican'
              : undefined;
      if (!name) continue;
      const landmark = model(name);
      if (!landmark) continue;
      const minX = Math.min(...b.points.map((p) => p[0])),
        maxX = Math.max(...b.points.map((p) => p[0])),
        minZ = Math.min(...b.points.map((p) => p[1])),
        maxZ = Math.max(...b.points.map((p) => p[1]));
      const box = new THREE.Box3().setFromObject(landmark),
        size = box.getSize(new THREE.Vector3()),
        center = box.getCenter(new THREE.Vector3());
      const scale = Math.min(
        (maxX - minX) / Math.max(size.x, 0.1),
        (maxZ - minZ) / Math.max(size.z, 0.1),
      );
      landmark.scale.setScalar(scale);
      landmark.position.set(
        (minX + maxX) / 2 - center.x * scale,
        -box.min.y * scale,
        (minZ + maxZ) / 2 - center.z * scale,
      );
      group.add(landmark);
    }
  }
  attachLandmarkModels();
  function addInvasionProps() {
    if (level >= 6) {
      const wreck = new THREE.InstancedMesh(
        cube,
        new THREE.MeshStandardMaterial({
          color: level >= 11 ? 0x293f58 : 0x77412e,
          metalness: 0.5,
        }),
        12,
      );
      for (let i = 0; i < 12; i++) {
        const p = route.world(Math.min(route.length, 10 + i * 8), i % 2 ? 7 : -7, 0);
        dummy.position.set(p.x, 0.4, p.z);
        dummy.rotation.set(0.15, i * 0.6, 0.1);
        dummy.scale.set(1.3, 0.8, 2.4);
        dummy.updateMatrix();
        wreck.setMatrixAt(i, dummy.matrix);
      }
      group.add(wreck);
    }
    for (let i = 0; i < 5; i++) {
      const p = route.world(Math.min(route.length - 1, 12 + i * 25), i % 2 ? 8 : -8, 0);
      const tram = level >= 11 ? model('tram') : undefined;
      if (tram) {
        tram.position.set(p.x, 0, p.z);
        tram.scale.setScalar(0.9);
        group.add(tram);
      }
    }
  }
  addInvasionProps();
  return {
    cameraBlocked(x: number, y: number, z: number, r: number) {
      return world.solid(group.worldToLocal(new THREE.Vector3(x, y, z)), r);
    },
    group,
    kind: data.name,
    route,
    update(distance: number) {
      applyWorldView(group, world, distance);
    },
    dispose(deferred = false) {
      disposeOwnedWorld(scene, group, deferred);
    },
  };
}

export function createChapterSector(
  scene: THREE.Scene,
  level: number,
  model: (name: string) => THREE.Object3D | undefined,
  assets: ReadonlyMap<string, GLTF> = new Map(),
  textures: ReadonlyMap<string, THREE.Texture> = new Map(),
) {
  const builder = buildChapterSector(scene, level, model, assets, textures);
  let step = builder.next();
  while (!step.done) step = builder.next();
  return step.value;
}
