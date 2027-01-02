import { isStarAvenue } from '../config/star-avenue.ts';
import { capsuleHealth } from '../config/reward-durability.ts';
import {
  applyReward,
  canReward,
  firstPairs,
  reservesReward,
  type Progression,
  type Reward,
} from '../progression.ts';
import { campaignRegistry, type CampaignRegistry } from '../campaign/campaign-registry.ts';
import { EncounterDirector } from '../campaign/encounter-director.ts';
import { validPair } from '../campaign/reward-choice.ts';
import { TRAVEL_SPEED_METERS_PER_SECOND } from '../route-metrics.ts';
export interface RewardPairPlan {
  offers: readonly Reward[];
  distanceMeters: number;
  health: readonly number[];
}
export function planRewardPairs(
  level: number,
  progression: Progression,
  registry: CampaignRegistry = campaignRegistry,
  entryHealth?: number,
): RewardPairPlan[] {
  const sector = registry.sector(level);
  if (sector) {
    const plan: RewardPairPlan[] = [];
    // Reserve the maximum possible upgrade usage across earlier choices. The pair is
    // authored before gameplay, so neither branch may turn a later visible reward invalid.
    const reserved = { ...progression, unlockedAbilities: [...progression.unlockedAbilities] };
    for (const event of new EncounterDirector(sector).advance(sector.duration)) {
      if (event.kind !== 'choice') continue;
      const pair = validPair(
        isStarAvenue(sector) && entryHealth !== undefined && entryHealth < progression.maxHealth
          ? event.offers.map((reward) => (reward === 'health' ? 'repair' : reward))
          : event.offers,
        (r) =>
          (r !== 'repair' || entryHealth === undefined || entryHealth < progression.maxHealth) &&
          canReward(reserved, r, level, registry),
      );
      if (pair) {
        plan.push({
          offers: pair,
          distanceMeters: 12.5 + event.at * TRAVEL_SPEED_METERS_PER_SECOND,
          health: pair.map((reward) => capsuleHealth(level, plan.length, reward)),
        });
        // Shield regeneration is a prerequisite-based reward: only entry equipment is
        // guaranteed. Reserve capped weapon upgrades without inventing new prerequisites.
        for (const reward of pair) {
          if (reservesReward(reward)) applyReward(reserved, reward, level, registry);
        }
      }
    }
    return plan;
  }
  return firstPairs.map((offers, i) => {
    const pair = offers.map((r, j) =>
      canReward(progression, r, level, registry) ? r : j === 0 ? 'repair' : 'health',
    ) as Reward[];
    if (i === 3 && canReward(progression, 'exo', level, registry)) pair[0] = 'exo';
    if (i === 4 && canReward(progression, 'mech', level, registry)) pair[0] = 'mech';
    return {
      offers: pair,
      distanceMeters: 12.5 + i * 18,
      health: pair.map((reward) => capsuleHealth(level, i, reward)),
    };
  });
}
