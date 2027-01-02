import type { Progression } from '../progression.ts';
export interface FirePattern {
  readonly count: number;
  offset(index: number): number;
  spread(index: number): number;
}
export interface WeaponDefinition {
  readonly model: string;
  readonly muzzleLength: number;
  readonly firePattern?: (progression: Progression) => FirePattern;
  readonly projectileSpeed?: number;
  readonly damageMultiplier?: number;
  readonly available: (
    p: Pick<Progression, 'projectileCount' | 'weaponLevel'>,
    level: number,
  ) => boolean;
}
const tier = (
  model: string,
  length: number,
  minLevel: number,
  minWeaponLevel: number,
): WeaponDefinition => ({
  model,
  muzzleLength: length * 0.91,
  available: (p, l) => l >= minLevel && p.weaponLevel >= minWeaponLevel,
});
/** Selection order is the original explicit precedence, including multi-shot variants. */
export const weaponDefinitions: readonly WeaponDefinition[] = [
  {
    model: 'weapon-triple-pistol',
    muzzleLength: 0.45 * 0.91,
    available: (p) => p.projectileCount >= 3,
  },
  {
    model: 'weapon-dual-pistol',
    muzzleLength: 0.4 * 0.91,
    available: (p) => p.projectileCount === 2,
  },
  tier('weapon-plasma', 0.8, 50, 15),
  tier('weapon-minigun', 0.82, 35, 12),
  tier('weapon-railgun', 0.95, 25, 9),
  tier('weapon-assault', 0.76, 15, 7),
  tier('weapon-smg', 0.58, 8, 5),
  {
    model: 'weapon-reinforced-pistol',
    muzzleLength: 0.43 * 0.91,
    available: (p) => p.weaponLevel > 1,
  },
  { model: 'weapon-pistol', muzzleLength: 0.32 * 0.91, available: () => true },
];
export function selectWeapon(
  p: Pick<Progression, 'projectileCount' | 'weaponLevel'>,
  level: number,
  definitions: readonly WeaponDefinition[] = weaponDefinitions,
) {
  return (
    definitions.find((d) => d.available(p, level)) ??
    weaponDefinitions[weaponDefinitions.length - 1]
  );
}
export function weaponModel(
  p: Pick<Progression, 'projectileCount' | 'weaponLevel'>,
  level: number,
) {
  return selectWeapon(p, level).model;
}
export const weaponSockets: Readonly<Record<string, number>> = Object.freeze(
  Object.fromEntries(weaponDefinitions.map((d) => [d.model, d.muzzleLength])),
);
export const alejaWeaponMount = Object.freeze({ height: 1.391, forward: 0.59556, lateral: 0.214 });
export const alejaMuzzleLengths: Readonly<Record<string, number>> = Object.freeze({
  'weapon-pistol': 0.322,
  'weapon-reinforced-pistol': 0.432,
  'weapon-dual-pistol': 0.402,
  'weapon-triple-pistol': 0.452,
});
export const weaponMount = Object.freeze({ height: 0.98, forward: 0.3, spacing: 0.09 });
/** Measured from the owner-supplied WalkFire grip/socket over five phases of both pilots. */
export const walkingWeaponMount = Object.freeze({ height: 1.375, forward: 0.6656, lateral: 0.214 });
export function standardFirePattern(progression: Progression): FirePattern {
  return {
    count: progression.projectileCount,
    offset: (index) => (index - (progression.projectileCount - 1) / 2) * weaponMount.spacing,
    spread: (index) => (progression.projectileCount >= 3 ? (index - 1) * 0.045 : 0),
  };
}
export function muzzleLength(
  p: Pick<Progression, 'projectileCount' | 'weaponLevel'>,
  level: number,
) {
  return selectWeapon(p, level).muzzleLength;
}
