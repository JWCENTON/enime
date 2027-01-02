import { avenue } from '../config/star-avenue.ts';
import {
  archetypes,
  droneProfile,
  type Archetype,
  type EnemyDefinition,
} from '../config/enemy-archetypes.ts';
import { iskra, iskraArrivalSeconds } from '../config/iskra.ts';
import { combatConfig } from '../config/combat.ts';
import type { Threat, ThreatKind } from '../ascension.ts';
import type { WorldSpace } from '../world/world-space.ts';
import type { Vec } from '../steering.ts';
import { distance, dot, normalize, subtract } from '../physics/vector.ts';
export const scoutHealth = (level: number) =>
  level === 1
    ? 10
    : level === 2
      ? 15
      : level === 3
        ? 20
        : Math.min(1e12, 20 + 6 * (level - 3) ** 1.25);
interface SpawnContext {
  world: WorldSpace;
  routeDistance: number;
  player: Vec;
  forward: Vec;
  level: number;
  avenue?: boolean;
  healthScale: number;
  population: number;
  limit?: number;
  oneHitScouts?: boolean;
  id: () => number;
}
function spawnRadius(kind: ThreatKind, wawel: boolean | undefined, fallback: number) {
  if (!wawel || kind === 'missile') return fallback;
  return kind === 'scout' ? 0.605 : 1.805;
}
export function createThreat(
  kind: ThreatKind,
  z: number,
  x: number,
  y: number,
  context: SpawnContext,
  archetype?: Archetype,
  definition?: EnemyDefinition,
): Threat | undefined {
  if (
    context.population >=
    (context.limit ?? (kind === 'scout' ? combatConfig.maxThreats - 4 : combatConfig.maxThreats))
  )
    return;
  const { world, routeDistance, player, forward } = context;
  const gap = Math.max(17.5, 2.5 - z),
    forecast = Math.min(gap * 0.4, 14);
  let position = world.offset(routeDistance + forecast, x, y, gap - forecast);
  if (dot(subtract(position, player), forward) < gap * 0.65)
    position = world.offset(routeDistance, x, y, gap);
  const radius = spawnRadius(
    kind,
    context.oneHitScouts,
    droneProfile(kind, archetype, definition).radius,
  );
  position.y = Math.max(position.y, world.ground(position.x, position.z) + y);
  for (let n = 0; n < 12 && world.solid(position, radius); n++) position.y += 1.2;
  if (world.solid(position, radius)) return;
  position = landingPosition(context, kind, position, radius);
  const predicted = world.at(routeDistance + gap * 0.42, 0, 1.3),
    direction = normalize(subtract(predicted, position));
  const hp = threatHealth(kind, context, archetype, definition);
  const threat: Threat = {
    ...position,
    id: context.id(),
    kind,
    archetype,
    vx: direction.x,
    vy: direction.y,
    vz: direction.z,
    hp,
    max: hp,
    age: 0,
    readable: 0,
    telegraph: 0,
    state: 'APPROACH',
    radius,
    target: predicted,
    startGap: distance(position, player),
    approachDirection: direction,
  };
  threat.arrivalRemaining = arrivalTime(context, kind);
  if (definition) threat.definition = definition;
  return threat;
}

function landingPosition(context: SpawnContext, kind: ThreatKind, position: Vec, radius: number) {
  const { world } = context;
  if (context.oneHitScouts && kind === 'scout') {
    const landing = {
      ...position,
      y: Math.min(
        position.y,
        world.surfaceHeight(position.x, position.z) + iskra.maxAltitude - 0.15,
      ),
    };
    if (!world.solid(landing, radius)) position = landing;
  }
  return position;
}

function arrivalTime(context: SpawnContext, kind: ThreatKind) {
  return context.oneHitScouts && kind === 'scout' ? iskraArrivalSeconds : undefined;
}

/** Diagnostics that stage an already-present target bypass only its arrival presentation. */
export function activeThreatSpawner(
  spawn: import('../campaign/boss-controller.ts').SpawnThreat,
): import('../campaign/boss-controller.ts').SpawnThreat {
  return (...args) => {
    const threat = spawn(...args);
    if (threat) threat.arrivalRemaining = undefined;
    return threat;
  };
}

function threatHealth(
  kind: ThreatKind,
  context: SpawnContext,
  archetype?: Archetype,
  definition?: EnemyDefinition,
) {
  const baseHp =
    kind === 'scout'
      ? context.oneHitScouts
        ? 10
        : scoutHealth(context.level) *
          (definition?.health ?? (archetype ? archetypes[archetype].health : 1))
      : droneProfile(kind, archetype, definition).health * context.healthScale;
  return context.avenue && kind !== 'missile' && !definition
    ? kind === 'heavy'
      ? avenue.heavyHp
      : archetype === 'flanker'
        ? avenue.flankerHp
        : avenue.scoutHp
    : baseHp;
}
