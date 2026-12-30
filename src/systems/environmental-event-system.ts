import type { Vec } from '../steering.ts';
import { distance, subtract, scale, dot } from '../physics/vector.ts';
import type { Threat } from '../ascension-types.ts';
import type { WorldSpace } from '../world/world-space.ts';
import type { SpawnThreat } from '../campaign/boss-controller.ts';

export interface EnvironmentalEventDefinition {
  id: string;
  prepareDistance: number;
  triggerDistance: number;
  warmup: number;
  salvoSeconds?: number;
  duration: number;
  landmark: Readonly<{ x: number; z: number; height: number }>;
  emitterOffset?: Readonly<{ x: number; z: number }>;
  destination: Readonly<{ distance: number; lane: number; height: number }>;
  formation: readonly number[];
  radius: number;
}
export interface EnvironmentalEventView {
  id: string;
  phase: 'TELEGRAPH' | 'ACTIVE' | 'COMPLETE';
  elapsed: number;
  duration: number;
  salvoSeconds?: number;
  origin: Readonly<Vec>;
  target: Readonly<Vec>;
  kills: number;
}
interface EventState {
  definition: EnvironmentalEventDefinition;
  ids: number[];
  view?: EnvironmentalEventView;
}
interface EventFrame {
  world: WorldSpace;
  routeDistanceMeters: number;
  threats: Threat[];
}

/** A scheduled flyby is independent of route rotation and ordinary attack steering. */
export class EnvironmentalEventSystem {
  private states: EventState[] = [];
  reset(definitions: readonly EnvironmentalEventDefinition[]) {
    this.states = definitions.map((definition) => ({ definition, ids: [] }));
  }
  get views(): readonly Readonly<EnvironmentalEventView>[] {
    return this.states.flatMap((state) => (state.view ? [state.view] : []));
  }
  advance(frame: EventFrame, dt: number, spawn: SpawnThreat) {
    for (const state of this.states) this.advanceEvent(state, frame, dt, spawn);
  }
  private advanceEvent(state: EventState, frame: EventFrame, dt: number, spawn: SpawnThreat) {
    const { definition: d } = state;
    const { world, routeDistanceMeters: progress } = frame;
    if (progress < d.prepareDistance || state.view?.phase === 'COMPLETE') return;
    const target = world.at(d.destination.distance, d.destination.lane, d.destination.height);
    const origin = {
      x: d.landmark.x,
      z: d.landmark.z,
      y: world.ground(d.landmark.x, d.landmark.z) + d.landmark.height,
    };
    if (d.emitterOffset) {
      origin.x += d.emitterOffset.x;
      origin.z += d.emitterOffset.z;
    } else offsetToEmitter(origin, target);
    // Authoring guard: a configuration cannot affect an unrelated geographical world.
    if (distance(origin, target) > 30) return;
    if (!state.view && progress < d.triggerDistance) {
      this.prepareFormation(state, frame, spawn);
      return;
    }
    const view = (state.view ??= {
      id: d.id,
      phase: 'TELEGRAPH',
      elapsed: 0,
      duration: d.duration,
      salvoSeconds: d.salvoSeconds,
      origin,
      target,
      kills: 0,
    });
    view.elapsed += dt;
    this.orientSalvo(state, frame, view);
    if (view.elapsed < d.warmup) return;
    view.phase = 'ACTIVE';
    this.applyDamage(state, frame, view);
    if (view.elapsed >= d.warmup + d.duration) {
      view.phase = 'COMPLETE';
      for (const threat of frame.threats)
        if (state.ids.includes(threat.id) && threat.hp > 0) threat.environmentFlight = undefined;
    }
  }
  private orientSalvo(state: EventState, frame: EventFrame, view: EnvironmentalEventView) {
    if (view.elapsed >= (state.definition.salvoSeconds ?? 0)) return;
    for (const threat of frame.threats)
      if (state.ids.includes(threat.id))
        threat.headingYaw = Math.atan2(view.origin.x - threat.x, view.origin.z - threat.z);
  }
  private applyDamage(state: EventState, frame: EventFrame, view: EnvironmentalEventView) {
    const { origin, target } = view;
    const { world } = frame;
    const d = state.definition;
    for (const threat of frame.threats) {
      if (!state.ids.includes(threat.id) || threat.hp <= 0 || threat.resolution) continue;
      if (!insideFlame(origin, target, threat, d.radius) || !world.lineClear(origin, threat))
        continue;
      threat.hp = 0;
      view.kills++;
    }
  }
  private prepareFormation(state: EventState, frame: EventFrame, spawn: SpawnThreat) {
    const { definition: d } = state;
    const { world, routeDistanceMeters: progress } = frame;
    if (progress > d.prepareDistance + 3) return;
    for (let i = state.ids.length; i < d.formation.length; i++) {
      const lane = d.destination.lane + d.formation[i];
      const start = world.at(d.destination.distance + 18, lane, d.destination.height);
      const end = world.at(d.destination.distance, lane, d.destination.height);
      if (world.solid(start, 0.5) || !world.lineClear(start, end)) break;
      const threat = spawn('scout', -60, lane, d.destination.height, 'scout');
      if (!threat) break;
      const seconds = (d.triggerDistance - progress) / 2.2 + d.warmup + 0.65;
      const velocity = scale(subtract(end, start), 1 / seconds);
      Object.assign(threat, start, {
        vx: velocity.x,
        vy: velocity.y,
        vz: velocity.z,
        environmentFlight: velocity,
        arrivalRemaining: undefined,
      });
      state.ids.push(threat.id);
    }
  }
}

export function insideFlame(origin: Vec, target: Vec, point: Vec, radius: number) {
  const axis = subtract(target, origin);
  const delta = subtract(point, origin);
  const along = dot(delta, axis) / Math.max(0.001, dot(axis, axis));
  return along >= 0 && along <= 1.15 && distance(delta, scale(axis, along)) <= radius;
}

function offsetToEmitter(origin: Vec, target: Vec) {
  const direction = subtract(target, origin);
  const length = Math.hypot(direction.x, direction.z);
  if (length > 0) {
    origin.x += (direction.x / length) * 0.85;
    origin.z += (direction.z / length) * 0.85;
  }
}
