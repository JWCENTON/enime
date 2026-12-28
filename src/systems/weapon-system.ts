import { targetingMode } from '../config/targeting.ts';
import { combatConfig } from '../config/combat.ts';
import { muzzleLength, weaponMount } from '../config/weapons.ts';
import { AimController } from '../physics/aim-controller.ts';
import type { AimTarget } from '../physics/aim-controller.ts';
import type { Projectile } from '../physics/projectile-system.ts';
import type { Progression } from '../progression.ts';
import type { Vec } from '../steering.ts';
import { add, normalize, rightOf, scale } from '../physics/vector.ts';
/** Own firing cooldown, aim and immutable launch velocity. */
export class WeaponSystem {
  readonly aim = new AimController();
  private cooldown = 0;
  private count = 0;
  get shotsFired() {
    return this.count;
  }
  reset(forward: Vec) {
    this.cooldown = 0;
    this.count = 0;
    this.aim.reset(forward);
  }
  fire(
    dt: number,
    foot: Vec,
    forward: Vec,
    progression: Progression,
    level: number,
    targets: readonly AimTarget[],
  ): Projectile[] {
    const size = progression.physicalHeight / 1.7;
    const base = add(
      add(foot, { x: 0, y: weaponMount.height * size, z: 0 }),
      scale(forward, weaponMount.forward * size),
    );
    const mode = targetingMode(progression);
    const direction = this.aim.update(base, forward, targets, dt, mode);
    this.cooldown -= dt;
    if (this.cooldown > 0) return [];
    this.cooldown = 1 / progression.fireRate;
    this.count++;
    const right = normalize(rightOf(direction));

    const penetration = progression.unlockedAbilities.includes('pierce') ? 1 : 0;
    return Array.from({ length: progression.projectileCount }, (_, i) => {
      const offset = (i - (progression.projectileCount - 1) / 2) * weaponMount.spacing * size;
      const origin = add(
        add(base, scale(right, offset)),
        scale(direction, muzzleLength(progression, level) * size),
      );
      const spread = progression.projectileCount >= 3 ? (i - 1) * 0.045 : 0;
      const velocity = scale(
        normalize(add(direction, scale(right, spread))),
        combatConfig.projectileSpeed,
      );
      return {
        ...origin,
        homingTarget: mode === 'HOMING' ? this.aim.selectedTarget : undefined,
        explosive: progression.unlockedAbilities.includes('explosive'),
        electric: progression.unlockedAbilities.includes('electricity'),
        power: progression.projectileDamage,
        vx: velocity.x,
        vy: velocity.y,
        vz: velocity.z,
        remainingRange: combatConfig.projectileRange,
        penetration,
        hitIds: [],
      };
    });
  }
}
