import { campaignRegistry } from '../campaign/campaign-registry.ts';
/** Chapter difficulty is authored independently of the unbounded post-chapter campaign. */
export const krakowDifficulty = Object.freeze({
  baseImpactScale: 0.36,
  earlyStreetImpactScales: [0.34, 0.38, 0.46] as const,
  impactGrowth: 0.06,
  heavyHealthGrowth: 0.14,
  initialAttackSlots: 1,
  progressionAttackSlots: 1,
});
export function chapterCombatScale(level: number) {
  const offset = Math.max(0, Math.min(campaignRegistry.lastLevel - 1, level - 1));
  return {
    damage:
      offset >= 1 && offset <= 3
        ? krakowDifficulty.earlyStreetImpactScales[offset - 1]
        : offset === 0
          ? krakowDifficulty.baseImpactScale
          : 0.42 + offset * krakowDifficulty.impactGrowth,
    health: 1 + offset * krakowDifficulty.heavyHealthGrowth,
  };
}
