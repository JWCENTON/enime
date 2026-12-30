import { stageOne } from '../config/stage-one.ts';
import type { Progression, Reward } from '../progression.ts';

/** Expiring effects live outside the checkpointed base equipment. */
export class StageOneBoosts {
  private rateUntil = 0;
  private doubleUntil = 0;
  private protection = false;
  private pending?: Reward;
  private clock = 0;
  private firstClearGranted = false;
  reset() {
    this.rateUntil = this.doubleUntil = this.clock = 0;
    this.pending = undefined;
    this.protection = false;
    this.firstClearGranted = false;
  }
  advance(time: number) {
    this.clock = time;
  }
  collect(reward: Reward, activation?: 'guardian') {
    if (
      activation === 'guardian' &&
      (reward === stageOne.rateReward || reward === stageOne.doubleReward)
    )
      this.pending = reward;
    else this.activate(reward);
  }
  activatePending() {
    if (!this.pending) return;
    const reward = this.pending;
    this.pending = undefined;
    this.activate(reward);
  }
  activate(reward: Reward) {
    if (reward === stageOne.shieldReward) this.protection = true;
    if (reward === stageOne.rateReward) this.rateUntil = this.clock + stageOne.rateSeconds;
    if (reward === stageOne.doubleReward) this.doubleUntil = this.clock + stageOne.doubleSeconds;
  }
  get status() {
    return {
      shield: this.protection,
      pending: this.pending,
      firstClearGranted: this.firstClearGranted,
      rateSeconds: Math.max(0, this.rateUntil - this.clock),
      doubleSeconds: Math.max(0, this.doubleUntil - this.clock),
    };
  }
  effective(base: Progression): Progression {
    const { rateSeconds, doubleSeconds } = this.status;
    if (!rateSeconds && !doubleSeconds) return base;
    return {
      ...base,
      fireRate: base.fireRate * (rateSeconds ? stageOne.rateMultiplier : 1),
      projectileCount: doubleSeconds ? Math.max(2, base.projectileCount) : base.projectileCount,
    };
  }
  blockImpact() {
    if (!this.protection) return false;
    this.protection = false;
    return true;
  }
  firstClear(base: Progression) {
    if (base.unlockedAbilities.includes(stageOne.firstClearAbility)) return false;
    base.projectileDamage *= stageOne.firstClearMultiplier;
    base.unlockedAbilities.push(stageOne.firstClearAbility);
    this.firstClearGranted = true;
    return true;
  }
}
