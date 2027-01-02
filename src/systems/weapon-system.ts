import { targetingMode } from '../config/targeting.ts';
import { combatConfig } from '../config/combat.ts';
import {
  selectWeapon,
  standardFirePattern,
  weaponDefinitions,
  weaponMount,
  walkingWeaponMount,
  alejaMuzzleLengths,
  alejaWeaponMount,
  type WeaponDefinition,
} from '../config/weapons.ts';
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
  private readonly definitions: readonly WeaponDefinition[];
  constructor(definitions: readonly WeaponDefinition[] = weaponDefinitions) {
    this.definitions = definitions;
  }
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
    walking = false,
  ): Projectile[] {
    const size = progression.physicalHeight / 1.7;
    const mount = walking
      ? level === 2
        ? alejaWeaponMount
        : walkingWeaponMount
      : { ...weaponMount, lateral: 0 };
    const base = add(
      add(
        add(foot, { x: 0, y: mount.height * size, z: 0 }),
        scale(rightOf(forward), mount.lateral * size),
      ),
      scale(forward, mount.forward * size),
    );
    const mode = targetingMode(progression);
    const direction = this.aim.update(base, forward, targets, dt, mode);
    this.cooldown -= dt;
    if (this.cooldown > 0) return [];
    this.cooldown = 1 / progression.fireRate;
    this.count++;
    const right = normalize(rightOf(direction));

    const penetration = progression.unlockedAbilities.includes('pierce') ? 1 : 0;
    const weapon = selectWeapon(progression, level, this.definitions);
    const pattern = (weapon.firePattern ?? standardFirePattern)(progression);
    return Array.from({ length: pattern.count }, (_, i) => {
      const offset = pattern.offset(i) * size * (level === 2 ? 0.077 / weaponMount.spacing : 1);
      const origin = add(
        add(base, scale(right, offset)),
        scale(
          direction,
          (level === 2
            ? (alejaMuzzleLengths[weapon.model] ?? weapon.muzzleLength)
            : weapon.muzzleLength) * size,
        ),
      );
      const spread = pattern.spread(i);
      const velocity = scale(
        normalize(add(direction, scale(right, spread))),
        weapon.projectileSpeed ?? combatConfig.projectileSpeed,
      );
      return {
        ...origin,
        homingTarget: mode === 'HOMING' ? this.aim.selectedTarget : undefined,
        explosive: progression.unlockedAbilities.includes('explosive'),
        electric: progression.unlockedAbilities.includes('electricity'),
        power: progression.projectileDamage * (weapon.damageMultiplier ?? 1),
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
