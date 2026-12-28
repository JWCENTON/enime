import { capsuleHealth } from '../config/reward-durability.ts';
import { canReward, firstPairs, type Progression, type Reward } from '../progression.ts';
import { director, validPair, krakow } from '../krakow.ts';
import { TRAVEL_SPEED_METERS_PER_SECOND } from '../route-metrics.ts';
export interface RewardPairPlan {
  offers: readonly Reward[];
  distanceMeters: number;
  health: readonly number[];
}
export function planRewardPairs(level: number, progression: Progression): RewardPairPlan[] {
  const sector = krakow[level - 1];
  if (sector) {
    const plan: RewardPairPlan[] = [];
    for (const event of director(level).advance(sector.duration)) {
      if (event.kind !== 'choice') continue;
      const pair = validPair(event.offers, (r) => canReward(progression, r, level));
      if (pair)
        plan.push({
          offers: pair,
          distanceMeters: 12.5 + event.at * TRAVEL_SPEED_METERS_PER_SECOND,
          health: pair.map((reward) => capsuleHealth(level, plan.length, reward)),
        });
    }
    return plan;
  }
  return firstPairs.map((offers, i) => {
    const pair = offers.map((r, j) =>
      canReward(progression, r, level) ? r : j === 0 ? 'repair' : 'health',
    ) as Reward[];
    if (i === 3 && canReward(progression, 'exo', level)) pair[0] = 'exo';
    if (i === 4 && canReward(progression, 'mech', level)) pair[0] = 'mech';
    return {
      offers: pair,
      distanceMeters: 12.5 + i * 18,
      health: pair.map((reward) => capsuleHealth(level, i, reward)),
    };
  });
}
