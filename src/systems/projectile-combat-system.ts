import { guardianLights, lightPosition, lightFlashSeconds } from '../config/guardian-lights.ts';
import { armoredGuardian, iskraCombatActive } from '../config/iskra.ts';
import { projectileHull, avenueProjectileHull } from '../config/projectile-hulls.ts';
import { combatConfig } from '../config/combat.ts';
import type { Threat, Barrier, CombatEffectKind } from '../ascension.ts';
import type { WorldSpace } from '../world/world-space.ts';
import type { Vec } from '../steering.ts';
import { distance } from '../physics/vector.ts';
import {
  advanceProjectile,
  type Collider,
  type Projectile,
  type ProjectileResolution,
} from '../physics/projectile-system.ts';
export interface ProjectileFrame {
  player: Vec;
  world: WorldSpace;
  previous: ReadonlyMap<number, Vec>;
  threats: Threat[];
  barriers: Barrier[];
  level: number;
  wawel?: boolean;
  avenue?: boolean;
  nearby: (point: Vec) => Threat[];
  effect: (point: Vec, size?: number, kind?: CombatEffectKind) => void;
  obstacle?: (x: number, y: number, z: number, radius: number) => boolean;
}
/** Construct current collision targets and resolve bounded splash damage. */
export class ProjectileCombatSystem {
  lastBlocker?: Readonly<{ id?: string; kind?: string; distance: number }>;
  readonly resolutions: Record<ProjectileResolution, number> = {
    DRONE_HIT: 0,
    CAPSULE_HIT: 0,
    BUILDING_HIT: 0,
    TERRAIN_HIT: 0,
    RANGE_EXPIRED: 0,
    PIERCING_CONTINUE: 0,
  };
  private addGuardianColliders(
    colliders: Collider[],
    t: Threat,
    previous: Vec,
    yaw: number,
    alive: () => boolean,
    clear: (point: Vec) => boolean,
    frame: ProjectileFrame,
  ) {
    const oldYaw = (previous as Vec & { headingYaw?: number }).headingYaw ?? yaw;
    for (const light of guardianLights) {
      const position = lightPosition(t, yaw, light);
      const r = light.radius;
      colliders.push({
        id: t.id,
        kind: 'DRONE_HIT',
        planar: true,
        stopOnHit: true,
        position,
        previous: lightPosition(previous, oldYaw, light),
        radius: { x: r, y: r, z: r },
        alive,
        acceptsImpact: (point) =>
          clear(point) &&
          (light.id !== 'eye' ||
            (point.x - t.x) * Math.sin(yaw) + (point.z - t.z) * Math.cos(yaw) > 0),
        hit: (power, point) => {
          if (power <= 0) return;
          t.hp = Math.max(0, t.hp - power);
          t.guardianFlashUntil = t.age + lightFlashSeconds;
          frame.effect(point, 0.15, 'guardian-eye');
        },
      });
    }
    // Keep the wings solid behind the LEDs. A single enclosing ellipsoid
    // would intercept a forward shot before it could reach the rear pair.
    for (const side of [-1, 1]) {
      const guard = { id: 'wing', x: side * 1.22, y: 0, z: -0.68, radius: 0 };
      colliders.push({
        id: t.id,
        kind: 'DRONE_HIT',
        planar: true,
        stopOnHit: true,
        position: lightPosition(t, yaw, guard),
        previous: lightPosition(previous, oldYaw, guard),
        radius: { x: 0.59, y: 0.4, z: 0.32 },
        yaw,
        alive,
        acceptsImpact: clear,
        hit: (_power, point) => frame.effect(point, 0.1, 'guardian-armor'),
      });
    }
  }
  private hull(t: Threat, frame: ProjectileFrame, guarded: boolean) {
    return guarded
      ? { x: 0.83, y: 0.65, z: 1.04 }
      : frame.wawel && t.kind === 'scout'
        ? { x: 0.605, y: 0.32, z: 0.48 }
        : frame.avenue
          ? avenueProjectileHull(t)
          : projectileHull(t.kind, t.archetype);
  }
  advance(bolts: Projectile[], dt: number, frame: ProjectileFrame) {
    if (!bolts.length) return bolts;
    const colliders: Collider[] = [];
    for (const t of frame.threats) {
      const guarded = !!frame.wawel && armoredGuardian(t, frame.level);
      const previous = frame.previous.get(t.id) ?? t;
      const yaw = t.headingYaw ?? Math.atan2(t.vx || 0, t.vz || 0);
      const alive = () =>
        t.hp > 0 &&
        !t.resolution &&
        !t.environmentFlight &&
        !t.arrivalRemaining &&
        (!frame.wawel ||
          t.kind === 'missile' ||
          iskraCombatActive(t, frame.world.surfaceHeight(t.x, t.z)));
      const clear = (point: Vec) => frame.world.ballisticClear(point, t);
      if (guarded) this.addGuardianColliders(colliders, t, previous, yaw, alive, clear, frame);
      colliders.push({
        id: t.id,
        kind: 'DRONE_HIT',
        planar: true,
        position: t,
        previous,
        radius: this.hull(t, frame, guarded),
        yaw,
        alive,
        stopOnHit: guarded || (t.barrierHp ?? 0) > 0 || (t.escortRemaining ?? 0) > 0,
        acceptsImpact: clear,
        hit: (power, point, projectile) =>
          guarded
            ? frame.effect(point, 0.1, 'guardian-armor')
            : this.hit(t, power, point, frame, projectile),
      });
    }
    for (const t of frame.barriers)
      colliders.push({
        id: t.id,
        kind: 'CAPSULE_HIT',
        planar: true,
        position: t,
        previous: t,
        radius: { x: combatConfig.capsuleRadius, y: 1.13, z: combatConfig.capsuleRadius },
        alive: () => t.hp > 0,
        hit: (power, point) => {
          t.hp -= power;
          frame.effect(point, t.hp <= 0 ? 0.8 : undefined);
        },
      });
    const solid = (p: Vec, r: number) =>
      (!frame.wawel && frame.world.solidKind(p, r) === 'BUILDING_HIT') ||
      !!frame.obstacle?.(p.x, p.y, p.z, r);
    return bolts.filter((b) => {
      let blocker: typeof this.lastBlocker;
      return advanceProjectile(
        b,
        dt,
        colliders,
        solid,
        (a, b, r) => {
          const hit = frame.world.footprintImpact(a, b, r, true);
          if (hit.blocker)
            blocker = {
              id: hit.blocker.id,
              kind: hit.blocker.kind,
              distance: distance(a, b) * hit.time,
            };
          return hit.time;
        },
        (reason, point) => {
          this.resolutions[reason]++;
          if (reason === 'BUILDING_HIT')
            this.lastBlocker = {
              ...(blocker ?? { kind: 'custom obstacle' }),
              distance: distance(frame.player, point),
            };
          if (reason === 'TERRAIN_HIT' || reason === 'BUILDING_HIT') frame.effect(point);
        },
        () => 'BUILDING_HIT',
      );
    });
  }
  private hit(
    t: Threat,
    power: number,
    point: Vec,
    frame: ProjectileFrame,
    projectile: Projectile,
  ) {
    if (frame.avenue && t.bossPart === 'guardian') t.guardianFlashUntil = t.age + lightFlashSeconds;
    if (this.blockProtection(t, power, point, frame)) return;
    t.hp -= power;
    frame.effect(point);
    const protectedByShield = frame
      .nearby(t)
      .some(
        (other) =>
          other !== t && other.archetype === 'shield' && other.hp > 0 && distance(other, t) < 3,
      );
    if (protectedByShield) t.hp += power * 0.3;
    this.specialSplash(t, power, frame, projectile);
    if (t.kind !== 'scout' || t.hp > 0 || projectile.explosive || projectile.electric) return;
    this.scoutSplash(t, power, frame);
  }
  private blockProtection(t: Threat, power: number, point: Vec, frame: ProjectileFrame) {
    if ((t.barrierHp ?? 0) > 0) {
      t.barrierHp = Math.max(0, (t.barrierHp ?? 0) - power);
      if (frame.avenue && t.bossPart === 'guardian' && t.barrierHp === 0) t.escortRemaining = 2;
      frame.effect(point, t.barrierHp === 0 ? 1.05 : 0.23, 'shield-block');
      return true;
    }
    if ((t.escortRemaining ?? 0) > 0) {
      frame.effect(point, 0.23, 'shield-block');
      return true;
    }
    return false;
  }
  private specialSplash(t: Threat, power: number, frame: ProjectileFrame, projectile: Projectile) {
    if (projectile.explosive || projectile.electric) {
      const candidates = frame
        .nearby(t)
        .filter(
          (other) =>
            other !== t &&
            other.hp > 0 &&
            !other.barrierHp &&
            !other.escortRemaining &&
            !other.resolution &&
            !other.environmentFlight &&
            (!frame.avenue || !other.arrivalRemaining) &&
            (!frame.wawel || !armoredGuardian(other, frame.level)) &&
            (!frame.wawel ||
              iskraCombatActive(other, frame.world.surfaceHeight(other.x, other.z))) &&
            distance(other, t) <= 2.4 &&
            frame.world.lineClear(t, other),
        )
        .sort((a, b) => distance(a, t) - distance(b, t));
      for (const other of candidates.slice(0, projectile.explosive ? 3 : 1)) {
        other.hp -= power * (projectile.explosive ? 0.5 : 0.4);
        frame.effect(other);
      }
    }
  }
  private scoutSplash(t: Threat, power: number, frame: ProjectileFrame) {
    const nearby = frame
      .nearby(t)
      .filter(
        (other) =>
          other !== t &&
          other.kind === 'scout' &&
          !other.barrierHp &&
          !other.escortRemaining &&
          other.hp > 0 &&
          !other.resolution &&
          !other.environmentFlight &&
          (!frame.avenue || !other.arrivalRemaining) &&
          distance(other, t) <= combatConfig.scoutSplashRadius &&
          (!frame.wawel ||
            (iskraCombatActive(other, frame.world.surfaceHeight(other.x, other.z)) &&
              frame.world.lineClear(t, other))),
      )
      .sort((a, b) => distance(a, t) - distance(b, t))[0];
    if (nearby) {
      nearby.hp -= frame.level === 1 ? nearby.hp : power * 0.5;
      frame.effect(nearby);
    }
  }
}
