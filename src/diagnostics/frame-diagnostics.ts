import type { WebGLRenderer } from 'three';
import { Raycaster, Vector2, type Camera } from 'three';
import type { Ascension } from '../ascension';
import type { WorldManager } from '../rendering/world-manager';
import type { SimulationClock } from '../core/simulation-clock';
import type { CharacterRenderer } from '../rendering/character-renderer';
import type { EntityRenderer } from '../rendering/entity-renderer';
import type { GameSessionController } from '../core/game-session-controller';
interface FrameDiagnosticContext {
  battle: Ascension;
  renderer: WebGLRenderer;
  camera: Camera;
  worldManager: WorldManager;
  clock: SimulationClock;
  character: CharacterRenderer;
  entityRenderer: EntityRenderer;
  session: GameSessionController;
  previewArmor: number;
  showDiagnostics: boolean;
  lodCounts: number[];
  occupancy: number;
  cameraTelemetry: unknown;
  projectilePresentation: unknown;
  qualityProfile: string;
  simulationMs: number;
  renderingStarted: number;
  shotTestMetrics: () => unknown;
  assets: { size: number };
  gpuName: string;
  panel: HTMLElement;
}
export function publishFrameDiagnostics(context: FrameDiagnosticContext) {
  const {
    battle,
    renderer,
    worldManager,
    clock,
    character,
    entityRenderer,
    session,
    previewArmor,
    showDiagnostics,
    lodCounts,
    occupancy,
    cameraTelemetry,
    projectilePresentation,
    qualityProfile,
    simulationMs,
    renderingStarted,
    shotTestMetrics,
    assets,
    gpuName,
    panel,
  } = context;
  const timing = clock.percentiles();
  const metrics = {
    transitionMs: worldManager.transitionMs,
    preparationMs: worldManager.preparationMs,
    simulationMs,
    rawFrameMs: clock.rawFrameMs,
    simulationSteps: clock.steps,
    renderingMs: performance.now() - renderingStarted,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    shotTest: shotTestMetrics(),
    projectileResolutions: battle.projectileResolutions,
    sessionState: session.state,
    claimedCount: battle.claimedPairs.size,
    temporaryBoosts: battle.temporaryBoosts,
    stars: battle.stars && {
      count: battle.stars.count,
      next: battle.stars.next,
      remaining: battle.stars.remaining,
    },
    guardianHp: battle.threats.find((t) => t.bossPart === 'guardian')?.hp,
    guardianDefeat: battle.guardianDefeat,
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
    cameraTelemetry,
    environmentEvents: battle.environmentEvents,
    projectilePresentation,
    qualityProfile,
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
    gait: character.gait,
    bodyYaw: character.player?.rotation.y,
    dpr: renderer.getPixelRatio(),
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
  Object.assign(window, {
    enimeInspectWorld: (x: number, y: number) => {
      const ray = new Raycaster();
      ray.setFromCamera(new Vector2(x, y), context.camera);
      return ray
        .intersectObject(worldManager.current.group, true)
        .slice(0, 5)
        .map((hit) => ({
          name: hit.object.name,
          parent: hit.object.parent?.name,
          point: hit.point.toArray(),
          local: hit.object.worldToLocal(hit.point.clone()).toArray(),
          group: worldManager.current.group.worldToLocal(hit.point.clone()).toArray(),
        }));
    },
  });
  panel.hidden = !showDiagnostics;
  if (showDiagnostics)
    panel.textContent = `${metrics.webgl}\n${metrics.distance.toFixed(1)} m | ${metrics.enemies} drones | ${metrics.projectiles} bolts\n${timing.p50.toFixed(1)}/${timing.p95.toFixed(1)}/${timing.p99.toFixed(1)} ms | ${metrics.drawCalls} calls`;
}
