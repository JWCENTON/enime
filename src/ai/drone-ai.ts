import {
  archetypes,
  droneProfile,
  type Archetype,
  type EnemyDefinition,
} from '../config/enemy-archetypes.ts';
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
  definition?: EnemyDefinition;
  startGap: number;
  approachDirection?: Vec;
  exitAge?: number;
  committedDirection?: Readonly<Vec>;
}
export interface FlightContext {
  player: Vec;
  velocity: Vec;
  forward: Vec;
  readable: boolean;
  speedScale: number;
  trackAfter: number;
  mayTrack: boolean;
  lockedCharge?: boolean;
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
  const profile = droneProfile(threat.kind, threat.archetype, threat.definition);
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
function updateAttackTelegraph(
  threat: FlightThreat,
  gap: number,
  readable: boolean,
  warning: number,
) {
  if (
    threat.state === 'TRACK' &&
    gap < flightConfig.telegraphRange &&
    threat.readable >= combatConfig.contactWarningSeconds
  ) {
    threat.state = 'ATTACK_TELEGRAPH';
    threat.telegraph = threat.age;
  }
  if (
    threat.state === 'ATTACK_TELEGRAPH' &&
    threat.age - threat.telegraph >= combatConfig.telegraphSeconds * warning &&
    readable
  )
    threat.state = 'INTERCEPT';
}
function advanceAttack(threat: FlightThreat, dt: number, context: FlightContext, gap: number) {
  const { player, velocity, readable, speedScale } = context;
  const profile = droneProfile(threat.kind, threat.archetype, threat.definition);
  const behavior = threat.definition ?? archetypes[threat.archetype ?? 'scout'];
  updateAttackTelegraph(threat, gap, readable, behavior.warning);
  const committed = threat.state === 'INTERCEPT';
  if (committed && context.lockedCharge) {
    advanceLockedCharge(threat, dt, context, profile.attackSpeed, gap);
    return;
  }
  const predicted = add(
    player,
    scale(
      velocity,
      committed
        ? flightConfig.commitPrediction
        : flightConfig.trackPrediction * behavior.prediction,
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
function advanceLockedCharge(
  threat: FlightThreat,
  dt: number,
  context: FlightContext,
  attackSpeed: number,
  gap: number,
) {
  const speed = Math.min(flightConfig.maxSpeed, attackSpeed * context.speedScale);
  if (!threat.committedDirection) {
    // Predict the forward interception once, so a late lateral dodge remains effective.
    const arrival = Math.min(1.6, gap / (speed + 2.2));
    const forwardVelocity = scale(
      context.forward,
      Math.max(0, dot(context.velocity, context.forward)),
    );
    threat.target = add(context.player, scale(forwardVelocity, arrival));
    threat.committedDirection = normalize(subtract(threat.target, threat));
  }
  move(threat, dt, scale(threat.committedDirection, speed));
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
