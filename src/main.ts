import * as THREE from 'three';
import {
  Ascension,
  stageNames,
  type Pilot,
  type Save,
  type LegacySave,
  type Threat,
} from './ascension';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { rewardLabels, rewardDetails } from './progression';
import { rewardModel, RewardOverlay } from './reward-display';
import { regionForLevel } from './campaign';
import { pilotModel } from './pilot-model';
import { createWawel } from './wawel';
import { createChapterSector, chapterSectors } from './chapter-world';
import { krakow } from './krakow';
import mapSource from '../assets/world/krakow/sector.json';
import { ArmorAssembly } from './armor-assembly';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WeaponAssemblySystem } from './weapon-assembly';
import './style.css';

const game = document.querySelector<HTMLElement>('#game')!;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x56b8dc);
scene.fog = new THREE.Fog(0x56b8dc, 43, 105);
const camera = new THREE.PerspectiveCamera(54, 1, 0.1, 180);
const mapCamera = new THREE.OrthographicCamera(-350, 350, 275, -275, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
const quality = localStorage.getItem('enime-quality') ?? 'MEDIUM';
const pixelCap = quality === 'LOW' ? 1 : quality === 'HIGH' ? 1.5 : quality === 'ULTRA' ? 2 : 1.25;
renderer.setPixelRatio(Math.min(devicePixelRatio, pixelCap));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
game.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xc9eaff, 0x59645b, 1.05));
const sun = new THREE.DirectionalLight(0xffe6bc, 3.5);
sun.position.set(-12, 23, 9);
scene.add(sun);
const cube = new THREE.BoxGeometry(1, 1, 1),
  sphere = new THREE.IcosahedronGeometry(0.5, 1);
let city: ReturnType<typeof createWawel> | ReturnType<typeof createChapterSector> =
  createWawel(scene);
let renderedLevel = 1;
const loader = new GLTFLoader();
const urls = import.meta.glob(
  '../assets/models/{kai,nova,kai-preview,nova-preview,kai-armor,nova-armor,kai-exo,nova-exo,kai-mech,nova-mech,kai-armor-kit,nova-armor-kit,scout-drone,scout-drone-lod1,scout-drone-lod2,heavy-drone,missile,choice-capsule,wawel-castle,smok,sukiennice,mariacki,florian-gate,barbican,tram,townhouse,watcher,relay,gatekeeper,wawel-survey,weapon-pistol,weapon-reinforced-pistol,weapon-dual-pistol,weapon-triple-pistol,weapon-smg,weapon-assault,weapon-railgun,weapon-minigun,weapon-plasma}.glb',
  { eager: true, query: '?url', import: 'default' },
) as Record<string, string>;
const assets = new Map<string, Awaited<ReturnType<GLTFLoader['loadAsync']>>>();
const el = (id: string) => document.getElementById(id)!;
const dummy = new THREE.Object3D();
const groundOffset = (x: number, z: number) =>
  'groundOffset' in city ? city.groundOffset(battle.routeDistanceMeters, x, z) : 0;
const projection = new THREE.Vector3();
const bounds = new THREE.Vector3();
let selected: Pilot = 'kai';
let saved: Save | LegacySave | undefined;
try {
  const raw = localStorage.getItem('enime-mech-v1');
  if (raw) {
    const data = JSON.parse(raw);
    if (
      (data.version === 1 || data.version === 2) &&
      data.level >= 1 &&
      data.lives >= 0 &&
      data.lives <= 3
    )
      saved = data;
  }
} catch {}
if (saved) selected = saved.pilot;
let battle = new Ascension(selected, 12345, 'HARD', saved),
  playing = false,
  paused = false,
  invulnerable = false,
  showDiagnostics = false,
  targetX = 0,
  targetY = 0,
  drag = false,
  lastX = 0,
  lastY = 0,
  previewAngle = 0;
let player: THREE.Object3D | undefined,
  mixer: THREE.AnimationMixer | undefined,
  currentModel = '',
  action: THREE.AnimationAction | undefined;
const weaponAssembly = new WeaponAssemblySystem();
const armorAssembly = new ArmorAssembly();
let priorShots = 0;
let loaded = false;
let intro = 0;
let overview = false;
let previewArmor = 0;
let lodOverride = -1;
const keys = new Set<string>();
const batched = new Map<string, { mesh: THREE.InstancedMesh; matrix: THREE.Matrix4 }[]>();
function buildBatch(name: string, capacity: number) {
  const asset = assets.get(name);
  if (!asset) return;
  asset.scene.updateMatrixWorld(true);
  const list: { mesh: THREE.InstancedMesh; matrix: THREE.Matrix4 }[] = [];
  const materials = new Map<THREE.Material, THREE.BufferGeometry[]>();
  asset.scene.traverse((o) => {
    if (o instanceof THREE.Mesh && !Array.isArray(o.material)) {
      const geometry = o.geometry.clone();
      geometry.applyMatrix4(o.matrixWorld);
      const group = materials.get(o.material) ?? [];
      group.push(geometry);
      materials.set(o.material, group);
    }
  });
  for (const [material, geometries] of materials) {
    const geometry = mergeGeometries(
      geometries.map((g) => (g.index ? g.toNonIndexed() : g)),
      false,
    );
    if (!geometry) continue;
    const m = new THREE.InstancedMesh(geometry, material, capacity);
    m.count = 0;
    m.frustumCulled = false;
    scene.add(m);
    list.push({ mesh: m, matrix: new THREE.Matrix4() });
  }
  batched.set(name, list);
}
function drawBatch(
  name: string,
  items: { x: number; y: number; z: number; scale: number; angle?: number; bank?: number }[],
) {
  for (const entry of batched.get(name) ?? []) {
    entry.mesh.count = items.length;
    items.forEach((v, i) => {
      const p = city.local(battle.routeDistanceMeters, v.x, v.z);
      dummy.position.set(p.x, v.y + groundOffset(v.x, v.z), p.z);
      dummy.scale.setScalar(v.scale);
      dummy.rotation.set(0, v.angle ?? 0, v.bank ?? 0);
      dummy.updateMatrix();
      entry.mesh.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(dummy.matrix, entry.matrix));
    });
    entry.mesh.instanceMatrix.needsUpdate = true;
  }
}
const hitboxes = new THREE.InstancedMesh(
  new THREE.SphereGeometry(1, 8, 6),
  new THREE.MeshBasicMaterial({ color: 0x7aff8d, wireframe: true }),
  450,
);
hitboxes.count = 0;
hitboxes.frustumCulled = false;
scene.add(hitboxes);
const rewardModels = new Map<number, THREE.Group>();
const rewardOverlay = new RewardOverlay(game);
const glowMaterial = new THREE.MeshBasicMaterial({ color: 0xb8ffff });
const shadowCanvas = document.createElement('canvas');
shadowCanvas.width = shadowCanvas.height = 64;
const sc = shadowCanvas.getContext('2d')!,
  gradient = sc.createRadialGradient(32, 32, 2, 32, 32, 32);
gradient.addColorStop(0, '#00000099');
gradient.addColorStop(1, '#00000000');
sc.fillStyle = gradient;
sc.fillRect(0, 0, 64, 64);
const shadows = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(shadowCanvas),
    transparent: true,
    depthWrite: false,
  }),
  421,
);
shadows.count = 0;
shadows.frustumCulled = false;
scene.add(shadows);
const boltMesh = new THREE.InstancedMesh(cube, glowMaterial, 512);
boltMesh.count = 0;
boltMesh.frustumCulled = false;
scene.add(boltMesh);
const trails = new THREE.InstancedMesh(
  cube,
  new THREE.MeshBasicMaterial({
    color: 0x28b7e9,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  }),
  512,
);
trails.count = 0;
trails.frustumCulled = false;
scene.add(trails);
const orbMesh = new THREE.InstancedMesh(
  sphere,
  new THREE.MeshBasicMaterial({ color: 0x54f0dd }),
  512,
);
orbMesh.count = 0;
orbMesh.frustumCulled = false;
scene.add(orbMesh);
const fireballs = new THREE.InstancedMesh(
  sphere,
  new THREE.MeshBasicMaterial({ color: 0xff9a34 }),
  256,
);
fireballs.count = 0;
fireballs.frustumCulled = false;
scene.add(fireballs);
const sparks = new THREE.InstancedMesh(
  cube,
  new THREE.MeshBasicMaterial({ color: 0xff9a4a }),
  1024,
);
sparks.count = 0;
sparks.frustumCulled = false;
scene.add(sparks);
const smoke = new THREE.InstancedMesh(
  sphere,
  new THREE.MeshBasicMaterial({
    color: 0x606b74,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  }),
  512,
);
smoke.count = 0;
smoke.frustumCulled = false;
scene.add(smoke);
const coreFlash = new THREE.InstancedMesh(
  sphere,
  new THREE.MeshBasicMaterial({ color: 0xfff3b0 }),
  256,
);
coreFlash.count = 0;
coreFlash.frustumCulled = false;
scene.add(coreFlash);
const shock = new THREE.InstancedMesh(
  new THREE.TorusGeometry(0.5, 0.025, 5, 16),
  new THREE.MeshBasicMaterial({
    color: 0xffce71,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  }),
  256,
);
shock.count = 0;
shock.frustumCulled = false;
scene.add(shock);
const labels = new Map<number, { sprite: THREE.Sprite; canvas: HTMLCanvasElement; hp: number }>();
function label(
  id: number,
  x: number,
  y: number,
  z: number,
  hp: number,
  max: number,
  title: string,
) {
  let v = labels.get(id);
  if (!v) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const texture = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false }));
    sprite.scale.set(1.7, 0.64, 1);
    scene.add(sprite);
    v = { sprite, canvas, hp: -1 };
    labels.set(id, v);
  }
  const p = city.local(battle.routeDistanceMeters, x, z);
  v.sprite.position.set(p.x, y + groundOffset(x, z), p.z);
  if (v.hp !== hp) {
    v.hp = hp;
    const c = v.canvas.getContext('2d')!;
    c.clearRect(0, 0, 256, 96);
    c.fillStyle = '#102536d9';
    c.fillRect(12, 5, 232, 86);
    c.textAlign = 'center';
    c.fillStyle = '#fff';
    c.font = 'bold 24px sans-serif';
    c.fillText(title, 128, 30);
    c.font = 'bold 36px sans-serif';
    c.fillText(String(Math.ceil(hp)), 128, 68);
    c.fillStyle = '#5cece7';
    c.fillRect(20, 79, 216 * Math.max(0, hp / max), 6);
    v.sprite.material.map!.needsUpdate = true;
  }
}
function setPlayer(name: string, clip: string) {
  if (currentModel === name && player) return;
  const asset = assets.get(name);
  if (!asset) return;
  if (player) scene.remove(player);
  mixer?.stopAllAction();
  player = clone(asset.scene);
  scene.add(player);
  mixer = new THREE.AnimationMixer(player);
  const animation = asset.animations.find((a) => a.name === clip) ?? asset.animations[0];
  if (animation) {
    action = mixer.clipAction(animation);
    action.play();
  }
  currentModel = name;
  weaponAssembly.attach(player);
  armorAssembly.attach(
    player,
    assets.get(name.startsWith('nova') ? 'nova-armor-kit' : 'kai-armor-kit'),
  );
}
function loadWawelLandmarks() {
  if ('attachLandmarks' in city) {
    const asset = assets.get('wawel-survey');
    if (asset) {
      const model = asset.scene.clone(true);
      model.traverse((o) => {
        o.userData.sharedAsset = true;
      });
      city.attachLandmarks(model, assets.get('smok')?.scene.clone(true));
    }
  }
}
function switchWorld(level: number) {
  if (level === renderedLevel) return;
  city.dispose();
  renderedLevel = level;
  city =
    level === 1
      ? createWawel(scene)
      : createChapterSector(scene, Math.min(15, level), (name) => {
          const asset = assets.get(name);
          if (!asset) return;
          const mesh = asset.scene.clone(true);
          mesh.traverse((o) => {
            o.userData.sharedAsset = true;
          });
          return mesh;
        });
  if (level === 1) loadWawelLandmarks();
}
function drawCampaignMap() {
  const canvas = el('map-canvas') as HTMLCanvasElement,
    c = canvas.getContext('2d')!;
  canvas.width = 320;
  canvas.height = 260;
  c.fillStyle = '#0a2638';
  c.fillRect(0, 0, 320, 260);
  const minLat = 50.05,
    maxLat = 50.115,
    minLon = 19.92,
    maxLon = 19.97;
  const point = (lat: number, lon: number) => [
    18 + ((lon - minLon) / (maxLon - minLon)) * 284,
    242 - ((lat - minLat) / (maxLat - minLat)) * 224,
  ];
  c.strokeStyle = '#235b76';
  c.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    c.beginPath();
    c.moveTo(0, i * 35);
    c.lineTo(320, i * 35);
    c.stroke();
  }
  for (const water of mapSource.waterways.filter((w) => w.name === 'Wisła')) {
    c.strokeStyle = '#287a9a';
    c.lineWidth = 5;
    c.beginPath();
    water.points.forEach((v, i) => {
      const [x, y] = point(
        mapSource.origin[0] - v[0] / 111195,
        mapSource.origin[1] - v[1] / (111195 * Math.cos((mapSource.origin[0] * Math.PI) / 180)),
      );
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
    c.stroke();
  }
  c.strokeStyle = '#54d8ee';
  c.lineWidth = 2;
  c.beginPath();
  chapterSectors.forEach((s, i) => {
    const [x, y] = point(s.origin[0], s.origin[1]);
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  });
  c.stroke();
  chapterSectors.forEach((s) => {
    const [x, y] = point(s.origin[0], s.origin[1]);
    c.fillStyle =
      s.level < battle.level ? '#69e7a5' : s.level === battle.level ? '#ffe075' : '#7893a8';
    c.beginPath();
    c.arc(x, y, s.level % 5 === 0 ? 6 : 4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#eefcff';
    c.font = '10px sans-serif';
    c.fillText(String(s.level), x + 6, y - 4);
  });
  c.fillStyle = '#b8e3f4';
  c.font = '12px sans-serif';
  c.fillText('↑ MIECHÓW / WARSZAWA', 110, 14);
}
function persist() {
  localStorage.setItem('enime-mech-v1', JSON.stringify(battle.persistent()));
}
function begin(resume: boolean) {
  battle =
    resume && saved ? new Ascension(saved.pilot, 12345, 'HARD', saved) : new Ascension(selected);
  switchWorld(battle.level);
  playing = true;
  paused = false;
  intro = resume ? 0 : 4;
  el('skip-intro').hidden = resume;
  targetX = 0;
  targetY = 0;
  currentModel = '';
  el('selection').hidden = true;
  persist();
}
el('kai').addEventListener('click', () => {
  selected = 'kai';
  previewAngle = 0;
  currentModel = '';
  el('kai').classList.add('selected');
  el('nova').classList.remove('selected');
});
el('nova').addEventListener('click', () => {
  selected = 'nova';
  previewAngle = 0;
  currentModel = '';
  el('nova').classList.add('selected');
  el('kai').classList.remove('selected');
});
el('start').addEventListener('click', () => begin(false));
el('continue').addEventListener('click', () => begin(true));
el('continue').hidden = !saved;
el('retry').addEventListener('click', () => {
  if (battle.retry()) {
    targetX = 0;
    targetY = 0;
    persist();
  } else {
    playing = false;
    el('selection').hidden = false;
    el('defeat').hidden = true;
  }
});
el('next').addEventListener('click', () => {
  if (battle.next()) {
    switchWorld(battle.level);
    targetX = battle.x;
    targetY = battle.y;
    persist();
  }
});
el('skip-intro').addEventListener('click', () => {
  intro = 0;
  el('skip-intro').hidden = true;
});
el('map').addEventListener('click', () => {
  el('campaign-map').hidden = false;
  paused = true;
  drawCampaignMap();
  el('route').textContent = krakow
    .map(
      (s) =>
        (s.level < battle.level ? '✓ ' : s.level === battle.level ? '● ' : '○ ') +
        s.level +
        ' ' +
        s.location +
        (s.boss ? ' ◆' : ''),
    )
    .join('\n');
});
el('close-map').addEventListener('click', () => {
  el('campaign-map').hidden = true;
  paused = false;
});
el('pause').addEventListener('click', () => {
  paused = !paused;
  el('pause').textContent = paused ? '▶' : 'Ⅱ';
});
window.addEventListener('keydown', (e) => {
  keys.add(e.key.toLowerCase());
  if (import.meta.env.DEV) {
    if (e.key === 'F2') {
      e.preventDefault();
      previewArmor = (previewArmor + 1) % 11;
    }
    if (e.key === 'F5') {
      e.preventDefault();
      lodOverride = lodOverride === 2 ? -1 : lodOverride + 1;
    }
    if (e.key === 'F10') {
      e.preventDefault();
      overview = !overview;
    }
    if (e.key === 'F3') {
      e.preventDefault();
      showDiagnostics = !showDiagnostics;
    }
    if (e.key === 'F4') {
      e.preventDefault();
      battle.evolve(battle.stage + 1);
    }
    if (e.key === 'F8') {
      e.preventDefault();
      battle.level = (battle.level % 15) + 1;
      battle.startLevel();
      switchWorld(battle.level);
      targetX = 0;
    }
    if (e.key === 'F6') {
      e.preventDefault();
      battle.spawnThreat('heavy');
    }
    if (e.key === 'F7') {
      e.preventDefault();
      battle.spawnThreat('missile');
    }
    if (e.key === 'F9') {
      e.preventDefault();
      invulnerable = !invulnerable;
    }
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
game.addEventListener('pointerdown', (e) => {
  if ((e.target as HTMLElement).closest('button')) return;
  drag = true;
  lastX = e.clientX;
  lastY = e.clientY;
  game.setPointerCapture(e.pointerId);
});
game.addEventListener('pointermove', (e) => {
  if (drag) {
    if (playing) {
      targetX += (e.clientX - lastX) * 0.022;
      targetY -= (e.clientY - lastY) * 0.025;
    } else previewAngle += (e.clientX - lastX) * 0.02;
    lastX = e.clientX;
    lastY = e.clientY;
  }
});
game.addEventListener('pointerup', () => (drag = false));
game.addEventListener('pointercancel', () => (drag = false));
function resize() {
  camera.aspect = game.clientWidth / game.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(game.clientWidth, game.clientHeight);
}
new ResizeObserver(resize).observe(game);
resize();
function visible(t: Threat) {
  const p = city.local(battle.routeDistanceMeters, t.x, t.z);
  projection.set(p.x, t.y + groundOffset(t.x, t.z), p.z).project(camera);
  bounds.set(p.x + 0.35, t.y + groundOffset(t.x, t.z), p.z).project(camera);
  return (
    projection.z < 1 &&
    projection.z > -1 &&
    Math.abs(projection.x) < 0.92 &&
    Math.abs(projection.y) < 0.9 &&
    (Math.abs(bounds.x - projection.x) * game.clientWidth) / 2 > 5
  );
}
let shotTestTarget: Threat | undefined,
  shotTestDistance = 0;
if (import.meta.env.DEV)
  Object.assign(window, {
    enimeShotScenario: (distance: number) => {
      battle = new Ascension(selected);
      switchWorld(1);
      battle.routeDistanceMeters = 60;
      battle.threats = [];
      battle.barriers = [];
      battle.spawnThreat('scout', -distance, 0, 1.3);
      shotTestTarget = battle.threats[0];
      shotTestDistance = distance;
      shotTestTarget.z = 2.5 - distance;
      shotTestTarget.startGap = distance;
      targetX = 0;
      targetY = 0;
      playing = true;
      intro = 0;
      paused = true;
      el('selection').hidden = true;
      return shotTestTarget.id;
    },
  });
const droneLod = new Map<number, number>();
const frameTimes: number[] = [];
let previous = performance.now(),
  accumulator = 0,
  lastLost = false;
function render(time: number) {
  const raw = (time - previous) / 1000,
    dt = Math.min(0.15, raw);
  previous = time;
  frameTimes.push(raw * 1000);
  if (frameTimes.length > 240) frameTimes.shift();
  if (!loaded) return;
  if (playing && intro > 0) {
    intro = Math.max(0, intro - dt);
    const k = 1 - intro / 4;
    camera.position.set(-80 * (1 - k), 85 * (1 - k) + 16, 45 * (1 - k) + 13);
    camera.lookAt(-48 * (1 - k), 8 * (1 - k), -95 * (1 - k) - 8 * k);
    renderer.render(scene, camera);
    if (!intro) el('skip-intro').hidden = true;
    return;
  }
  if (!playing) {
    setPlayer(selected + '-preview', 'Idle');
    if (player) {
      player.position.set(0, 0, 1.3);
      player.scale.setScalar(2.4);
      previewAngle += dt * 0.15;
      player.rotation.y = previewAngle;
      mixer?.update(dt);
      armorAssembly.update(previewArmor, 1, dt);
      weaponAssembly.update(battle.progression, 1, assets, dt, false);
    }
    camera.position.set(0, 3.8, 8.5);
    camera.lookAt(0, 1.8, 0);
    renderer.render(scene, camera);
    return;
  }
  if (keys.has('a') || keys.has('arrowleft')) targetX -= dt * 7;
  if (keys.has('d') || keys.has('arrowright')) targetX += dt * 7;
  if (keys.has('arrowup')) targetY += dt * 5;
  if (keys.has('arrowdown')) targetY -= dt * 5;
  targetX = Math.max(-3.7, Math.min(3.7, targetX));
  targetY = Math.max(0, Math.min(5, targetY));
  const size = battle.physicalHeight / 1.7;
  const cameraScale = Math.max(1, 0.48 / camera.aspect);
  camera.far = Math.max(300, size * 90);
  camera.fov = Math.min(68, 58 + Math.log2(size) * 2);
  camera.updateProjectionMatrix();
  camera.position.set(
    battle.x * 0.6,
    10 * cameraScale + battle.y + size * 0.7,
    10 * cameraScale + size * 1.7,
  );
  const ahead = city.local(battle.routeDistanceMeters, 0, -12);
  camera.lookAt(
    Math.max(-2, Math.min(2, ahead.x * 0.35)) + battle.x * 0.6,
    battle.y,
    Math.min(-8, ahead.z * 0.85 - 6),
  );
  camera.updateMatrixWorld();
  const captureRate = import.meta.env.DEV
    ? Math.max(
        1,
        Math.min(12, Number(new URLSearchParams(location.search).get('captureRate')) || 1),
      )
    : 1;
  accumulator += dt * captureRate;
  while (accumulator >= 1 / 60) {
    if (!paused) {
      if (invulnerable) battle.hp = battle.maxHp;
      battle.step(
        1 / 60,
        targetX,
        targetY,
        visible,
        (x, y, z, r) => city.blocked(battle.routeDistanceMeters, x, y, z, r),
        (p) => ({
          ...city.local(battle.routeDistanceMeters, p.x, p.z),
          y: p.y + groundOffset(p.x, p.z),
        }),
        weaponAssembly.offsets(),
        Math.min(camera.far, scene.fog instanceof THREE.Fog ? scene.fog.far : camera.far),
      );
    }
    accumulator -= 1 / 60;
  }
  setPlayer(battle.sector ? battle.pilot : pilotModel(battle.pilot, battle.stage), 'Shoot');
  let occupancy = 0;
  if (player) {
    player.position.set(battle.x, battle.y, 2.5);
    player.rotation.y = Math.PI;
    player.scale.setScalar(size);
    mixer?.update(paused ? 0 : dt);
    armorAssembly.update(
      Math.max(previewArmor, battle.progression.armorLevel, battle.stage === 2 ? 2 : 0),
      1,
      dt,
    );
    weaponAssembly.update(
      battle.progression,
      battle.level,
      assets,
      dt,
      battle.bolts.length > priorShots,
    );
    priorShots = battle.bolts.length;
    player.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(player);
    for (let attempt = 0; attempt < 5; attempt++) {
      let low = 1,
        high = -1;
      for (const x of [box.min.x, box.max.x])
        for (const y of [box.min.y, box.max.y])
          for (const z of [box.min.z, box.max.z]) {
            const p = new THREE.Vector3(x, y, z).project(camera);
            low = Math.min(low, p.y);
            high = Math.max(high, p.y);
          }
      occupancy = (high - low) / 2;
      const maximum = battle.progression.armorLevel ? 0.14 : 0.12;
      if (occupancy <= maximum && occupancy >= 0.09) break;
      const factor = occupancy > maximum ? 1.18 : 0.88;
      camera.position.y = battle.y + (camera.position.y - battle.y) * factor;
      camera.position.z *= factor;
      camera.lookAt(
        Math.max(-2, Math.min(2, ahead.x * 0.35)) + battle.x * 0.6,
        battle.y,
        Math.min(-8, ahead.z * 0.85 - 6),
      );
      camera.updateMatrixWorld();
    }
  }
  city.update(battle.routeDistanceMeters);
  for (
    let n = 0;
    n < 12 && city.cameraBlocked(camera.position.x, camera.position.y, camera.position.z, 0.35);
    n++
  ) {
    camera.position.y += 1.5;
    camera.position.z *= 0.94;
    camera.lookAt(
      Math.max(-2, Math.min(2, ahead.x * 0.35)) + battle.x * 0.6,
      battle.y,
      Math.min(-8, ahead.z * 0.85 - 6),
    );
    camera.updateMatrixWorld();
  }
  const debugTargets = showDiagnostics
    ? [
        ...battle.threats.map((t) => ({ ...t, r: t.radius })),
        ...battle.barriers.map((t) => ({ ...t, y: 1.08, r: 0.92 })),
      ]
    : [];
  hitboxes.count = debugTargets.length;
  debugTargets.forEach((t, i) => {
    const p = city.local(battle.routeDistanceMeters, t.x, t.z);
    dummy.position.set(p.x, t.y + groundOffset(t.x, t.z), p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(t.r);
    dummy.updateMatrix();
    hitboxes.setMatrixAt(i, dummy.matrix);
  });
  hitboxes.instanceMatrix.needsUpdate = true;
  const shadowItems = [
    { x: battle.x, y: battle.y, z: 2.5, r: size * 0.95 },
    ...battle.threats
      .filter((t) => t.z > -18)
      .map((t) => ({ x: t.x, y: t.y, z: t.z, r: t.radius * 2.5 })),
  ];
  shadows.count = shadowItems.length;
  shadowItems.forEach((v, i) => {
    const loc = city.local(battle.routeDistanceMeters, v.x, v.z);
    dummy.position.set(loc.x, 0.15 + groundOffset(v.x, v.z), loc.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(v.r, v.r * 0.7, 1);
    dummy.updateMatrix();
    shadows.setMatrixAt(i, dummy.matrix);
  });
  shadows.instanceMatrix.needsUpdate = true;
  const scoutGroups = [[], [], []] as {
    x: number;
    y: number;
    z: number;
    scale: number;
    angle: number;
    bank: number;
  }[][];
  const activeScout = new Set<number>();
  for (const t of battle.threats)
    if (t.kind === 'scout') {
      activeScout.add(t.id);
      const loc = city.local(battle.routeDistanceMeters, t.x, t.z);
      projection.set(loc.x, t.y + groundOffset(t.x, t.z), loc.z).project(camera);
      bounds.set(loc.x + 0.8, t.y + groundOffset(t.x, t.z), loc.z).project(camera);
      const pixels = (Math.abs(bounds.x - projection.x) * game.clientWidth) / 2;
      const prior = droneLod.get(t.id) ?? 1;
      const lod =
        lodOverride >= 0
          ? lodOverride
          : prior === 0
            ? pixels < 38
              ? 1
              : 0
            : prior === 2
              ? pixels > 25
                ? 1
                : 2
              : pixels > 45
                ? 0
                : pixels < 20
                  ? 2
                  : 1;
      droneLod.set(t.id, lod);
      scoutGroups[lod].push({
        x: t.x,
        y: t.y + 0.06 * Math.sin(time * 0.006 + t.id),
        z: t.z,
        scale: 0.72,
        angle: Math.atan2(t.vx, t.vz),
        bank: -t.vx * 0.12,
      });
    }
  for (const id of droneLod.keys()) if (!activeScout.has(id)) droneLod.delete(id);
  ['scout-drone', 'scout-drone-lod1', 'scout-drone-lod2'].forEach((name, i) =>
    drawBatch(name, scoutGroups[i]),
  );
  for (const kind of ['heavy', 'missile'] as const)
    drawBatch(
      kind === 'heavy' ? 'heavy-drone' : 'missile',
      battle.threats
        .filter((t) => t.kind === kind && !t.bossPart)
        .map((t) => ({
          x: t.x,
          y: t.y + 0.06 * Math.sin(time * 0.006 + t.id),
          z: t.z,
          scale: kind === 'missile' ? 1.5 : 1.55,
          angle: Math.atan2(t.vx, t.vz),
          bank: -t.vx * 0.12,
        })),
    );
  const activeBoss = battle.threats.filter((t) => t.bossPart);
  for (const name of ['watcher', 'relay', 'gatekeeper'])
    drawBatch(
      name,
      battle.bossName === name && activeBoss.length
        ? [
            {
              x: activeBoss.reduce((a, t) => a + t.x, 0) / activeBoss.length,
              y: activeBoss[0].y,
              z: activeBoss[0].z,
              scale: 1.55,
              bank: Math.sin(time * 0.002) * 0.07,
            },
          ]
        : [],
    );
  drawBatch(
    'choice-capsule',
    battle.barriers.filter((t) => !t.unlocked).map((t) => ({ x: t.x, y: 0, z: t.z, scale: 1 })),
  );
  const rewardActive = new Set<number>(),
    rewardCards = [];
  for (const t of battle.barriers) {
    rewardActive.add(t.id);
    let model = rewardModels.get(t.id);
    if (!model) {
      model = rewardModel(t.reward);
      rewardModels.set(t.id, model);
      scene.add(model);
    }
    const p = city.local(battle.routeDistanceMeters, t.x, t.z);
    model.position.set(p.x, 1.2 + groundOffset(t.x, t.z), p.z);
    model.rotation.y = time * 0.0015;
    model.scale.setScalar(t.unlocked ? 1.6 : 1.35);
    model.visible = true;
    if (t.z > -29 && t.z < 3.6)
      rewardCards.push({
        id: t.id,
        reward: t.reward,
        hp: t.hp,
        unlocked: t.unlocked,
        x: t.x < 0 ? game.clientWidth * 0.25 : game.clientWidth * 0.75,
        y: game.clientHeight * 0.36,
        depth: -t.z,
      });
  }
  for (const [id, model] of rewardModels)
    if (!rewardActive.has(id)) {
      scene.remove(model);
      model.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      rewardModels.delete(id);
    }
  rewardOverlay.update(rewardCards, !overview && !battle.ended && !battle.completed);
  const active = new Set<number>();
  for (const t of battle.threats)
    if (t.kind !== 'scout') {
      active.add(t.id);
      label(
        t.id,
        t.x,
        t.y + 1,
        t.z,
        t.hp,
        t.max,
        t.bossPart ? t.bossPart.toUpperCase() : t.kind === 'missile' ? 'RAKIETA' : 'TYTAN',
      );
    }
  for (const [id, v] of labels)
    if (!active.has(id)) {
      scene.remove(v.sprite);
      v.sprite.material.map?.dispose();
      v.sprite.material.dispose();
      labels.delete(id);
    }
  boltMesh.count = battle.bolts.length;
  battle.bolts.forEach((b, i) => {
    const p = city.local(battle.routeDistanceMeters, b.x, b.z);
    dummy.position.set(p.x, b.y + groundOffset(b.x, b.z), p.z);
    const next = city.local(
      battle.routeDistanceMeters,
      b.x + (b.vx ?? 0) * 0.02,
      b.z + (b.vz ?? -30) * 0.02,
    );
    dummy.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(
        next.x - p.x,
        (b.vy ?? 0) * 0.02 +
          groundOffset(b.x + (b.vx ?? 0) * 0.02, b.z + (b.vz ?? -30) * 0.02) -
          groundOffset(b.x, b.z),
        next.z - p.z,
      ).normalize(),
    );
    dummy.scale.set(0.075, 0.075, 0.65);
    dummy.updateMatrix();
    boltMesh.setMatrixAt(i, dummy.matrix);
  });
  boltMesh.instanceMatrix.needsUpdate = true;
  trails.count = Math.min(512, battle.bolts.length);
  battle.bolts.slice(0, 512).forEach((b, i) => {
    const p = city.local(battle.routeDistanceMeters, b.x, b.z + 0.48);
    dummy.position.set(p.x, b.y + groundOffset(b.x, b.z) - (b.vy ?? 0) * 0.016, p.z);
    dummy.scale.set(0.12, 0.12, 1.15);
    dummy.updateMatrix();
    trails.setMatrixAt(i, dummy.matrix);
  });
  trails.instanceMatrix.needsUpdate = true;
  orbMesh.count = Math.min(512, battle.orbs.length);
  battle.orbs.slice(0, 512).forEach((o, i) => {
    dummy.position.set(o.x, o.y, o.z);
    dummy.scale.setScalar(0.23);
    dummy.updateMatrix();
    orbMesh.setMatrixAt(i, dummy.matrix);
  });
  orbMesh.instanceMatrix.needsUpdate = true;
  const explosions = battle.bursts.filter((b) => b.size);
  fireballs.count = Math.min(256, explosions.length);
  explosions.slice(0, 256).forEach((b, i) => {
    const loc = city.local(battle.routeDistanceMeters, b.x, b.z);
    dummy.position.set(loc.x, b.y + groundOffset(b.x, b.z), loc.z);
    dummy.scale.setScalar((b.size ?? 1) * Math.sin(Math.PI * Math.min(0.99, b.age / 0.65)));
    dummy.updateMatrix();
    fireballs.setMatrixAt(i, dummy.matrix);
  });
  fireballs.instanceMatrix.needsUpdate = true;
  coreFlash.count = shock.count = Math.min(256, explosions.length);
  smoke.count = Math.min(512, explosions.length * 2);
  explosions.slice(0, 256).forEach((b, i) => {
    const k = b.age / 0.65;
    const loc = city.local(battle.routeDistanceMeters, b.x, b.z);
    dummy.position.set(loc.x, b.y + groundOffset(b.x, b.z), loc.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar((b.size ?? 1) * Math.max(0.03, 1 - k) * 0.65);
    dummy.updateMatrix();
    coreFlash.setMatrixAt(i, dummy.matrix);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.scale.setScalar((b.size ?? 1) * (0.5 + 2 * k));
    dummy.updateMatrix();
    shock.setMatrixAt(i, dummy.matrix);
  });
  for (let i = 0; i < smoke.count; i++) {
    const b = explosions[Math.floor(i / 2)];
    const loc = city.local(battle.routeDistanceMeters, b.x, b.z);
    dummy.position.set(
      loc.x + Math.sin(i) * b.age,
      b.y + groundOffset(b.x, b.z) + b.age * 1.6,
      loc.z + Math.cos(i) * b.age,
    );
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar((b.size ?? 1) * (0.3 + b.age));
    dummy.updateMatrix();
    smoke.setMatrixAt(i, dummy.matrix);
  }
  coreFlash.instanceMatrix.needsUpdate = true;
  shock.instanceMatrix.needsUpdate = true;
  smoke.instanceMatrix.needsUpdate = true;
  sparks.count = Math.min(1024, battle.bursts.length * 5);
  for (let i = 0; i < sparks.count; i++) {
    const b = battle.bursts[Math.floor(i / 5)],
      a = i * 2.4;
    const loc = city.local(battle.routeDistanceMeters, b.x, b.z);
    dummy.position.set(
      loc.x + Math.sin(a) * b.age * 3,
      b.y + groundOffset(b.x, b.z) + b.age,
      loc.z + Math.cos(a) * b.age * 3,
    );
    dummy.scale.setScalar(0.12 * Math.max(0.05, 1 - b.age / 0.65));
    dummy.updateMatrix();
    sparks.setMatrixAt(i, dummy.matrix);
  }
  sparks.instanceMatrix.needsUpdate = true;
  const bossParts = battle.threats.filter((t) => t.bossPart);
  el('boss-hud').hidden = !bossParts.length;
  el('boss-name').textContent = battle.bossName.toUpperCase();
  el('boss-health').style.width =
    (bossParts.length
      ? (100 * bossParts.reduce((a, t) => a + t.hp, 0)) / bossParts.reduce((a, t) => a + t.max, 0)
      : 0) + '%';
  el('level').textContent =
    'SEKTOR ' + battle.level + ' · ' + (battle.sector?.location ?? regionForLevel(battle.level));
  el('radio').textContent = battle.sector?.radio ?? '';
  el('radio').hidden = battle.time > 5;
  el('chapter-title').textContent =
    battle.level === 15 ? 'Kraków opuszczony · Kierunek Miechów' : 'Sektor zabezpieczony';
  el('stage').textContent = stageNames[Math.min(9, battle.stage - 1)];
  el('energy').textContent =
    battle.progression.weaponType + ' · ' + battle.progression.projectileCount + '×';
  el('upgrades').textContent =
    'PANCERZ ' +
    Math.max(previewArmor, battle.progression.armorLevel) +
    ' · DMG ' +
    battle.damage.toFixed(1) +
    ' · ' +
    battle.progression.fireRate.toFixed(2) +
    '/s · OSŁONA ' +
    Math.ceil(battle.shield);
  el('hp').style.width = (100 * battle.hp) / battle.maxHp + '%';
  el('hearts').textContent = '♥'.repeat(battle.lives) + '♡'.repeat(3 - battle.lives);
  el('progress').style.width =
    Math.min(100, (battle.routeDistanceMeters / battle.routeLengthMeters) * 100) + '%';
  el('notice').hidden = battle.transform <= 0;
  el('notice').textContent = battle.rewardNotice
    ? rewardLabels[battle.rewardNotice as keyof typeof rewardLabels] +
      ' · ' +
      rewardDetails[battle.rewardNotice as keyof typeof rewardDetails]
    : 'EWOLUCJA • ' + stageNames[Math.min(9, battle.stage - 1)];
  el('defeat').hidden = !battle.ended;
  el('retry').textContent = battle.lives ? 'Ponów sektor' : 'Nowa kampania';
  el('complete').hidden = !battle.completed;
  if (battle.ended && !lastLost) {
    persist();
    lastLost = true;
  } else if (!battle.ended) lastLost = false;
  if (overview && 'overview' in city) {
    mapCamera.left = -350;
    mapCamera.right = 350;
    mapCamera.top = 350 / camera.aspect;
    mapCamera.bottom = -350 / camera.aspect;
    mapCamera.updateProjectionMatrix();
    city.overview(mapCamera);
    const fog = scene.fog;
    scene.fog = null;
    renderer.render(scene, mapCamera);
    scene.fog = fog;
  } else renderer.render(scene, camera);
  const sorted = [...frameTimes].sort((a, b) => a - b),
    p = (n: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * n))];
  const metrics = {
    shotTest: shotTestTarget
      ? { distance: shotTestDistance, hp: shotTestTarget.hp, resolution: shotTestTarget.resolution }
      : undefined,
    armor: Math.max(previewArmor, battle.progression.armorLevel),
    armorParts: armorAssembly.visibleCount,
    assemblyReady: armorAssembly.ready,
    lod: scoutGroups.map((g) => g.length),
    distance: battle.routeDistanceMeters,
    routeLength: battle.routeLengthMeters,
    time: battle.time,
    stage: battle.stage,
    physicalHeight: battle.physicalHeight,
    occupancy,
    weapon: weaponAssembly.current,
    shots: battle.progression.projectileCount,
    pilot: battle.pilot,
    model: currentModel,
    city: city.kind,
    impacts: battle.resolutions.PLAYER_IMPACT,
    missed: battle.resolutions.MISSED_ATTACK,
    level: battle.level,
    lives: battle.lives,
    hp: battle.hp,
    enemies: battle.threats.length,
    missiles: battle.threats.filter((t) => t.kind === 'missile').length,
    models: assets.size,
    clip: action?.getClip().name,
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    p50: p(0.5),
    p95: p(0.95),
    p99: p(0.99),
    webgl: renderer.getContext().getParameter(renderer.getContext().RENDERER),
  };
  if (import.meta.env.DEV) {
    Object.assign(window, { enime: metrics });
    el('diagnostics').hidden = !showDiagnostics;
    el('diagnostics').textContent = JSON.stringify(metrics, null, 2);
  }
}
Promise.all(
  Object.entries(urls).map(async ([path, url]) => {
    assets.set(path.split('/').pop()!.replace('.glb', ''), await loader.loadAsync(url));
  }),
)
  .then(() => {
    for (const name of [
      'scout-drone',
      'scout-drone-lod1',
      'scout-drone-lod2',
      'heavy-drone',
      'missile',
      'choice-capsule',
      'watcher',
      'relay',
      'gatekeeper',
    ])
      buildBatch(name, 420);
    loadWawelLandmarks();
    loaded = true;
    el('start').removeAttribute('disabled');
    el('loading').hidden = true;
  })
  .catch((e) => {
    el('loading').textContent = String(e);
    console.error(e);
  });
renderer.setAnimationLoop(render);
