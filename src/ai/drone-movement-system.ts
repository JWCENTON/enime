import type { Threat } from '../ascension.ts';
import type { WorldSpace } from '../world/world-space.ts';
import { DroneGrid } from '../drone-grid.ts';
import { moveGuardian, moveAvenueEscort } from '../campaign/sector-guardian-controller.ts';
import { updateFlight } from './drone-ai.ts';
import { AttackSlots } from './attack-slots.ts';
import { distance, dot, scale, subtract } from '../physics/vector.ts';
import type { Vec } from '../steering.ts';
import { affectedByPulse } from '../systems/star-avenue.ts';
export interface DroneFrame {
  pulse?: boolean;
  detonateOnRelease?: boolean;
  guardianLaser?: boolean;
  player: Vec;
  previousPlayer: Vec;
  forward: Vec;
  world: WorldSpace;
  speedScale: number;
  trackAfter: number;
  activeLimit: number;
  lockedCharge?: boolean;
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
    const { player, previousPlayer, world } = frame;
    const velocity = scale(subtract(player, previousPlayer), 1 / dt);
    const previous = new Map<number, Vec & { headingYaw?: number }>();
    const slots = new AttackSlots(frame.activeLimit, threats);
    let released = false;
    for (const t of threats) {
      if (!this.isActive(t)) continue;
      if (frame.detonateOnRelease && !frame.pulse && t.pulseSuspended && affectedByPulse(t)) {
        // Normal death resolution owns the explosion. Never let a released drone hit the pilot.
        t.pulseSuspended = undefined;
        t.laser = undefined;
        t.hp = 0;
        released = true;
        continue;
      }
      previous.set(t.id, { x: t.x, y: t.y, z: t.z, headingYaw: t.headingYaw });
      this.advanceThreat(t, dt, frame, velocity, slots);
    }
    this.grid.separate(
      frame.pulse
        ? threats.filter((t) => !affectedByPulse(t))
        : frame.lockedCharge
          ? threats.filter((t) => !t.environmentFlight && !t.arrivalRemaining)
          : released
            ? threats.filter((t) => t.hp > 0)
            : threats,
      dt,
    );
    for (const t of threats)
      if (t.hp > 0 && !(frame.pulse && affectedByPulse(t)))
        this.resolveEnvironment(t, world, previous.get(t.id), dt, effect, frame.lockedCharge);
    this.grid.rebuild(threats);
    return previous;
  }
  private advanceThreat(
    t: Threat,
    dt: number,
    frame: DroneFrame,
    velocity: Vec,
    slots: AttackSlots,
  ) {
    const { player, forward, world } = frame;
    const readable = this.readable(
      t,
      frame,
      dot(subtract(t, player), forward),
      distance(t, player),
    );
    if (frame.guardianLaser && this.advanceArrival(t, dt)) return;
    if (t.escortGuardianId !== undefined) {
      moveAvenueEscort(t, world, dt);
      return;
    }
    if (frame.pulse && affectedByPulse(t)) {
      this.suspendAttack(t);
      return;
    }
    if (t.pulseSuspended) {
      t.pulseSuspended = undefined;
      t.headingYaw = undefined;
    }
    if (this.advanceArrival(t, dt)) return;
    if (t.environmentFlight) {
      t.age += dt;
      t.x += t.environmentFlight.x * dt;
      t.y += t.environmentFlight.y * dt;
      t.z += t.environmentFlight.z * dt;
      return;
    }
    if (this.holdLaser(t, frame, readable, dt)) return;
    if (t.bossPart) {
      t.age += dt;
      t.readable = readable ? t.readable + dt : 0;
      moveGuardian(t, world, dt);
      return;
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
      lockedCharge: frame.lockedCharge,
    });
    if (wasApproaching && t.state === 'TRACK') slots.reserve(t);
  }
  private advanceArrival(t: Threat, dt: number) {
    if (!t.arrivalRemaining || t.arrivalRemaining <= 0) return false;
    t.arrivalRemaining = Math.max(0, t.arrivalRemaining - dt);
    return true;
  }
  private suspendAttack(t: Threat) {
    t.readable = t.telegraph = 0;
    t.headingYaw ??= Math.atan2(t.vx, t.vz);
    t.vx = t.vy = t.vz = 0;
    t.pulseSuspended = true;
    t.committedDirection = undefined;
    t.laser = undefined;
    if (t.state === 'INTERCEPT' || t.state === 'ATTACK_TELEGRAPH') t.state = 'TRACK';
  }
  private holdLaser(t: Threat, frame: DroneFrame, readable: boolean, dt: number) {
    if (!frame.lockedCharge && !(frame.guardianLaser && t.bossPart === 'guardian')) return false;
    if (t.laser?.phase !== 'WARNING') {
      if (t.bossPart || readable)
        t.headingYaw = Math.atan2(frame.player.x - t.x, frame.player.z - t.z);
      return false;
    }
    t.age += dt;
    t.readable = readable ? t.readable + dt : 0;
    t.vx = t.vy = t.vz = 0;
    return true;
  }
  private readable(t: Threat, frame: DroneFrame, ahead: number, gap: number) {
    return (
      ahead > 0 &&
      (frame.visible ? frame.visible(t) : gap < 50 && ahead > gap * 0.55) &&
      ((!frame.lockedCharge && gap > 20) || frame.world.lineClear(frame.player, t))
    );
  }
  private isActive(threat: Threat) {
    return threat.hp > 0 && !threat.resolution;
  }
  private resolveEnvironment(
    t: Threat,
    world: WorldSpace,
    old: Vec | undefined,
    dt: number,
    effect: (point: Vec, size: number) => void,
    swept = false,
  ) {
    if (
      t.resolution ||
      t.bossPart ||
      t.escortGuardianId !== undefined ||
      t.environmentFlight ||
      t.arrivalRemaining
    )
      return;
    t.y = Math.max(t.y, world.surfaceHeight(t.x, t.z) + t.radius + 0.06);
    if (
      !world.solid(t, t.radius) &&
      (!swept || !old || world.sweepFootprints(old, t, t.radius) === Infinity)
    )
      return;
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
