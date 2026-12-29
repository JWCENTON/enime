import { campaignRegistry, type CampaignRegistry } from '../campaign/campaign-registry.ts';
import { rewardRegistry, type RewardRegistry, type Progression } from '../progression.ts';
import type { Barrier } from '../ascension.ts';
import { applyRewardVitality, type Vitality } from './damage-system.ts';
export class RewardSystem {
  private readonly claimed = new Set<number>();
  private readonly campaign: CampaignRegistry;
  private readonly claimedView: Readonly<Pick<ReadonlySet<number>, 'size' | 'has'>>;
  constructor(campaign = campaignRegistry) {
    this.campaign = campaign;
    const claimed = this.claimed;
    this.claimedView = Object.freeze({
      get size() {
        return claimed.size;
      },
      has: (id: number) => claimed.has(id),
    });
  }
  get claimedPairs() {
    return this.claimedView;
  }
  reset() {
    this.claimed.clear();
  }
  collect(barrier: Barrier, progression: Progression, level: number, vitality: Vitality) {
    return this.collectWith(barrier, progression, level, vitality, rewardRegistry);
  }
  collectWith<K extends string>(
    barrier: Omit<Barrier, 'reward'> & { reward: K },
    progression: Progression,
    level: number,
    vitality: Vitality,
    registry: RewardRegistry<K>,
  ) {
    if (
      this.claimed.has(barrier.pair) ||
      !barrier.unlocked ||
      !registry.available(progression, barrier.reward, level, this.campaign)
    )
      return;
    const previousMax = progression.maxHealth;
    registry.apply(progression, barrier.reward, level, this.campaign);
    this.claimed.add(barrier.pair);
    return applyRewardVitality(vitality, progression, previousMax, barrier.reward);
  }
  nearby(barriers: Barrier[], lane: number, distance: number, collect: (barrier: Barrier) => void) {
    for (const b of barriers) {
      if (b.hp <= 0) b.unlocked = true;
      if (
        b.unlocked &&
        !this.claimed.has(b.pair) &&
        Math.abs(b.lane - lane) < 1.1 &&
        Math.abs(b.distanceMeters - distance) < 1.5
      )
        collect(b);
    }
    return barriers.filter((b) => !this.claimed.has(b.pair) && b.distanceMeters > distance - 2);
  }
}
