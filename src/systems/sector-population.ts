import { campaignRegistry, type CampaignRegistry } from '../campaign/campaign-registry.ts';
import { stageOne } from '../config/stage-one.ts';
import { combatConfig } from '../config/combat.ts';
import type { WorldSpace } from '../world/world-space.ts';
import type { Barrier } from '../ascension-types.ts';
import type { Progression } from '../progression.ts';
import { reachablePairDistance } from './reward-reachability.ts';
import { planRewardPairs } from './reward-planner.ts';
import type { SpawnThreat } from '../campaign/boss-controller.ts';
/** Build a sector's reward objects using the authoritative schedule and stable IDs. */
export function createSectorRewards(
  level: number,
  progression: Progression,
  world: WorldSpace,
  nextId: () => number,
  registry: CampaignRegistry = campaignRegistry,
  entryHealth?: number,
): Barrier[] {
  const barriers: Barrier[] = [];
  const plans = planRewardPairs(level, progression, registry, entryHealth);
  for (const [index, plan] of plans.entries()) {
    const distanceMeters =
      level === 1
        ? reachablePairDistance(
            world,
            stageOne.rewardDistances[index] ?? plan.distanceMeters,
            plan.health,
          )
        : plan.distanceMeters;
    const pair = nextId();
    for (let i = 0; i < plan.offers.length; i++) {
      const lane = i ? combatConfig.capsuleLane : -combatConfig.capsuleLane;
      const position = world.at(distanceMeters, lane, combatConfig.capsuleHeight);
      const hp = plan.health[i];
      barriers.push({
        ...position,
        id: nextId(),
        pair,
        ...(level === 1 && index === stageOne.guardianRewardPair
          ? { activation: 'guardian' as const }
          : {}),
        reward: plan.offers[i],
        lane,
        distanceMeters,
        hp,
        max: hp,
        unlocked: false,
      });
    }
  }
  return barriers;
}
export function spawnInitialFormation(
  spawn: SpawnThreat,
  random: () => number,
  count: number = combatConfig.initialScouts,
) {
  for (let i = 0; i < count; i++)
    spawn(
      'scout',
      -22 - Math.floor(i / 6) * 3 - random() * 1.5,
      ((i % 6) - 2.5) * 1.5 + (random() - 0.5) * 0.8,
      1 + random() * 4,
    );
}
