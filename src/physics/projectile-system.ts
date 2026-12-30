import { targetingConfig } from '../config/targeting.ts';
import { combatConfig } from '../config/combat.ts';
import { impactTime } from '../projectiles.ts';
import type { Vec } from '../steering.ts';
import { add, approach, distance, normalize, scale, subtract } from './vector.ts';

export type ProjectileResolution =
  | 'DRONE_HIT'
  | 'CAPSULE_HIT'
  | 'BUILDING_HIT'
  | 'TERRAIN_HIT'
  | 'RANGE_EXPIRED'
  | 'PIERCING_CONTINUE';
export type ProjectileEvent = (reason: ProjectileResolution, point: Vec) => void;
export interface Projectile extends Vec {
  power: number;
  homingTarget?: number;
  vx?: number;
  vy?: number;
  vz?: number;
  penetration?: number;
  explosive?: boolean;
  electric?: boolean;
  hitIds?: number[];
  remainingRange?: number;
}

export interface Collider {
  kind?: 'DRONE_HIT' | 'CAPSULE_HIT';
  id: number;
  position: Vec;
  previous: Vec;
  radius: Vec;
  yaw?: number;
  planar?: boolean;
  stopOnHit?: boolean;
  alive(): boolean;
  acceptsImpact?(position: Vec): boolean;
  hit(damage: number, position: Vec, projectile: Projectile): void;
}

export function projectileVelocity(projectile: Pick<Projectile, 'vx' | 'vy' | 'vz'>): Vec {
  return {
    x: projectile.vx ?? 0,
    y: projectile.vy ?? 0,
    z: projectile.vz ?? -combatConfig.projectileSpeed,
  };
}

function interpolate(a: Vec, b: Vec, t: number): Vec {
  return add(a, scale(subtract(b, a), t));
}

export function firstSolidImpact(
  a: Vec,
  b: Vec,
  solid: (point: Vec, radius: number) => boolean,
): number {
  const count = Math.max(1, Math.ceil(distance(a, b) / 0.2));
  for (let i = 1; i <= count; i++) {
    if (!solid(interpolate(a, b, i / count), combatConfig.projectileRadius)) continue;
    let low = (i - 1) / count,
      high = i / count;
    for (let n = 0; n < 6; n++) {
      const mid = (low + high) / 2;
      if (solid(interpolate(a, b, mid), combatConfig.projectileRadius)) high = mid;
      else low = mid;
    }
    return high;
  }
  return Infinity;
}

function updateHoming(projectile: Projectile, dt: number, colliders: readonly Collider[]) {
  if (projectile.homingTarget === undefined) return;
  const target = colliders.find((c) => c.id === projectile.homingTarget && c.alive());
  if (!target) return;
  const heading = normalize(projectileVelocity(projectile));
  const desired = normalize(subtract(target.position, projectile));
  const velocity = scale(
    normalize(approach(heading, desired, dt * targetingConfig.homingTurnRate)),
    combatConfig.projectileSpeed,
  );
  Object.assign(projectile, { vx: velocity.x, vy: velocity.y, vz: velocity.z });
}

/** Relative swept AABB is conservative for an arbitrarily yawed ellipsoid. */
function outsideHull(start: Vec, end: Vec, target: Collider) {
  const r = Math.max(target.radius.x, target.radius.z);
  const outside = (a: number, b: number, extent: number) =>
    (a > extent && b > extent) || (a < -extent && b < -extent);
  return (
    outside(start.x - target.previous.x, end.x - target.position.x, r) ||
    outside(start.z - target.previous.z, end.z - target.position.z, r) ||
    (!target.planar &&
      outside(start.y - target.previous.y, end.y - target.position.y, target.radius.y))
  );
}

function orderedHits(
  projectile: Projectile,
  start: Vec,
  end: Vec,
  colliders: readonly Collider[],
  blockedAt: number,
) {
  const hits: { target: Collider; time: number }[] = [];
  for (const target of colliders) {
    if (
      !target.alive() ||
      projectile.hitIds?.includes(target.id) ||
      outsideHull(start, end, target)
    )
      continue;
    const relative = (p: Vec, center: Vec) => {
      const delta = subtract(p, center),
        angle = target.yaw ?? 0;
      const c = Math.cos(angle),
        s = Math.sin(angle);
      return {
        x: c * delta.x - s * delta.z,
        y: target.planar ? 0 : delta.y,
        z: s * delta.x + c * delta.z,
      };
    };
    const zero = { x: 0, y: 0, z: 0 };
    const time = impactTime(
      relative(start, target.previous),
      relative(end, target.position),
      zero,
      zero,
      target.radius,
    );
    if (
      time !== undefined &&
      time < blockedAt &&
      (target.acceptsImpact?.(interpolate(start, end, time)) ?? true)
    )
      hits.push({ target, time });
  }
  hits.sort((a, b) => a.time - b.time);
  return hits;
}

/** Resolve ordered swept hits, respecting solids and the projectile penetration budget. */
function resolveProjectileHits(
  projectile: Projectile,
  start: Vec,
  end: Vec,
  colliders: readonly Collider[],
  blockedAt: number,
  event?: ProjectileEvent,
) {
  const hits = orderedHits(projectile, start, end, colliders, blockedAt);
  for (const { target, time } of hits) {
    if (!target.alive()) continue;
    const point = interpolate(start, end, time);
    const visualPoint = target.planar
      ? { ...point, y: interpolate(target.previous, target.position, time).y }
      : point;
    target.hit(projectile.power, visualPoint, projectile);
    event?.(target.kind ?? 'DRONE_HIT', visualPoint);
    if (target.stopOnHit || (projectile.penetration ?? 0) <= 0) {
      Object.assign(projectile, point);
      return false;
    }
    event?.('PIERCING_CONTINUE', point);
    projectile.penetration = (projectile.penetration ?? 0) - 1;
    (projectile.hitIds ??= []).push(target.id);
  }
  return true;
}

/** Integrates world velocity; only explicitly homing shots may steer. */
export function advanceProjectile(
  projectile: Projectile,
  dt: number,
  colliders: readonly Collider[],
  solid: (point: Vec, radius: number) => boolean,
  exactImpact?: (a: Vec, b: Vec, radius: number) => number,
  event?: ProjectileEvent,
  solidKind?: (point: Vec, radius: number) => 'BUILDING_HIT' | 'TERRAIN_HIT' | undefined,
): boolean {
  const start = { x: projectile.x, y: projectile.y, z: projectile.z };
  updateHoming(projectile, dt, colliders);
  const displacement = scale(projectileVelocity(projectile), dt);
  const remaining = projectile.remainingRange ?? combatConfig.projectileRange;
  if (remaining <= 1e-7) {
    event?.('RANGE_EXPIRED', start);
    return false;
  }
  const length = distance(start, add(start, displacement));
  const end = add(start, scale(displacement, length > remaining ? remaining / length : 1));
  const blockedAt = Math.min(
    firstSolidImpact(start, end, solid),
    exactImpact?.(start, end, combatConfig.projectileRadius) ?? Infinity,
  );
  if (!resolveProjectileHits(projectile, start, end, colliders, blockedAt, event)) return false;
  if (blockedAt !== Infinity) {
    const point = interpolate(start, end, blockedAt);
    Object.assign(projectile, point);
    event?.(solidKind?.(point, combatConfig.projectileRadius) ?? 'BUILDING_HIT', point);
    return false;
  }
  Object.assign(projectile, end);
  projectile.remainingRange = remaining - distance(start, end);
  const alive = projectile.remainingRange > 1e-7;
  if (!alive) event?.('RANGE_EXPIRED', end);
  return alive;
}
