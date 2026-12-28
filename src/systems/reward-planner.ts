import { canReward, firstPairs, type Progression, type Reward } from '../progression.ts';
import { director, validPair, krakow } from '../krakow.ts';
import { TRAVEL_SPEED_METERS_PER_SECOND } from '../route-metrics.ts';
export interface RewardPairPlan {
  offers: readonly Reward[];
  distanceMeters: number;
  hits: number;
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
          hits: 2,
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
    return { offers: pair, distanceMeters: 12.5 + i * 18, hits: 2 + i * 0.35 };
  });
}
