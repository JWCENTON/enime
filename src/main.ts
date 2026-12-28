import { installDeveloperScenarios } from './diagnostics/developer-scenarios';
import * as THREE from 'three';
import { Ascension, type Pilot, type Save, type LegacySave, type Threat } from './ascension';
import { AssetManager } from './rendering/asset-manager';
import { WorldManager } from './rendering/world-manager';

import { campaignRegistry } from './campaign/campaign-registry';

import { geographicWorld } from './world/geography';
import { BatchRenderer } from './rendering/batch-renderer';
import { EntityRenderer } from './rendering/entity-renderer';
import { EffectsRenderer } from './rendering/effects-renderer';

import { SaveGameService } from './persistence/save-game-service';
import { GameSessionController } from './core/game-session-controller';
import { SimulationClock } from './core/simulation-clock';
import { CameraController } from './rendering/camera-controller';
import { CharacterRenderer } from './rendering/character-renderer';
import { CampaignMapController } from './ui/campaign-map-controller';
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
  '../assets/models/{kai,nova,kai-preview,nova-preview,kai-armor,nova-armor,kai-exo,nova-exo,kai-mech,nova-mech,kai-armor-kit,nova-armor-kit,scout-drone,scout-drone-lod1,scout-drone-lod2,heavy-drone,drone-flanker,drone-kamikaze,drone-hunter,drone-shield,drone-sniper,drone-carrier,drone-elite,missile,choice-capsule,wawel-castle,smok,sukiennice,mariacki,florian-gate,barbican,tram,townhouse,watcher,relay,gatekeeper,wawel-survey,weapon-pistol,weapon-reinforced-pistol,weapon-dual-pistol,weapon-triple-pistol,weapon-smg,weapon-assault,weapon-railgun,weapon-minigun,weapon-plasma}.glb',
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
  invulnerable = false,
  showDiagnostics = false;
const session = new GameSessionController();
const character = new CharacterRenderer(scene, assets);
const hud = new HUDController();
const clock = new SimulationClock();
let loaded = false;
let intro = 0;
let overview = false;
let previewArmor = 0;
let lodOverride = -1;

const batchRenderer = new BatchRenderer(scene);
const entityRenderer = new EntityRenderer(scene, game, batchRenderer, assets);
const effectsRenderer = new EffectsRenderer(scene);
const campaignMap = new CampaignMapController(el('map-canvas') as HTMLCanvasElement, el('route'));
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
  if (resume) session.start();
  else session.ready();
  intro = resume ? 0 : 4;
  el('skip-intro').hidden = resume;
  input.x = 0;
  input.y = 0;

  el('selection').hidden = true;
  persist();
}
el('kai').addEventListener('click', () => {
  selected = 'kai';
  session.select();
  input.previewAngle = 0;

  el('kai').classList.add('selected');
  el('nova').classList.remove('selected');
});
el('nova').addEventListener('click', () => {
  selected = 'nova';
  session.select();
  input.previewAngle = 0;

  el('nova').classList.add('selected');
  el('kai').classList.remove('selected');
});
el('start').addEventListener('click', () => begin(false));
el('continue').addEventListener('click', () => begin(true));
el('continue').hidden = !saved || saved.lives === 0;
el('retry').addEventListener('click', () => {
  if (battle.retry()) {
    session.start();
    input.x = 0;
    input.y = 0;
    persist();
  } else {
    session.menu();
    el('selection').hidden = false;
    el('defeat').hidden = true;
  }
});
let nextRequested = false;
function advanceSector() {
  if (
    battle.completed &&
    battle.level < campaignRegistry.lastLevel &&
    !worldManager.ready(battle.level + 1)
  ) {
    nextRequested = true;
    worldManager.prepare(battle.level + 1, renderer, camera);
    return;
  }
  nextRequested = false;
  if (battle.next()) {
    session.start();
    worldManager.switch(battle.level);
    input.x = battle.x;
    input.y = battle.y;
    persist();
  }
}
el('next').addEventListener('click', advanceSector);
el('skip-intro').addEventListener('click', () => {
  intro = 0;
  session.start();
  el('skip-intro').hidden = true;
});
el('map').addEventListener('click', () => {
  el('campaign-map').hidden = false;
  session.openModal();
  campaignMap.draw(battle.level);
});
el('close-map').addEventListener('click', () => {
  el('campaign-map').hidden = true;
  session.closeModal();
});
el('pause').addEventListener('click', () => {
  if (session.paused) session.resume();
  else session.pause();
  el('pause-menu').hidden = !session.paused;
});
el('resume-game').addEventListener('click', () => {
  session.resume();
  el('pause-menu').hidden = true;
});
el('restart-sector').addEventListener('click', () => {
  if (!confirm('Rozpocząć sektor od punktu kontrolnego? Utracisz jedno życie.')) return;
  battle.restart();
  persist();
  session.synchronize(battle.ended, false, false);
  if (!battle.ended) session.start();
  el('pause-menu').hidden = true;
});
el('exit-game').addEventListener('click', () => {
  persist();
  session.menu();
  el('pause-menu').hidden = true;
  el('selection').hidden = false;
});
el('pause-map').addEventListener('click', () => el('map').click());
el('menu-map').addEventListener('click', () => el('map').click());
for (const id of ['menu-settings', 'pause-settings'])
  el(id).addEventListener('click', () => {
    session.openModal();
    el('settings-menu').hidden = false;
  });
el('close-settings').addEventListener('click', () => {
  session.closeModal();
  el('settings-menu').hidden = true;
});
const qualitySelect = el('quality-select') as HTMLSelectElement;
qualitySelect.value = quality;
qualitySelect.addEventListener('change', () => {
  localStorage.setItem('enime-quality', qualitySelect.value);
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      { LOW: 1, MEDIUM: 1.25, HIGH: 1.5, ULTRA: 2 }[qualitySelect.value] ?? 1.25,
    ),
  );
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && session.playing) {
    session.pause();
    el('pause-menu').hidden = !session.paused;
  }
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
const input = new InputController(game, () => session.playing, debugKey);
function resize() {
  cameraController.resize(game.clientWidth, game.clientHeight);
  renderer.setSize(game.clientWidth, game.clientHeight);
}
new ResizeObserver(resize).observe(game);
resize();
function visible(t: Threat) {
  return entityRenderer.visible(battle, t, camera);
}
const shotTestMetrics = import.meta.env.DEV
  ? installDeveloperScenarios({
      current: () => battle,
      selected: () => selected,
      activate: (next, hold, immortal) => {
        battle = next;
        worldManager.switch(battle.level);
        input.x = battle.x;
        input.y = battle.y;
        session.start();
        intro = 0;
        if (hold) session.pause();
        invulnerable = immortal;
        el('selection').hidden = true;
      },
    })
  : () => undefined;
let lastLost = false,
  lastComplete = false;
const captureRate = import.meta.env.DEV
  ? Math.max(1, Math.min(12, Number(new URLSearchParams(location.search).get('captureRate')) || 1))
  : 1;
function render(time: number) {
  const dt = clock.frame(time);
  if (!loaded) return;
  if (session.playing && !session.paused && intro > 0) {
    intro = Math.max(0, intro - dt);
    const k = 1 - intro / 4;
    camera.position.set(-80 * (1 - k), 85 * (1 - k) + 16, 45 * (1 - k) + 13);
    camera.lookAt(-48 * (1 - k), 8 * (1 - k), -95 * (1 - k) - 8 * k);
    renderer.render(scene, camera);
    if (!intro) {
      session.start();
      el('skip-intro').hidden = true;
    }
    return;
  }
  if (!session.playing) {
    input.previewAngle += dt * 0.15;
    character.preview(selected, battle, input.previewAngle, previewArmor, dt);
    cameraController.preview();
    renderer.render(scene, camera);
    return;
  }
  input.advance(dt);
  cameraController.prepare(battle);
  const simulationStarted = performance.now();
  clock.advance(dt, captureRate, !session.paused, (seconds) => {
    if (invulnerable) battle.hp = battle.maxHp;
    battle.step(seconds, input.x, input.y, visible);
  });
  const simulationMs = performance.now() - simulationStarted;
  const renderingStarted = performance.now();
  if (
    battle.level < campaignRegistry.lastLevel &&
    battle.routeDistanceMeters / battle.routeLengthMeters >= 0.7
  )
    worldManager.prepare(battle.level + 1, renderer, camera);
  if (nextRequested && battle.completed && worldManager.ready(battle.level + 1)) advanceSector();
  worldManager.current.update(battle.routeDistanceMeters);
  cameraController.prepare(battle);
  character.update(battle, previewArmor, dt, session.paused);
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
  session.synchronize(battle.ended, battle.completed, !!battle.bossName);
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
      transitionMs: worldManager.transitionMs,
      preparationMs: worldManager.preparationMs,
      simulationMs,
      renderingMs: performance.now() - renderingStarted,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      shotTest: shotTestMetrics(),
      projectileResolutions: battle.projectileResolutions,
      sessionState: session.state,
      claimedCount: battle.claimedPairs.size,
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
      visibleEnemies: entityRenderer.screenVisibleCount,
      renderedScouts: lodCounts.reduce((a, b) => a + b, 0),
      explosions: battle.bursts.filter((b) => (b.size ?? 0) >= 0.8).length,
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
      'drone-flanker',
      'drone-kamikaze',
      'drone-hunter',
      'drone-shield',
      'drone-sniper',
      'drone-carrier',
      'drone-elite',
      'missile',
      'choice-capsule',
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
