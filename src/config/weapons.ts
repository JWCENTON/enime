import type { Progression } from '../progression.ts';
export function weaponModel(p: Progression, level: number) {
  if (p.projectileCount >= 3) return 'weapon-triple-pistol';
  if (p.projectileCount === 2) return 'weapon-dual-pistol';
  if (level >= 50 && p.weaponLevel >= 15) return 'weapon-plasma';
  if (level >= 35 && p.weaponLevel >= 12) return 'weapon-minigun';
  if (level >= 25 && p.weaponLevel >= 9) return 'weapon-railgun';
  if (level >= 15 && p.weaponLevel >= 7) return 'weapon-assault';
  if (level >= 8 && p.weaponLevel >= 5) return 'weapon-smg';
  return p.weaponLevel > 1 ? 'weapon-reinforced-pistol' : 'weapon-pistol';
}

export const weaponSockets: Readonly<Record<string, number>> = Object.freeze({
  'weapon-pistol': 0.32 * 0.91,
  'weapon-reinforced-pistol': 0.43 * 0.91,
  'weapon-dual-pistol': 0.4 * 0.91,
  'weapon-triple-pistol': 0.45 * 0.91,
  'weapon-smg': 0.58 * 0.91,
  'weapon-assault': 0.76 * 0.91,
  'weapon-railgun': 0.95 * 0.91,
  'weapon-minigun': 0.82 * 0.91,
  'weapon-plasma': 0.8 * 0.91,
});
export const weaponMount = Object.freeze({ height: 0.98, forward: 0.3, spacing: 0.09 });
export function muzzleLength(p: Progression, level: number) {
  return weaponSockets[weaponModel(p, level)] ?? weaponSockets['weapon-pistol'];
}
