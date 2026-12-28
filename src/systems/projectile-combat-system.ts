import { targetingConfig } from '../config/targeting.ts';
import { combatConfig } from '../config/combat.ts';
import type { Threat, Barrier } from '../ascension.ts';
import type { WorldSpace } from '../world/world-space.ts';
import type { Vec } from '../steering.ts';
import { distance } from '../physics/vector.ts';
import { advanceProjectile, type Collider, type Projectile } from '../physics/projectile-system.ts';
export interface ProjectileFrame {
  player: Vec;
  world: WorldSpace;
  previous: ReadonlyMap<number, Vec>;
  threats: Threat[];
  barriers: Barrier[];
  level: number;
  nearby: (point: Vec) => Threat[];
  effect: (point: Vec, size?: number) => void;
  obstacle?: (x: number, y: number, z: number, radius: number) => boolean;
}
/** Construct current collision targets and resolve bounded splash damage. */
export class ProjectileCombatSystem {
  advance(bolts: Projectile[], dt: number, frame: ProjectileFrame) {
    if (!bolts.length) return bolts;
    const colliders: Collider[] = [];
    for (const t of frame.threats) {
      const tolerance = Math.min(0.18, distance(frame.player, t) * 0.003);
      colliders.push({
        id: t.id,
        position: t,
        previous: frame.previous.get(t.id) ?? t,
        radius: {
          x: t.radius + 0.13 + tolerance,
          y: t.radius + targetingConfig.verticalTolerance,
          z: t.radius + 0.2,
        },
        alive: () => t.hp > 0 && !t.resolution,
        acceptsImpact: (point) => frame.world.lineClear(point, t),
        hit: (power, point, projectile) => this.hit(t, power, point, frame, projectile),
      });
    }
    for (const t of frame.barriers)
      colliders.push({
        id: t.id,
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
      frame.world.solid(p, r) || !!frame.obstacle?.(p.x, p.y, p.z, r);
    return bolts.filter((b) =>
      advanceProjectile(b, dt, colliders, solid, (a, b, r) => frame.world.sweepFootprints(a, b, r)),
    );
  }
  private hit(
    t: Threat,
    power: number,
    point: Vec,
    frame: ProjectileFrame,
    projectile: Projectile,
  ) {
    t.hp -= power;
    frame.effect(point);
    const protectedByShield = frame
      .nearby(t)
      .some(
        (other) =>
          other !== t && other.archetype === 'shield' && other.hp > 0 && distance(other, t) < 3,
      );
    if (protectedByShield) t.hp += power * 0.3;
    if (projectile.explosive || projectile.electric) {
      const candidates = frame
        .nearby(t)
        .filter(
          (other) =>
            other !== t &&
            other.hp > 0 &&
            !other.resolution &&
            distance(other, t) <= 2.4 &&
            frame.world.lineClear(t, other),
        )
        .sort((a, b) => distance(a, t) - distance(b, t));
      for (const other of candidates.slice(0, projectile.explosive ? 3 : 1)) {
        other.hp -= power * (projectile.explosive ? 0.5 : 0.4);
        frame.effect(other, projectile.explosive ? 0.8 : 0.35);
      }
    }
    if (t.kind !== 'scout' || t.hp > 0 || projectile.explosive || projectile.electric) return;
    const nearby = frame
      .nearby(t)
      .filter(
        (other) =>
          other !== t &&
          other.kind === 'scout' &&
          other.hp > 0 &&
          !other.resolution &&
          distance(other, t) <= combatConfig.scoutSplashRadius,
      )
      .sort((a, b) => distance(a, t) - distance(b, t))[0];
    if (nearby) {
      nearby.hp -= frame.level === 1 ? nearby.hp : power * 0.5;
      frame.effect(nearby, 0.55);
    }
  }
}
