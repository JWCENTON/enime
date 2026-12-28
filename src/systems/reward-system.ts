import { applyReward, canReward, type Progression } from '../progression.ts';
import type { Barrier } from '../ascension.ts';
import { applyRewardVitality, type Vitality } from './damage-system.ts';
export class RewardSystem {
  private readonly claimed = new Set<number>();
  get claimedPairs(): ReadonlySet<number> {
    return this.claimed;
  }
  reset() {
    this.claimed.clear();
  }
  collect(barrier: Barrier, progression: Progression, level: number, vitality: Vitality) {
    if (
      this.claimed.has(barrier.pair) ||
      !barrier.unlocked ||
      !canReward(progression, barrier.reward, level)
    )
      return;
    const previousMax = progression.maxHealth;
    applyReward(progression, barrier.reward, level);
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
