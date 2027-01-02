import * as THREE from 'three';
import playable from '../assets/world/krakow/wawel-playable-v0981.json';
import { wawelPavement, pavementHalfWidth } from './world/wawel-props';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { buildWawelWalls } from './rendering/wawel-walls';
import { goldenLampGlows } from './rendering/golden-lamp-glows';
import { GoldenHourKit, courtFootprint } from './rendering/golden-hour-kit';
import { BoulevardKit } from './rendering/boulevard-kit';
import { DragonPresentation } from './rendering/dragon-presentation';

import { geographicWorld, WAWEL_ORIGIN } from './world/geography';
import { applyWorldView, disposeOwnedWorld } from './rendering/world-view';
import { createWawelSky } from './rendering/wawel-sky';
import { treeShadows } from './rendering/wawel-tree-shadows';
import { CampaignVegetation } from './rendering/campaign-vegetation';
import { wawelPlantLayout } from './rendering/wawel-plant-layout';
import { finishTowerFoundation, towerFoundationMaterial } from './rendering/tower-foundation';
import { wawelSurface } from './rendering/wawel-surfaces';
import { surfaceTexture } from './surfaces';
import { terrainMesh, groundHeight, riverMesh } from './wawel-terrain';
import { inspectWawelMasonry } from './diagnostics/wawel-masonry-inspection';
import detailedBuildingIds from '../assets/world/krakow/wawel-v0971-buildings.json';
import landmarkNames from '../assets/world/krakow/wawel-landmarks.json';
import sector from '../assets/world/krakow/sector.json';
type Feature = { id: string; points: number[][]; name: string; height?: number; kind?: string };
const originX = WAWEL_ORIGIN.x,
  originZ = WAWEL_ORIGIN.z;
const transform = (p: number[]) => new THREE.Vector2(p[0] - originX, -(p[1] - originZ));
export function createWawel(
  scene: THREE.Scene,
  sharedTextures?: ReadonlyMap<string, THREE.Texture>,
) {
  scene.background = new THREE.Color(0x8db5cb);
  scene.fog = new THREE.Fog(0xc3b9b0, 100, 355);
  const material = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.82 });
  const facadeSurface = wawelSurface('concrete_pavement_02', sharedTextures);
  const masonry = new THREE.MeshStandardMaterial({
      ...facadeSurface,
      color: 0xbfb1a0,
      roughness: 0.92,
    }),
    roof = material(0x803e35),
    stone = new THREE.MeshStandardMaterial({
      ...wawelSurface('brick_wall_006', sharedTextures),
      color: 0xc3a891,
      roughness: 0.92,
    }),
    waterMat = material(0x267d91);
  const pavingMat = new THREE.MeshStandardMaterial({
    ...wawelSurface('concrete_pavement_02', sharedTextures),
    color: 0xbfc9ce,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const grassMat = new THREE.MeshStandardMaterial({ ...surfaceTexture('grass'), roughness: 0.94 });
  grassMat.map!.repeat.set(110, 110);
  const group = new THREE.Group();
  scene.add(group);
  const world = geographicWorld(1),
    route = world.route;
  group.add(terrainMesh(originX, originZ, world, false, sharedTextures));
  const originalWalls = buildWawelWalls(sharedTextures);
  group.add(originalWalls);

  const river = riverMesh(originX, originZ);
  group.add(river.mesh);
  const sky = createWawelSky();
  group.add(sky);
  function polygon(feature: Feature, mat: THREE.Material, height = 0, y = 0) {
    const pts = feature.points.map(transform);
    if (pts.length < 3) return;
    const shape = new THREE.Shape(pts);
    const geo = height
      ? new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
      : new THREE.ShapeGeometry(shape);
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    const p = feature.points[0];
    m.position.y = y + groundHeight(p[0], p[1]);
    group.add(m);
    return m;
  }
  function addWaterFootprints() {
    for (const w of sector.waterways) {
      if (
        w.points.length > 3 &&
        w.points[0][0] === w.points.at(-1)![0] &&
        w.points[0][1] === w.points.at(-1)![1]
      )
        polygon(w, waterMat, 0, -0.015);
    }
  }
  addWaterFootprints();
  const boxGeo = new THREE.BoxGeometry(1, 1, 1),
    cone = new THREE.ConeGeometry(0.5, 1, 12);
  function object(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    group.add(m);
    return m;
  }
  // Preserve mapped footprints. The play corridor follows the measured pedestrian route.
  const facadeBands: {
    x: number;
    y: number;
    z: number;
    angle: number;
    length: number;
    height: number;
  }[] = [];
  const facadeDetails: { x: number; y: number; z: number; angle: number }[] = [];
  const foundation = towerFoundationMaterial(stone);
  const towerMasonry = foundation.clone();
  towerMasonry.polygonOffset = false;
  const detailed = new Set(detailedBuildingIds);
  function addTowerPlinth(b: Feature) {
    const base = groundHeight(b.points[0][0], b.points[0][1]);
    const bottom = Math.min(...b.points.map(([x, z]) => groundHeight(x, z)));
    if (base - bottom <= 0.2 || !/Baszta|Wieża/.test(b.name)) return;
    const plinth = polygon(b, foundation, base - bottom + 0.2, bottom - base - 0.2);
    if (plinth?.geometry instanceof THREE.ExtrudeGeometry) {
      plinth.name = `Foundation-${b.name}`;
      finishTowerFoundation(plinth.geometry);
    }
  }
  function addMappedBuildings() {
    for (const b of playable.buildings.filter((entry) => entry.kind !== 'boat')) {
      if (detailed.has(b.id)) {
        addTowerPlinth(b);
        continue;
      }
      const cx = b.points.reduce((a, p) => a + p[0], 0) / b.points.length - originX,
        cz = b.points.reduce((a, p) => a + p[1], 0) / b.points.length - originZ;

      const landmark = /Baszta|Katedr|Bazylika|Skarbiec/.test(b.name);
      const h = b.height;
      const hill = 0;
      // All facade and roof details must share the extrusion base on sloped terrain.
      const base = groundHeight(b.points[0][0], b.points[0][1]);
      if (!landmarkNames.includes(b.name)) polygon(b, landmark ? stone : masonry, h, hill);

      if (
        !landmarkNames.includes(b.name) &&
        route.points.some((p) => Math.hypot(p.x - cx, p.z - cz) < 55)
      ) {
        for (let i = 1; i < b.points.length; i++) {
          const a = b.points[i - 1],
            e = b.points[i],
            dx = e[0] - a[0],
            dz = e[1] - a[1],
            length = Math.hypot(dx, dz);
          if (length < 2) continue;
          facadeBands.push({
            x: (a[0] + e[0]) / 2 - originX,
            z: (a[1] + e[1]) / 2 - originZ,
            y: base,
            angle: Math.atan2(dx, dz),
            length,
            height: h,
          });
          for (let floor = 1; floor < h / 3; floor++)
            for (let n = 1; n < Math.ceil(length / 2); n++) {
              const t = n / Math.ceil(length / 2);
              facadeDetails.push({
                x: a[0] - originX + dx * t,
                y: base + floor * 3,
                z: a[1] - originZ + dz * t,
                angle: Math.atan2(dx, dz),
              });
            }
        }
      }
      if (landmark && !landmarkNames.includes(b.name)) {
        const width = Math.max(
          4,
          Math.min(
            14,
            Math.max(...b.points.map((p) => p[0])) - Math.min(...b.points.map((p) => p[0])),
          ),
        );
        object(cone, roof, cx, hill + h + base + width * 0.29, cz, width, width * 0.6, width);
      }
    }
  }
  addMappedBuildings();
  const facadeWindows = new THREE.InstancedMesh(boxGeo, material(0x324855), facadeDetails.length),
    facadeFrames = new THREE.InstancedMesh(boxGeo, material(0xc3ac90), facadeDetails.length * 4),
    windowDummy = new THREE.Object3D();
  facadeDetails.forEach((v, i) => {
    windowDummy.position.set(v.x, v.y, v.z);
    windowDummy.rotation.y = v.angle;
    windowDummy.scale.set(0.12, 1.35, 0.85);
    windowDummy.updateMatrix();
    facadeWindows.setMatrixAt(i, windowDummy.matrix);
    for (const [j, y, side] of [
      [0, -0.72, 0],
      [1, 0.72, 0],
      [2, 0, -0.49],
      [3, 0, 0.49],
    ]) {
      windowDummy.position.set(
        v.x + Math.sin(v.angle) * side,
        v.y + y,
        v.z + Math.cos(v.angle) * side,
      );
      windowDummy.scale.set(0.22, side ? 1.5 : 0.14, side ? 0.11 : 1.08);
      windowDummy.updateMatrix();
      facadeFrames.setMatrixAt(i * 4 + j, windowDummy.matrix);
    }
  });
  const bands = new THREE.InstancedMesh(boxGeo, stone, facadeBands.length * 2);
  facadeBands.forEach((v, i) => {
    windowDummy.rotation.y = v.angle;
    windowDummy.position.set(v.x, v.y + 0.7, v.z);
    windowDummy.scale.set(0.24, 1.4, v.length);
    windowDummy.updateMatrix();
    bands.setMatrixAt(i * 2, windowDummy.matrix);
    windowDummy.position.y = v.y + v.height - 0.24;
    windowDummy.scale.set(0.38, 0.22, v.length);
    windowDummy.updateMatrix();
    bands.setMatrixAt(i * 2 + 1, windowDummy.matrix);
  });
  group.add(bands);
  group.add(facadeWindows, facadeFrames);

  const pathVertices: number[] = [],
    pathUv: number[] = [],
    pathIndices: number[] = [];
  const pavement = wawelPavement;
  const inCourt = courtFootprint(world);
  const rows = Math.ceil((pavement.length + 6) / 0.4),
    columns = 6;
  function buildPathVertices() {
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= columns; j++) {
        const distance = ((pavement.length + 6) * i) / rows - 6;
        const width = pavementHalfWidth(distance);
        const p = pavement.world(distance, -width + (2 * width * j) / columns, 0);
        const terrainY = groundHeight(p.x + originX, p.z + originZ);
        pathVertices.push(p.x, terrainY + playable.roadRise + 0.04, p.z);
        pathUv.push(p.x / 4.2, p.z / 4.2);
        if (i < rows && j < columns && !inCourt(p)) {
          const a = i * (columns + 1) + j,
            b = a + columns + 1;
          pathIndices.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
  }
  buildPathVertices();
  const pathGeometry = new THREE.BufferGeometry();
  pathGeometry.setAttribute('position', new THREE.Float32BufferAttribute(pathVertices, 3));
  pathGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(pathUv, 2));
  pathGeometry.setIndex(pathIndices);
  pathGeometry.computeVertexNormals();
  pavingMat.side = THREE.DoubleSide;
  group.add(new THREE.Mesh(pathGeometry, pavingMat));
  let boulevardKit: BoulevardKit | undefined;
  let goldenKit: GoldenHourKit | undefined;
  let vegetation: CampaignVegetation | undefined;
  let dragonPresentation: DragonPresentation | undefined;
  let dragonBurning = false;
  function attachScenery(
    assets?: ReadonlyMap<string, GLTF>,
    textures?: ReadonlyMap<string, THREE.Texture>,
  ) {
    if (assets && !boulevardKit) {
      const trees = textures?.get('aleja-05-trees'),
        understory = textures?.get('aleja-05-understory');
      if (trees && understory) {
        vegetation = new CampaignVegetation([trees, understory], wawelPlantLayout(world));
        group.add(vegetation.group, treeShadows(world, vegetation.shadows));
      }
      boulevardKit = new BoulevardKit(assets);
      group.add(boulevardKit.group);
      if (assets.has('wawel02')) {
        goldenKit = new GoldenHourKit(assets, world);
        group.add(goldenKit.group, goldenLampGlows(world));
        originalWalls.visible = false;
      }
    }
  }
  return {
    group,
    cameraBlocked(x: number, y: number, z: number, r: number) {
      const p = group.worldToLocal(new THREE.Vector3(x, y, z));
      return world.solid(p, r);
    },
    kind: 'Kraków — Wawel',
    route,
    overview(camera: THREE.OrthographicCamera) {
      group.updateMatrixWorld(true);
      const center = group.localToWorld(new THREE.Vector3(-40 - originX, 0, -193 - originZ));
      const north = new THREE.Vector3(-1, 0, 0).transformDirection(group.matrixWorld);
      camera.up.copy(north);
      camera.position.set(center.x, 600, center.z);
      camera.lookAt(center);
      camera.updateMatrixWorld(true);
    },
    attachLandmarks(
      model: THREE.Object3D,
      dragon?: THREE.Object3D,
      castle?: THREE.Object3D,
      assets?: ReadonlyMap<string, GLTF>,
      textures?: ReadonlyMap<string, THREE.Texture>,
    ) {
      attachScenery(assets, textures);
      if (castle) {
        castle.traverse((node) => {
          if (!(node instanceof THREE.Mesh)) return;
          if (node.name.startsWith('Tower_foundation')) node.material = foundation;
          else if (node.name.startsWith('Tower_string_course') || node.name.startsWith('Baszta_')) {
            node.material = towerMasonry;
          }
        });
        const { pivot, translation, yaw } = playable.castle;
        castle.rotation.y = yaw;
        castle.position.set(
          pivot.x + translation.x - Math.cos(yaw) * pivot.x - Math.sin(yaw) * pivot.z,
          translation.y,
          pivot.z + translation.z + Math.sin(yaw) * pivot.x - Math.cos(yaw) * pivot.z,
        );
        group.add(castle);
        if (import.meta.env.DEV) inspectWawelMasonry(group);
        const spire = assets?.get('wawel-spire');
        const tower = playable.buildings.find((b) => b.name === 'Wieża Zygmuntowska');
        if (spire && tower) {
          const x = tower.points.reduce((sum, p) => sum + p[0], 0) / tower.points.length - originX;
          const z = tower.points.reduce((sum, p) => sum + p[1], 0) / tower.points.length - originZ;
          const roof = spire.scene.clone(true);
          roof.scale.setScalar(0.65);
          roof.position.set(x, world.ground(x, z) + 27, z);
          roof.traverse((node) => (node.userData.sharedAsset = true));
          group.add(roof);
        }
      }
      model.traverse((node) => {
        if (
          node instanceof THREE.Mesh &&
          node.name.startsWith('Bazylika') &&
          !node.name.endsWith('roof')
        )
          node.material = stone;
      });
      group.add(model);
      const idle = textures?.get('dragon-idle'),
        fire = textures?.get('dragon-fire');
      if (idle && fire) {
        dragonPresentation = new DragonPresentation(
          idle,
          fire,
          dragon,
          world.ground(playable.dragon.x, playable.dragon.z),
        );
        group.add(dragonPresentation.group);
      }
    },
    setDragonFire(active: boolean) {
      dragonBurning = active;
    },
    setVisualTime(seconds: number) {
      river.material.uniforms.time.value = seconds;
    },
    update(time: number) {
      const p = world.at(time);
      dragonPresentation?.update(p, dragonBurning);
      sky.position.set(p.x, p.y + 5, p.z);
      applyWorldView(group, world, time);
    },
    dispose(deferred = false) {
      towerMasonry.dispose();
      boulevardKit?.dispose();
      goldenKit?.dispose();
      vegetation?.dispose();
      disposeOwnedWorld(scene, group, deferred);
    },
  };
}
