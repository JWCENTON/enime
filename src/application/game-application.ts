import { DeveloperControls } from '../diagnostics/developer-controls';
import { publishFrameDiagnostics } from '../diagnostics/frame-diagnostics';
import { SectorTransitionCoordinator } from './sector-transition-coordinator';
import { createDiagnosticSimulation } from '../diagnostics/simulation-access.ts';
import { installDeveloperScenarios } from '../diagnostics/developer-scenarios';
import * as THREE from 'three';
import { Ascension, type Pilot, type Save, type LegacySave, type Threat } from '../ascension';
import { AssetManager } from '../rendering/asset-manager';
import dragonIdle from '../../assets/environment/dragon-v0981/idle.png?url';
import dragonFire from '../../assets/environment/dragon-v0981/fire.png?url';
import { missionAssets } from './mission-assets';
import { WorldManager } from '../rendering/world-manager';

import { geographicWorld } from '../world/geography';
import { droneRenderNames } from '../rendering/drone-render-config';
import { BatchRenderer } from '../rendering/batch-renderer';
import { EntityRenderer } from '../rendering/entity-renderer';
import { EffectsRenderer } from '../rendering/effects-renderer';

import { SaveCoordinator } from './save-coordinator';
import { GameSessionController } from '../core/game-session-controller';
import { SimulationClock } from '../core/simulation-clock';
import { qualityCaps, selectQuality, technicalQuality } from '../rendering/graphics-quality';
import { CameraController } from '../rendering/camera-controller';
import { CharacterRenderer } from '../rendering/character-renderer';
import { IllustratedCampaignMap } from '../ui/illustrated-campaign-map';
import { PilotTurntable } from '../ui/pilot-turntable';
import { HUDController } from '../ui/hud-controller';
import { bindSessionMenu } from '../ui/session-menu-controller';
import { InputController } from '../input/input-controller';
import '../style.css';

export function startApplication() {
  const lifecycle = new AbortController();
  const game = document.querySelector<HTMLElement>('#game')!;
  const assetManager = new AssetManager();
  let scene: THREE.Scene, renderer: THREE.WebGLRenderer, cameraController: CameraController;
  let camera: THREE.PerspectiveCamera, mapCamera: THREE.OrthographicCamera;
  let gpuName: string, quality: ReturnType<typeof selectQuality>;
  let worldManager: WorldManager, character: CharacterRenderer, batchRenderer: BatchRenderer;
  let entityRenderer: EntityRenderer, effectsRenderer: EffectsRenderer;
  let transitions: SectorTransitionCoordinator;
  let resizeObserver: ResizeObserver | undefined;
  const urls = import.meta.glob(
    '../../assets/models/{iskra*,wawel-capsule*,wawel-icon-*,kai-v097,nova-v097,kai-walk,nova-walk,wawel-v0981,smok-v0971,kai,nova,kai-armor,nova-armor,kai-exo,nova-exo,kai-mech,nova-mech,kai-armor-kit,nova-armor-kit,scout-drone,scout-drone-lod1,scout-drone-lod2,heavy-drone,heavy-drone-lod*,missile-lod*,drone-*-lod*,drone-flanker,drone-kamikaze,drone-hunter,drone-shield,drone-sniper,drone-carrier,drone-elite,missile,choice-capsule,wawel-castle,smok,sukiennice,mariacki,florian-gate,barbican,tram,townhouse,watcher,relay,gatekeeper,wawel-survey-v098,weapon-pistol,weapon-reinforced-pistol,weapon-dual-pistol,weapon-triple-pistol,weapon-smg,weapon-assault,weapon-railgun,weapon-minigun,weapon-plasma}.glb',
    { eager: true, query: '?url', import: 'default' },
  ) as Record<string, string>;
  Object.assign(
    urls,
    import.meta.glob(
      '../../assets/models/{bulwary-v098,capsules-v0981,wawel-modules-v0981}/*.glb',
      {
        eager: true,
        query: '?url',
        import: 'default',
      },
    ),
  );
  Object.assign(
    urls,
    import.meta.glob(
      '../../assets/models/stage1-v0982/{brick-watchtower,flower-trough,maple,maple-low,poplar,poplar-low,river-launch}.glb',
      { eager: true, query: '?url', import: 'default' },
    ),
  );
  const assets = assetManager.models;
  const el = (id: string) => document.getElementById(id)!;
  const onClick = (id: string, handler: () => void) =>
    el(id).addEventListener('click', handler, { signal: lifecycle.signal });

  const createSimulation = (pilot: Pilot, saved?: Save | LegacySave) =>
    import.meta.env.DEV
      ? createDiagnosticSimulation(pilot, saved)
      : new Ascension(pilot, 12345, 'HARD', saved, geographicWorld);
  let selected: Pilot = 'kai';
  const saves = new SaveCoordinator(localStorage);
  const saveWarning = saves.warning;
  if (saves.saved) selected = saves.saved.pilot;
  let battle: Ascension;
  const pilotTurntable = new PilotTurntable(
    el('pilot-turntable'),
    selected,
    lifecycle.signal,
    assetManager.preloadImage.bind(assetManager),
  );
  const devControls = import.meta.env.DEV ? new DeveloperControls() : undefined;
  const controls = devControls ?? {
    previewArmor: 0,
    lodOverride: -1,
    showDiagnostics: false,
    overview: false,
  };
  const session = new GameSessionController();
  const hud = new HUDController();
  const clock = new SimulationClock();
  let loaded = false;
  let intro = 0;

  const campaignMap = new IllustratedCampaignMap(
    el('campaign-map-content'),
    () => {
      el('close-map').click();
      if (!session.playing) void begin(!!saves.resumable);
      else if (battle.completed) transitions.request(battle);
    },
    lifecycle.signal,
    assetManager.preloadImage.bind(assetManager),
  );
  function persist() {
    try {
      const checkpoint = battle.persistent();
      saves.store(checkpoint);
      updateResume();
    } catch (error) {
      console.error('Save failed', error);
      el('notice').hidden = false;
      el('notice').textContent = 'Nie udało się zapisać kampanii';
    }
  }
  function updateResume() {
    const checkpoint = saves.resumable;
    el('continue').hidden = !checkpoint;
    if (checkpoint) el('continue').textContent = 'Wznów · Sektor ' + checkpoint.level;
  }
  let starting = false;
  async function begin(resume: boolean) {
    if (starting || lifecycle.signal.aborted) return;
    starting = true;
    el('loading').hidden = false;
    el('loading').textContent = 'Przygotowanie misji 0%';
    try {
      const saved = resume ? saves.resumable : undefined;
      const level = saved?.level ?? 1;
      let pilot = saved?.pilot ?? selected;
      await prepareRuntime(level, pilot, true);
      while (!resume && pilot !== selected) {
        pilot = selected;
        await prepareRuntime(level, pilot, true);
      }
      if (lifecycle.signal.aborted) return;
      battle = createSimulation(pilot, saved);
      worldManager.switch(battle.level);
      if (resume) session.start();
      else session.ready();
      intro = resume ? 0 : 4;
      el('skip-intro').hidden = resume;
      input.x = 0;
      input.y = 0;

      el('selection').hidden = true;
      persist();
      el('loading').hidden = true;
    } catch (error) {
      console.error('Mission preparation failed', error);
      el('loading').textContent = 'Nie udało się przygotować misji. Spróbuj ponownie.';
    } finally {
      starting = false;
    }
  }
  onClick('kai', () => {
    selected = 'kai';
    session.select();
    pilotTurntable.select(selected);
    game.dataset.pilot = selected;

    el('kai').classList.add('selected');
    el('nova').classList.remove('selected');
  });
  onClick('nova', () => {
    selected = 'nova';
    session.select();
    pilotTurntable.select(selected);
    game.dataset.pilot = selected;

    el('nova').classList.add('selected');
    el('kai').classList.remove('selected');
  });
  onClick('start', () => void begin(false));
  onClick('continue', () => {
    if (saves.resumable) void begin(true);
  });
  game.dataset.pilot = selected;
  el('loading').hidden = !saveWarning;
  if (saveWarning) el('loading').textContent = saveWarning;
  updateResume();
  onClick('retry', () => {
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
  onClick('next', () => transitions.request(battle));
  onClick('skip-intro', () => {
    intro = 0;
    session.start();
    el('skip-intro').hidden = true;
  });
  bindSessionMenu(
    session,
    {
      drawMap: () => {
        if (battle) {
          campaignMap.draw({
            level: battle.level,
            hp: battle.hp,
            maxHp: battle.maxHp,
            lives: battle.lives,
            completed: battle.completed,
          });
          return;
        }
        const saved = saves.saved;
        const modern = saved?.version === 2 ? saved : undefined;
        campaignMap.draw({
          level: saved?.level ?? 1,
          hp: modern?.hp ?? 100,
          maxHp: modern?.progression.maxHealth ?? 100,
          lives: saved?.lives ?? 3,
          completed: false,
        });
      },
      restart: () => {
        battle.restart();
        persist();
        session.synchronize(battle.ended, false, false);
        if (!battle.ended) session.start();
      },
      exit: persist,
    },
    lifecycle.signal,
  );
  const input = new InputController(
    game,
    () => session.playing,
    (event) => {
      if (import.meta.env.DEV && loaded && battle)
        devControls?.handle(event, battle, () => {
          worldManager.switch(battle.level);
          input.x = 0;
        });
    },
  );
  function resize() {
    const width = game.clientWidth,
      height = game.clientHeight;
    cameraController.resize(width, height);
    entityRenderer.resize(width, height);
    renderer.setSize(width, height);
  }
  function visible(t: Threat) {
    return entityRenderer.visible(battle, t, camera);
  }
  const shotTestMetrics = import.meta.env.DEV
    ? installDeveloperScenarios({
        current: () => battle,
        selected: () => selected,
        activate: async (next, hold, immortal) => {
          await prepareRuntime(next.level, next.pilot, false);
          battle = next;
          worldManager.switch(battle.level);
          input.x = battle.x;
          input.y = battle.y;
          session.start();
          intro = 0;
          if (hold) session.pause();
          devControls?.setInvulnerable(immortal);
          el('selection').hidden = true;
        },
      })
    : () => undefined;
  const captureRate = import.meta.env.DEV
    ? Math.max(
        1,
        Math.min(12, Number(new URLSearchParams(location.search).get('captureRate')) || 1),
      )
    : 1;
  function renderMenuOrIntro(dt: number) {
    game.dataset.pilot = session.playing ? battle.pilot : selected;
    if (session.playing && !session.paused && intro > 0) {
      intro = Math.max(0, intro - dt);
      const k = 1 - intro / 4;
      cameraController.intro(k);
      renderer.render(scene, camera);
      if (!intro) {
        session.start();
        el('skip-intro').hidden = true;
      }
      return true;
    }
    if (!session.playing) {
      entityRenderer.clearOverlays();
      // Approved eight-view photography is rendered by the DOM turntable.
      return true;
    }

    return false;
  }
  function render(time: number) {
    const dt = clock.frame(time);
    if (!loaded) return;
    if (renderMenuOrIntro(dt)) return;
    input.advance(dt, battle.x);
    cameraController.prepare(battle);
    const simulationStarted = performance.now();
    clock.advance(dt, captureRate, !session.paused, (seconds) => {
      if (import.meta.env.DEV) devControls?.beforeStep(battle);
      battle.step(seconds, input.x, input.y, visible);
    });
    const simulationMs = performance.now() - simulationStarted;
    const renderingStarted = performance.now();
    transitions.update(battle);
    worldManager.current.update(battle.routeDistanceMeters);
    if ('setDragonFire' in worldManager.current)
      worldManager.current.setDragonFire(
        battle.environmentEvents.some((event) => event.phase !== 'COMPLETE'),
      );
    cameraController.prepare(battle, session.paused ? 0 : dt);
    character.update(battle, controls.previewArmor, dt, session.paused);
    const occupancy = cameraController.fit(
      battle,
      (x, y, z, r) => worldManager.current.cameraBlocked(x, y, z, r),
      session.paused ? 0 : dt,
    );
    const lodCounts = entityRenderer.update(
      battle,
      camera,
      time,
      controls.lodOverride,
      controls.showDiagnostics,
      controls.overview,
      !session.paused,
    );
    effectsRenderer.update(battle, controls.showDiagnostics);
    hud.update(battle, controls.previewArmor);
    session.synchronize(battle.ended, battle.completed, !!battle.bossName);
    saves.persistTransitions(battle, persist);
    if (controls.overview && 'overview' in worldManager.current) {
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
    if (import.meta.env.DEV)
      publishFrameDiagnostics({
        battle,
        renderer,
        worldManager,
        clock,
        character,
        entityRenderer,
        session,
        previewArmor: controls.previewArmor,
        showDiagnostics: controls.showDiagnostics,
        lodCounts,
        occupancy,
        cameraTelemetry: cameraController.diagnostics(battle),
        projectilePresentation: effectsRenderer.projectilePresentation,
        qualityProfile: quality,
        simulationMs,
        renderingStarted,
        shotTestMetrics,
        assets,
        gpuName,
        panel: el('diagnostics'),
      });
  }
  const batched = new Set<string>();
  async function loadMission(level: number, pilot: Pilot, progress = false) {
    await assetManager.load(
      missionAssets(urls, level, pilot),
      progress
        ? (done, total) => {
            el('loading').textContent =
              'Przygotowanie misji ' + Math.round((100 * done) / total) + '%';
          }
        : undefined,
    );
    if (level === 1)
      await Promise.all([
        assetManager.loadTexture('dragon-idle', dragonIdle),
        assetManager.loadTexture('dragon-fire', dragonFire),
      ]);
    if (batchRenderer) prepareBatches();
  }
  function prepareBatches() {
    for (const name of [
      ...droneRenderNames,
      'choice-capsule',
      'wawel-capsule',
      'wawel-capsule-weapon',
    ]) {
      const asset = assets.get(name);
      if (asset && !batched.has(name)) {
        batchRenderer.add(name, asset, 420);
        batched.add(name);
      }
    }
  }
  async function prepareRuntime(level: number, pilot: Pilot, progress: boolean) {
    await loadMission(level, pilot, progress);
    if (loaded || lifecycle.signal.aborted) return;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x56b8dc);
    scene.fog = new THREE.Fog(0x56b8dc, 43, 105);
    cameraController = new CameraController(
      import.meta.env.DEV
        ? [44, 48, 52, 58].find(
            (fov) => fov === Number(new URLSearchParams(location.search).get('cameraFov')),
          )
        : undefined,
    );
    camera = cameraController.camera;
    mapCamera = new THREE.OrthographicCamera(-350, 350, 275, -275, 0.1, 1000);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    game.prepend(renderer.domElement);
    const gl = renderer.getContext(),
      gpuInfo = gl.getExtension('WEBGL_debug_renderer_info');
    gpuName = gl.getParameter(gpuInfo ? gpuInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    quality =
      (import.meta.env.DEV ? technicalQuality(localStorage.getItem('enime-quality')) : undefined) ??
      selectQuality(
        gpuName,
        navigator.hardwareConcurrency || 4,
        (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4,
      );
    renderer.setPixelRatio(Math.min(devicePixelRatio, qualityCaps[quality]));
    scene.add(new THREE.HemisphereLight(0xc9eaff, 0x59645b, 1.05));
    const sun = new THREE.DirectionalLight(0xffe6bc, 3.5);
    sun.position.set(-12, 23, 9);
    scene.add(sun);
    worldManager = new WorldManager(scene, assetManager, level, (next) =>
      loadMission(next, battle?.pilot ?? selected),
    );

    character = new CharacterRenderer(scene, assets);
    batchRenderer = new BatchRenderer(scene);
    entityRenderer = new EntityRenderer(scene, game, batchRenderer, assets);
    effectsRenderer = new EffectsRenderer(scene);
    transitions = new SectorTransitionCoordinator(worldManager, renderer, camera, (next) => {
      session.start();
      input.x = next.x;
      input.y = next.y;
      persist();
    });

    prepareBatches();
    worldManager.attachLandmarks();
    for (const texture of assetManager.textures.values()) renderer.initTexture(texture);
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(game);
    resize();
    loaded = true;
    renderer.setAnimationLoop(render);
  }
  void pilotTurntable.ready.then(() =>
    requestAnimationFrame(() =>
      setTimeout(() => {
        if (lifecycle.signal.aborted) return;
        void loadMission(1, selected).catch((error) =>
          console.warn('Mission preload will retry on start', error),
        );
      }, 0),
    ),
  );
  return () => {
    lifecycle.abort();
    resizeObserver?.disconnect();
    input.dispose();
    renderer?.setAnimationLoop(null);
    worldManager?.dispose();
    batchRenderer?.dispose();
    entityRenderer?.dispose();
    effectsRenderer?.dispose();
    assetManager.dispose();
    renderer?.dispose();
    renderer?.domElement.remove();
  };
}
