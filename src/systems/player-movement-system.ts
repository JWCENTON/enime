import { combatConfig } from '../config/combat.ts';
import { TRAVEL_SPEED_METERS_PER_SECOND } from '../route-metrics.ts';
import type { WorldSpace } from '../world/world-space.ts';
import { clamp } from '../physics/vector.ts';

export interface PlayerPosition {
  distance: number;
  lane: number;
  altitude: number;
}

/** Validate every swept movement before publishing route progress or lane changes. */
export class PlayerMovementSystem {
  advance(
    world: WorldSpace,
    current: PlayerPosition,
    dt: number,
    targetX: number,
    targetY: number,
    flying: boolean,
    height: number,
  ): PlayerPosition {
    const radius = (combatConfig.playerRadius * height) / 1.7;
    const desiredLane = clamp(targetX, -combatConfig.maxLane, combatConfig.maxLane);
    const desiredAltitude = flying ? clamp(targetY, 0, 5) : 0;
    const steps = Math.max(1, Math.ceil((dt * combatConfig.lateralSpeed) / (radius * 0.5)));
    let position = current;
    for (let i = 0; i < steps; i++) {
      const seconds = dt / steps;
      const distance = Math.min(
        world.route.length,
        position.distance + seconds * TRAVEL_SPEED_METERS_PER_SECOND,
      );
      const lane =
        position.lane +
        clamp(
          desiredLane - position.lane,
          -combatConfig.lateralSpeed * seconds,
          combatConfig.lateralSpeed * seconds,
        );
      const altitude =
        position.altitude + clamp(desiredAltitude - position.altitude, -5 * seconds, 5 * seconds);
      const candidates = [
        { distance, lane, altitude },
        { distance, lane: position.lane, altitude },
        { distance: position.distance, lane, altitude },
      ];
      const next = candidates.find((candidate) =>
        this.clear(world, position, candidate, radius, height),
      );
      if (next) position = next;
    }
    return position;
  }

  private clear(
    world: WorldSpace,
    from: PlayerPosition,
    to: PlayerPosition,
    radius: number,
    height: number,
  ) {
    const a = world.at(from.distance, from.lane, from.altitude + radius);
    const b = world.at(to.distance, to.lane, to.altitude + radius);
    const top = height - 2 * radius;
    const upperA = { ...a, y: a.y + top },
      upperB = { ...b, y: b.y + top };
    return (
      !world.solid(b, radius - 1e-5) &&
      !world.solid(upperB, radius - 1e-5) &&
      world.sweepFootprints(a, b, radius) === Infinity &&
      world.sweepFootprints(upperA, upperB, radius) === Infinity
    );
  }
}
