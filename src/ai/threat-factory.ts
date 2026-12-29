import {
  archetypes,
  droneProfile,
  type Archetype,
  type EnemyDefinition,
} from '../config/enemy-archetypes.ts';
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
  const predicted = world.at(routeDistance + gap * 0.42, 0, 1.3),
    direction = normalize(subtract(predicted, position));
  const hp =
    kind === 'scout'
      ? context.oneHitScouts
        ? 10
        : scoutHealth(context.level) *
          (definition?.health ?? (archetype ? archetypes[archetype].health : 1))
      : droneProfile(kind, archetype, definition).health * context.healthScale;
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
  if (definition) threat.definition = definition;
  return threat;
}
