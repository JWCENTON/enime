import { rewardConfig } from '../config/combat.ts';
import type { Progression } from '../progression.ts';
export interface Vitality {
  hp: number;
  shield: number;
}
export function applyImpact(vitality: Vitality, armorLevel: number, impact: number): Vitality {
  const absorbed = Math.min(vitality.shield, impact);
  const reduction = Math.min(
    rewardConfig.maxArmorReduction,
    armorLevel * rewardConfig.armorReduction,
  );
  return {
    shield: vitality.shield - absorbed,
    hp: vitality.hp - Math.max(0, impact - absorbed) * (1 - reduction),
  };
}
export function applyRewardVitality(
  vitality: Vitality,
  progression: Progression,
  previousMax: number,
  reward: string,
): Vitality {
  return {
    hp:
      reward === 'repair'
        ? Math.min(progression.maxHealth, vitality.hp + rewardConfig.repairHealth)
        : vitality.hp + Math.max(0, progression.maxHealth - previousMax),
    shield: vitality.shield + (reward === 'shield' ? rewardConfig.shieldStrength : 0),
  };
}
