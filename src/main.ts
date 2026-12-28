import * as THREE from 'three';
import { Ascension, type Pilot, type Save, type LegacySave, type Threat } from './ascension';
import { AssetManager } from './rendering/asset-manager';
import { WorldManager } from './rendering/world-manager';

import { chapterSectors } from './chapter-world';
import { krakow } from './krakow';
import mapSource from '../assets/world/krakow/sector.json';

import { geographicWorld } from './world/geography';
import { BatchRenderer } from './rendering/batch-renderer';
import { EntityRenderer } from './rendering/entity-renderer';
import { EffectsRenderer } from './rendering/effects-renderer';

import { SaveGameService } from './persistence/save-game-service';
import { SimulationClock } from './core/simulation-clock';
import { CameraController } from './rendering/camera-controller';
import { CharacterRenderer } from './rendering/character-renderer';
import { HUDController } from './ui/hud-controller';
import { InputController } from './input/input-controller';
import './style.css';

const game = document.querySelector<HTMLElement>('#game')!;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x56b8dc);
scene.fog = new THREE.Fog(0x56b8dc, 43, 105);
const cameraController = new CameraController();
const camera = cameraController.camera;
const mapCamera = new THREE.OrthographicCamera(-350, 350, 275, -275, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
const quality = localStorage.getItem('enime-quality') ?? 'MEDIUM';
const pixelCap = quality === 'LOW' ? 1 : quality === 'HIGH' ? 1.5 : quality === 'ULTRA' ? 2 : 1.25;
renderer.setPixelRatio(Math.min(devicePixelRatio, pixelCap));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
game.prepend(renderer.domElement);
const gl = renderer.getContext(),
  gpuInfo = gl.getExtension('WEBGL_debug_renderer_info'),
  gpuName = gl.getParameter(gpuInfo ? gpuInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
scene.add(new THREE.HemisphereLight(0xc9eaff, 0x59645b, 1.05));
const sun = new THREE.DirectionalLight(0xffe6bc, 3.5);
sun.position.set(-12, 23, 9);
scene.add(sun);
const assetManager = new AssetManager();
const worldManager = new WorldManager(scene, assetManager);
const urls = import.meta.glob(
  '../assets/models/{kai,nova,kai-preview,nova-preview,kai-armor,nova-armor,kai-exo,nova-exo,kai-mech,nova-mech,kai-armor-kit,nova-armor-kit,scout-drone,scout-drone-lod1,scout-drone-lod2,heavy-drone,missile,choice-capsule,wawel-castle,smok,sukiennice,mariacki,florian-gate,barbican,tram,townhouse,watcher,relay,gatekeeper,wawel-survey,weapon-pistol,weapon-reinforced-pistol,weapon-dual-pistol,weapon-triple-pistol,weapon-smg,weapon-assault,weapon-railgun,weapon-minigun,weapon-plasma}.glb',
  { eager: true, query: '?url', import: 'default' },
) as Record<string, string>;
const assets = assetManager.models;
const el = (id: string) => document.getElementById(id)!;

let selected: Pilot = 'kai';
const saves = new SaveGameService(localStorage);
const loadedSave = saves.load();
let saved: Save | LegacySave | undefined =
  loadedSave.status === 'valid' ? loadedSave.save : undefined;
const saveWarning =
  loadedSave.status === 'invalid'
    ? 'Zapis wymaga naprawy. Możesz świadomie rozpocząć nową kampanię.'
    : '';
if (loadedSave.status === 'invalid') console.warn('Save validation failed:', loadedSave.reason);
if (saved) selected = saved.pilot;
let battle = new Ascension(selected, 12345, 'HARD', saved, geographicWorld),
  playing = false,
  paused = false,
  invulnerable = false,
  showDiagnostics = false;
const character = new CharacterRenderer(scene, assets);
const hud = new HUDController();
const clock = new SimulationClock();
let loaded = false;
let intro = 0;
let overview = false;
let previewArmor = 0;
let lodOverride = -1;

const batchRenderer = new BatchRenderer(scene);
const entityRenderer = new EntityRenderer(scene, game, batchRenderer);
const effectsRenderer = new EffectsRenderer(scene);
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
  try {
    const checkpoint = battle.persistent();
    saves.store(checkpoint);
    saved = checkpoint;
    el('continue').hidden = checkpoint.lives === 0;
  } catch (error) {
    console.error('Save failed', error);
    el('notice').hidden = false;
    el('notice').textContent = 'Nie udało się zapisać kampanii';
  }
}
function begin(resume: boolean) {
  battle =
    resume && saved && saved.lives > 0
      ? new Ascension(saved.pilot, 12345, 'HARD', saved, geographicWorld)
      : new Ascension(selected, 12345, 'HARD', undefined, geographicWorld);
  worldManager.switch(battle.level);
  playing = true;
  paused = false;
  intro = resume ? 0 : 4;
  el('skip-intro').hidden = resume;
  input.x = 0;
  input.y = 0;

  el('selection').hidden = true;
  persist();
}
el('kai').addEventListener('click', () => {
  selected = 'kai';
  input.previewAngle = 0;

  el('kai').classList.add('selected');
  el('nova').classList.remove('selected');
});
el('nova').addEventListener('click', () => {
  selected = 'nova';
  input.previewAngle = 0;

  el('nova').classList.add('selected');
  el('kai').classList.remove('selected');
});
el('start').addEventListener('click', () => begin(false));
el('continue').addEventListener('click', () => begin(true));
el('continue').hidden = !saved || saved.lives === 0;
el('retry').addEventListener('click', () => {
  if (battle.retry()) {
    input.x = 0;
    input.y = 0;
    persist();
  } else {
    playing = false;
    el('selection').hidden = false;
    el('defeat').hidden = true;
  }
});
el('next').addEventListener('click', () => {
  if (battle.next()) {
    worldManager.switch(battle.level);
    input.x = battle.x;
    input.y = battle.y;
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
function debugKey(e: KeyboardEvent) {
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
      worldManager.switch(battle.level);
      input.x = 0;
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
}
const input = new InputController(game, () => playing, debugKey);
function resize() {
  cameraController.resize(game.clientWidth, game.clientHeight);
  renderer.setSize(game.clientWidth, game.clientHeight);
}
new ResizeObserver(resize).observe(game);
resize();
function visible(t: Threat) {
  return entityRenderer.visible(battle, t, camera);
}
let shotTestTarget: Threat | undefined,
  shotTestDistance = 0;
if (import.meta.env.DEV)
  Object.assign(window, {
    enimeShotScenario: (distance: number) => {
      battle = new Ascension(selected, 12345, 'HARD', undefined, geographicWorld);
      worldManager.switch(1);
      battle.routeDistanceMeters = 60;
      battle.threats = [];
      battle.barriers = [];
      battle.spawnThreat('scout', -distance, 0, 1.3);
      shotTestTarget = battle.threats[0];
      shotTestDistance = distance;
      Object.assign(
        shotTestTarget,
        battle.world.offset(battle.routeDistanceMeters, 0, 1.3, distance),
      );
      shotTestTarget.startGap = distance;
      battle.aim.reset(battle.forward);
      input.x = 0;
      input.y = 0;
      playing = true;
      intro = 0;
      paused = true;
      el('selection').hidden = true;
      return shotTestTarget.id;
    },
    enimeTerrainScenario: (distance: number) => {
      battle = new Ascension(selected, 12345, 'HARD', undefined, geographicWorld);
      worldManager.switch(1);
      battle.routeDistanceMeters = distance;
      battle.threats = [];
      battle.barriers = [];
      for (const [lane, height] of [
        [-2, 1.3],
        [2, 5],
      ]) {
        const t = battle.spawnThreat('scout', -18, lane, height);
        if (t) Object.assign(t, battle.world.offset(distance, lane, height, 7));
      }
      input.x = 0;
      input.y = 0;
      playing = true;
      intro = 0;
      paused = true;
      el('selection').hidden = true;
    },
  });

let lastLost = false,
  lastComplete = false;
const captureRate = import.meta.env.DEV
  ? Math.max(1, Math.min(12, Number(new URLSearchParams(location.search).get('captureRate')) || 1))
  : 1;
function render(time: number) {
  const dt = clock.frame(time);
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
    input.previewAngle += dt * 0.15;
    character.preview(selected, battle, input.previewAngle, previewArmor, dt);
    cameraController.preview();
    renderer.render(scene, camera);
    return;
  }
  input.advance(dt);
  cameraController.prepare(battle);
  clock.advance(dt, captureRate, !paused, (seconds) => {
    if (invulnerable) battle.hp = battle.maxHp;
    battle.step(seconds, input.x, input.y, visible);
  });
  worldManager.current.update(battle.routeDistanceMeters);
  cameraController.prepare(battle);
  character.update(battle, previewArmor, dt, paused);
  const occupancy = cameraController.fit(battle, character.player, (x, y, z, r) =>
    worldManager.current.cameraBlocked(x, y, z, r),
  );
  const lodCounts = entityRenderer.update(
    battle,
    camera,
    time,
    lodOverride,
    showDiagnostics,
    overview,
  );
  effectsRenderer.update(battle, showDiagnostics);
  hud.update(battle, previewArmor);
  if (battle.ended && !lastLost) {
    persist();
    lastLost = true;
  } else if (!battle.ended) lastLost = false;
  if (battle.completed && !lastComplete) {
    persist();
    lastComplete = true;
  } else if (!battle.completed) lastComplete = false;
  if (overview && 'overview' in worldManager.current) {
    mapCamera.left = -350;
    mapCamera.right = 350;
    mapCamera.top = 350 / camera.aspect;
    mapCamera.bottom = -350 / camera.aspect;
    mapCamera.updateProjectionMatrix();
    worldManager.current.overview(mapCamera);
    const fog = scene.fog;
    scene.fog = null;
    renderer.render(scene, mapCamera);
    scene.fog = fog;
  } else renderer.render(scene, camera);
  if (import.meta.env.DEV) {
    const timing = clock.percentiles();
    const metrics = {
      shotTest: shotTestTarget
        ? {
            distance: shotTestDistance,
            hp: shotTestTarget.hp,
            resolution: shotTestTarget.resolution,
          }
        : undefined,
      armor: Math.max(previewArmor, battle.progression.armorLevel),
      armorParts: character.armorParts,
      assemblyReady: character.ready,
      lod: lodCounts,
      distance: battle.routeDistanceMeters,
      routeLength: battle.routeLengthMeters,
      time: battle.time,
      stage: battle.stage,
      physicalHeight: battle.physicalHeight,
      occupancy,
      weapon: character.weaponName,
      shots: battle.progression.projectileCount,
      pilot: battle.pilot,
      model: character.model,
      city: worldManager.current.kind,
      impacts: battle.resolutions.PLAYER_IMPACT,
      missed: battle.resolutions.MISSED_ATTACK,
      level: battle.level,
      lives: battle.lives,
      hp: battle.hp,
      enemies: battle.threats.length,
      missiles: battle.threats.filter((t) => t.kind === 'missile').length,
      models: assets.size,
      clip: character.clip,
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      p50: timing.p50,
      p95: timing.p95,
      p99: timing.p99,
      webgl: gpuName,
      projectiles: battle.bolts.length,
      aimTarget: battle.aim.selectedTarget,
      worldPosition: battle.playerFoot,
    };
    Object.assign(window, { enime: metrics });
    el('diagnostics').hidden = !showDiagnostics;
    if (showDiagnostics)
      el('diagnostics').textContent =
        `${metrics.webgl}\n${metrics.distance.toFixed(1)} m | ${metrics.enemies} drones | ${metrics.projectiles} bolts\n${timing.p50.toFixed(1)}/${timing.p95.toFixed(1)}/${timing.p99.toFixed(1)} ms | ${metrics.drawCalls} calls`;
  }
}
assetManager
  .load(urls)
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
    ]) {
      const asset = assets.get(name);
      if (asset) batchRenderer.add(name, asset, 420);
    }
    worldManager.attachLandmarks();
    loaded = true;
    el('start').removeAttribute('disabled');
    el('loading').hidden = !saveWarning;
    if (saveWarning) el('loading').textContent = saveWarning;
  })
  .catch((e) => {
    el('loading').textContent = String(e);
    console.error(e);
  });
renderer.setAnimationLoop(render);
