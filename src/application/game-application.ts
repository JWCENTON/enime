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
import alejaTrees from '../../assets/environment/aleja-05/trees.webp?url';
import alejaUnderstory from '../../assets/environment/aleja-05/understory.webp?url';
import { loadCampaignSurfaces } from '../rendering/wawel-surfaces';
import { missionAssets } from './mission-assets';
import { WorldManager } from '../rendering/world-manager';

import { geographicWorld } from '../world/geography';
import { droneRenderNames } from '../rendering/drone-render-config';
import { BatchRenderer } from '../rendering/batch-renderer';
import { EntityRenderer } from '../rendering/entity-renderer';
import { GoldenCombatEffects } from '../rendering/golden-combat-effects';
import { EffectsRenderer } from '../rendering/effects-renderer';

import { urls } from './asset-urls';
import { SectorIntro } from './sector-intro';
import { RewardTutorial } from './reward-tutorial';
import { ReplaySession } from './replay-session';
import { ReplayHistory } from './replay-history';
import { SaveCoordinator } from './save-coordinator';
import { GameSessionController } from '../core/game-session-controller';
import { SimulationClock } from '../core/simulation-clock';
import { qualityCaps, selectQuality, technicalQuality } from '../rendering/graphics-quality';
import { CameraController } from '../rendering/camera-controller';
import { CharacterRenderer } from '../rendering/character-renderer';
import { IllustratedCampaignMap } from '../ui/illustrated-campaign-map';
import { savedMapState } from '../ui/campaign-map-state.ts';
import { PilotTurntable } from '../ui/pilot-turntable';
import { presentPilotSelection, presentResume } from '../ui/pilot-selection';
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
  let goldenEffects: GoldenCombatEffects;
  let transitions: SectorTransitionCoordinator;
  let resizeObserver: ResizeObserver | undefined;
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
  const replayHistory = new ReplayHistory(localStorage);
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
  const intro = new SectorIntro(session, lifecycle.signal);

  const campaignMap = new IllustratedCampaignMap(
    el('campaign-map-content'),
    (level, replayChoice) => {
      if (replayChoice) {
        void replay.begin(level);
        return;
      }
      if (replay.active) {
        if (!replay.returnToCampaign()) void begin(true);
        return;
      }
      el('close-map').click();
      if (!session.playing) void begin(!!saves.resumable);
      else if (battle.completed) transitions.request(battle);
    },
    lifecycle.signal,
    assetManager.preloadImage.bind(assetManager),
  );
  function persist() {
    if (replay.active) return;
    try {
      const checkpoint = battle.persistent();
      saves.store(checkpoint);
      replayHistory.capture(checkpoint);
      presentResume(saves.resumable, selected);
    } catch (error) {
      console.error('Save failed', error);
      el('notice').hidden = false;
      el('notice').textContent = 'Nie udało się zapisać kampanii';
    }
  }
  const replay = new ReplaySession(
    {
      current: () => battle,
      replace: (next) => {
        battle = next;
      },
      saved: () => saves.saved,
      prepare: (entry) => prepareRuntime(entry.level, entry.pilot, false),
      create: (entry) => createSimulation(entry.pilot, entry),
      world: () => worldManager,
      input: () => input,
      intro: () => intro.begin(),
      ready: () => intro.ready(),
      cancelIntro: () => intro.cancel(),
    },
    replayHistory,
    session,
    campaignMap,
  );
  let starting = false;
  async function begin(resume: boolean) {
    if (starting || lifecycle.signal.aborted) return;
    starting = true;
    if (!resume) intro.begin();
    el('selection').dataset.missionLoading = 'true';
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
      if (!resume) replayHistory.reset();
      replay.active = false;
      battle = createSimulation(pilot, saved);
      worldManager.switch(battle.level);
      session.start();
      intro.ready();
      input.reset(0);

      el('selection').hidden = true;
      persist();
      el('loading').hidden = true;
    } catch (error) {
      intro.cancel();
      console.error('Mission preparation failed', error);
      el('loading').textContent = 'Nie udało się przygotować misji. Spróbuj ponownie.';
    } finally {
      delete el('selection').dataset.missionLoading;
      starting = false;
    }
  }
  function selectPilot(pilot: Pilot) {
    selected = pilot;
    session.select();
    pilotTurntable.select(selected);
    presentPilotSelection(game, selected);
    presentResume(saves.resumable, selected);
  }
  onClick('kai', () => selectPilot('kai'));
  onClick('nova', () => selectPilot('nova'));
  onClick('start', () => void begin(false));
  onClick('continue', () => {
    if (saves.resumable) void begin(true);
  });
  presentPilotSelection(game, selected);
  el('loading').hidden = !saveWarning;
  if (saveWarning) el('loading').textContent = saveWarning;
  presentResume(saves.resumable, selected);
  onClick('retry', () => {
    if (replay.active) {
      replay.finish();
      return;
    }
    if (battle.retry()) {
      session.start();
      input.reset(0);
      persist();
    } else {
      session.menu();
      el('selection').hidden = false;
      el('defeat').hidden = true;
    }
  });
  onClick('next', () => {
    if (effectsRenderer.finalePending) return;
    if (replay.active) replay.finish();
    else transitions.request(battle);
  });

  bindSessionMenu(
    session,
    {
      blocked: () => loaded && effectsRenderer.finalePending,
      drawMap: () => {
        const active = replay.active ? replay.campaignBattle : session.playing ? battle : undefined;
        const replayLevel = replay.active ? battle.level : undefined;
        if (active) {
          campaignMap.draw({
            replayLevel,
            level: active.level,
            hp: active.hp,
            maxHp: active.maxHp,
            lives: active.lives,
            completed: active.completed,
          });
          return;
        }
        campaignMap.draw(savedMapState(saves.saved, replayLevel));
      },
      restart: () => {
        battle.restart();
        persist();
        session.synchronize(battle.ended, false, false);
        if (!battle.ended) session.start();
      },
      exit: () => {
        if (replay.active) {
          replay.finish('menu');
          return true;
        }
        return persist();
      },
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
          intro.cancel();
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
  const tutorial = new RewardTutorial(session, input, () => battle, lifecycle.signal);
  function render(time: number) {
    const dt = clock.frame(time);
    if (!loaded) return;
    game.dataset.pilot = session.playing ? battle.pilot : selected;
    if (!session.playing) return entityRenderer.clearOverlays();
    if (!session.paused) input.advance(dt, battle.x);
    cameraController.prepare(battle);
    const simulationStarted = performance.now();
    clock.advance(dt, captureRate, !session.paused, (seconds) => {
      if (import.meta.env.DEV) devControls?.beforeStep(battle);
      battle.step(seconds, input.x, input.y, visible);
      tutorial.check(replay.active);
      return tutorial.pending ? false : undefined;
    });
    const simulationMs = performance.now() - simulationStarted;
    const renderingStarted = performance.now();
    transitions.update(battle, effectsRenderer.finaleFinished);
    worldManager.update(battle.routeDistanceMeters, battle.time);
    if ('setDragonFire' in worldManager.current)
      worldManager.current.setDragonFire(
        battle.environmentEvents.some(
          (event) => event.phase !== 'COMPLETE' && event.elapsed >= (event.salvoSeconds ?? 0),
        ),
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
      battle.time * 1000,
      controls.lodOverride,
      controls.showDiagnostics,
      controls.overview,
      !session.paused || tutorial.pending,
    );
    effectsRenderer.update(
      battle,
      controls.showDiagnostics,
      session.paused ? 0 : clock.rawFrameMs / 1000,
    );
    goldenEffects.update(battle, camera);
    hud.update(battle, controls.previewArmor, replay.active, effectsRenderer.finalePending);
    session.synchronize(battle.ended, battle.completed, !!battle.bossName);
    if (!replay.active) saves.persistTransitions(battle, persist);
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
    intro.update(() => input.reset(battle.x));
    if (import.meta.env.DEV)
      publishFrameDiagnostics({
        battle,
        renderer,
        camera,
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
    if (level <= 2)
      await Promise.all([
        assetManager.loadTexture('aleja-05-trees', alejaTrees),
        assetManager.loadTexture('aleja-05-understory', alejaUnderstory),
        loadCampaignSurfaces(assetManager),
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
    goldenEffects = new GoldenCombatEffects(scene);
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
        const resume = saves.resumable;
        void loadMission(
          resume?.level === 2 ? 2 : 1,
          resume?.level === 2 ? resume.pilot : selected,
        ).catch((error) => console.warn('Mission preload will retry on start', error));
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
    goldenEffects?.dispose();
    assetManager.dispose();
    renderer?.dispose();
    renderer?.domElement.remove();
  };
}
