import type { Threat } from '../ascension.ts';
import type { WorldSpace } from '../world/world-space.ts';
import { DroneGrid } from '../drone-grid.ts';
import { moveGuardian } from '../campaign/sector-guardian-controller.ts';
import { terrainSlopeDirection } from '../physics/terrain-slope-sampler.ts';
import { updateFlight } from './drone-ai.ts';
import { AttackSlots } from './attack-slots.ts';
import { distance, dot, scale, subtract } from '../physics/vector.ts';
import type { Vec } from '../steering.ts';
export interface DroneFrame {
  player: Vec;
  previousPlayer: Vec;
  forward: Vec;
  world: WorldSpace;
  speedScale: number;
  trackAfter: number;
  activeLimit: number;
  routeDistance?: number;
  lane?: number;
  visible?: (t: Threat) => boolean;
}
export class DroneMovementSystem {
  private readonly grid = new DroneGrid<Threat>();
  nearby(position: Vec) {
    return this.grid.nearby(position);
  }
  advance(
    threats: Threat[],
    dt: number,
    frame: DroneFrame,
    effect: (point: Vec, size: number) => void,
  ) {
    const { player, previousPlayer, forward, world, visible } = frame;
    const velocity = scale(subtract(player, previousPlayer), 1 / dt);
    const previous = new Map<number, Vec>();
    const slopeDirection =
      frame.routeDistance === undefined
        ? forward
        : terrainSlopeDirection(world, frame.routeDistance, frame.lane ?? 0);
    const slope = slopeDirection.y / Math.max(0.01, Math.hypot(slopeDirection.x, slopeDirection.z));
    const slots = new AttackSlots(frame.activeLimit, threats);
    for (const t of threats) {
      if (t.hp <= 0 || t.resolution) continue;
      previous.set(t.id, { x: t.x, y: t.y, z: t.z });
      const delta = subtract(t, player),
        ahead = dot(delta, forward),
        gap = distance(t, player);
      const readable =
        ahead > 0 &&
        (visible ? visible(t) : gap < 50 && ahead > gap * 0.55) &&
        (gap > 20 || world.lineClear(player, t));
      if (t.bossPart) {
        t.age += dt;
        t.readable = readable ? t.readable + dt : 0;
        moveGuardian(t, world, dt);
        continue;
      }
      const wasApproaching = t.state === 'APPROACH' || t.state === 'REPOSITION';
      updateFlight(t, dt, {
        player,
        velocity,
        forward,
        readable,
        speedScale: frame.speedScale,
        trackAfter: frame.trackAfter,
        mayTrack: slots.available(t),
        engagementHeight: player.y + slope * ahead,
        terrainSlope: slope,
      });
      if (wasApproaching && t.state === 'TRACK') slots.reserve(t);
    }
    this.grid.separate(threats, dt);
    for (const t of threats) this.resolveEnvironment(t, world, previous.get(t.id), dt, effect);
    this.grid.rebuild(threats);
    return previous;
  }
  private resolveEnvironment(
    t: Threat,
    world: WorldSpace,
    old: Vec | undefined,
    dt: number,
    effect: (point: Vec, size: number) => void,
  ) {
    if (t.resolution || t.bossPart) return;
    t.y = Math.max(t.y, world.surfaceHeight(t.x, t.z) + t.radius + 0.06);
    if (!world.solid(t, t.radius)) return;
    if (old) {
      t.x = old.x;
      t.z = old.z;
      t.y = old.y + dt * 3;
      t.vy = Math.max(t.vy, 2);
    }
    if (!old || world.solid(t, t.radius)) {
      t.resolution = 'ENVIRONMENT_COLLISION';
      effect(t, 0.8);
    }
  }
}
