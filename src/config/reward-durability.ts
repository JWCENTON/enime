import { playerConfig } from './combat.ts';
import type { Reward } from '../progression.ts';

/** Authored durability follows campaign difficulty and reward tier, independently of earned DPS. */
export const capsuleDurability = Object.freeze({
  firstSectorHealth: [30, 50, 60, 70] as const,
  baseHits: 3,
  sectorGrowth: 0.18,
  laterChoiceGrowth: 0.35,
  advancedRewardBonus: 0.75,
  minimumHealth: playerConfig.initialDamage,
});
const advanced = new Set<Reward>(['triple', 'pierce', 'explosive', 'exo', 'mech', 'flight']);
export function capsuleHealth(level: number, choiceIndex: number, reward: Reward): number {
  if (level === 1 && reward.startsWith('boost-'))
    return [40, 50, 60, 60][Math.min(3, Math.max(0, choiceIndex))];
  if (level === 1)
    return capsuleDurability.firstSectorHealth[Math.min(3, Math.max(0, choiceIndex))];
  const sector = Math.max(1, Math.min(1000, Math.floor(level)));
  const hits =
    capsuleDurability.baseHits +
    (sector - 1) * capsuleDurability.sectorGrowth +
    choiceIndex * capsuleDurability.laterChoiceGrowth +
    (advanced.has(reward) ? capsuleDurability.advancedRewardBonus : 0);
  return Math.max(capsuleDurability.minimumHealth, Math.round(playerConfig.initialDamage * hits));
}
