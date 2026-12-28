import type { Progression } from '../progression.ts';

export type TargetingMode =
  'FORWARD_ONLY' | 'FIXED_SPREAD' | 'AIM_ASSIST' | 'AUTO_TARGET' | 'HOMING' | 'AUTONOMOUS_TURRET';
export const targetingConfig = Object.freeze({
  defaultMode: 'FORWARD_ONLY' as TargetingMode,
  verticalTolerance: 0.18,
  homingTurnRate: 2.5,
});
/** Technology is explicitly earned; no level, damage or armor automatically unlocks targeting. */
export function targetingMode(p: Progression): TargetingMode {
  if (p.unlockedAbilities.includes('homing')) return 'HOMING';
  if (p.unlockedAbilities.includes('auto-target')) return 'AUTO_TARGET';
  if (p.unlockedAbilities.includes('aim-assist')) return 'AIM_ASSIST';
  return p.projectileCount >= 3 ? 'FIXED_SPREAD' : targetingConfig.defaultMode;
}
