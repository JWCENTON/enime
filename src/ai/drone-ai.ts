import { archetypes, droneProfile, type Archetype } from '../config/enemy-archetypes.ts';
import { combatConfig, flightConfig } from '../config/combat.ts';
import type { SteeringThreat, Vec } from '../steering.ts';
import {
  add,
  approach,
  distance,
  dot,
  normalize,
  rightOf,
  scale,
  subtract,
} from '../physics/vector.ts';

export interface FlightThreat extends SteeringThreat {
  archetype?: Archetype;
  startGap: number;
  approachDirection?: Vec;
  exitAge?: number;
}
export interface FlightContext {
  player: Vec;
  velocity: Vec;
  forward: Vec;
  readable: boolean;
  speedScale: number;
  trackAfter: number;
  mayTrack: boolean;
  engagementHeight?: number;
  terrainSlope?: number;
}

/** World-space flight. The player tangent is only used to determine forward fairness. */
export function updateFlight(threat: FlightThreat, dt: number, context: FlightContext) {
  const { player, forward, readable } = context;
  threat.age += dt;
  threat.readable = readable ? threat.readable + dt : 0;
  const delta = subtract(threat, player);
  const gap = distance(threat, player);
  const ahead = dot(delta, forward);
  if (threat.state === 'EXIT') {
    threat.exitAge = (threat.exitAge ?? 0) + dt;
    move(threat, dt, { x: threat.vx, y: threat.vy, z: threat.vz });
    if (gap > flightConfig.exitRange || threat.exitAge > flightConfig.exitSeconds)
      threat.resolution = 'MISSED_ATTACK';
    return;
  }
  if (ahead < -flightConfig.behindThreshold) {
    exitFlight(threat, forward);
    return;
  }
  if (advanceApproach(threat, dt, context, gap)) return;
  advanceAttack(threat, dt, context, gap);
}
function advanceApproach(threat: FlightThreat, dt: number, context: FlightContext, gap: number) {
  const { player, forward, trackAfter, mayTrack } = context;
  const profile = droneProfile(threat.kind, threat.archetype);
  const preparing = threat.state === 'APPROACH' || threat.state === 'REPOSITION';
  const trigger =
    threat.kind === 'scout' ? threat.startGap * (1 - trackAfter) : flightConfig.heavyTrackRange;
  if (preparing && gap <= Math.max(flightConfig.minimumTrackRange, trigger) && mayTrack)
    threat.state = 'TRACK';
  if (preparing && threat.state !== 'TRACK') {
    const direction = threat.approachDirection ?? normalize(subtract(player, threat));
    const desired =
      gap < flightConfig.repositionRange
        ? scale(rightOf(forward), threat.vx < 0 ? -2 : 2)
        : scale(direction, profile.approachSpeed);
    // Descend into the pilot's engagement plane before the attack warning.
    if (gap < 24) {
      const slopeVelocity = (context.terrainSlope ?? 0) * dot(desired, forward);
      desired.y = Math.max(
        -3,
        Math.min(3, slopeVelocity + ((context.engagementHeight ?? player.y) - threat.y) * 1.3),
      );
    }
    move(
      threat,
      dt,
      approach(
        { x: threat.vx, y: threat.vy, z: threat.vz },
        desired,
        dt * flightConfig.approachAcceleration,
      ),
    );
    return true;
  }
  return false;
}
function advanceAttack(threat: FlightThreat, dt: number, context: FlightContext, gap: number) {
  const { player, velocity, readable, speedScale } = context;
  const profile = droneProfile(threat.kind, threat.archetype);
  if (
    threat.state === 'TRACK' &&
    gap < flightConfig.telegraphRange &&
    threat.readable >= combatConfig.contactWarningSeconds &&
    Math.abs(threat.y - (context.engagementHeight ?? player.y)) < 0.45
  ) {
    threat.state = 'ATTACK_TELEGRAPH';
    threat.telegraph = threat.age;
  }
  if (
    threat.state === 'ATTACK_TELEGRAPH' &&
    threat.age - threat.telegraph >=
      combatConfig.telegraphSeconds *
        (threat.archetype ? archetypes[threat.archetype].warning : 1) &&
    readable
  )
    threat.state = 'INTERCEPT';
  const committed = threat.state === 'INTERCEPT';
  const predicted = add(
    player,
    scale(
      velocity,
      committed
        ? flightConfig.commitPrediction
        : flightConfig.trackPrediction *
            (threat.archetype ? archetypes[threat.archetype].prediction : 1),
    ),
  );
  if (!committed && threat.archetype === 'flanker') {
    const side = rightOf(context.forward);
    const sign = dot(subtract(threat, player), side) < 0 ? -1 : 1;
    Object.assign(predicted, add(predicted, scale(side, sign * Math.min(3, gap * 0.2))));
  }
  threat.target = predicted;
  const speed = (committed ? profile.attackSpeed : profile.trackingSpeed) * speedScale;
  const desired = scale(
    normalize(subtract(predicted, threat)),
    Math.min(flightConfig.maxSpeed, speed),
  );
  if (!committed) {
    const slopeVelocity = (context.terrainSlope ?? 0) * dot(desired, context.forward);
    desired.y = Math.max(
      -3,
      Math.min(3, slopeVelocity + ((context.engagementHeight ?? player.y) - threat.y) * 1.6),
    );
  }
  move(
    threat,
    dt,
    approach(
      { x: threat.vx, y: threat.vy, z: threat.vz },
      desired,
      dt * (committed ? flightConfig.commitAcceleration : flightConfig.trackAcceleration),
    ),
  );
}
function move(threat: FlightThreat, dt: number, velocity: Vec) {
  threat.vx = velocity.x;
  threat.vy = velocity.y;
  threat.vz = velocity.z;
  threat.x += velocity.x * dt;
  threat.y += velocity.y * dt;
  threat.z += velocity.z * dt;
}
export function exitFlight(threat: FlightThreat, forward: Vec) {
  threat.state = 'EXIT';
  threat.exitAge = 0;
  const side = rightOf(forward),
    sign = dot({ x: threat.vx, y: threat.vy, z: threat.vz }, side) < 0 ? -1 : 1;
  threat.vx = side.x * sign * 3 - forward.x * 2;
  threat.vy = 0.8;
  threat.vz = side.z * sign * 3 - forward.z * 2;
}
