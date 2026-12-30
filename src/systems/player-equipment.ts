import { guardianRewardReady } from './guardian-reward-readiness.ts';
import type { WorldSpace } from '../world/world-space.ts';
import type { ThreatView } from '../ascension-types.ts';
import {
  applyReward,
  type Reward,
  type Progression,
  type ProgressionView,
} from '../progression.ts';
import type { CampaignRegistry } from '../campaign/campaign-registry.ts';
import { StageOneBoosts } from './stage-one-boosts.ts';
import { playerConfig } from '../config/combat.ts';
import { stageHeight } from '../campaign.ts';
/** The simulation owns the mutable equipment; the public view is cached until a reward or reset. */
export class PlayerEquipment {
  private view?: ProgressionView;
  readonly boosts = new StageOneBoosts();
  get combat() {
    return this.boosts.effective(this.value);
  }
  combatForEncounter(frame: {
    world: WorldSpace;
    routeDistanceMeters: number;
    x: number;
    threats: readonly ThreatView[];
  }) {
    if (
      this.boosts.status.pending &&
      frame.threats.some(
        (t) =>
          t.bossPart === 'guardian' &&
          guardianRewardReady(frame.world, frame.routeDistanceMeters, frame.x, t),
      )
    )
      this.boosts.activatePending();
    return this.combat;
  }
  get effectiveRead(): ProgressionView {
    const effective = this.combat;
    return effective === this.value
      ? this.read
      : Object.freeze({ ...effective, unlockedAbilities: this.read.unlockedAbilities });
  }
  configure(equipment: Partial<Progression>) {
    Object.assign(this.value, equipment);
    this.changed();
  }
  apply(reward: Reward, level: number, registry: CampaignRegistry) {
    const applied = applyReward(this.value, reward, level, registry);
    if (applied) this.changed();
    return applied;
  }
  firstClear() {
    if (this.boosts.firstClear(this.value)) this.changed();
  }
  value: Progression;
  constructor(value: Progression) {
    this.value = value;
  }
  get read(): ProgressionView {
    return (this.view ??= Object.freeze({
      ...this.value,
      unlockedAbilities: Object.freeze([...this.value.unlockedAbilities]),
    }));
  }
  changed() {
    this.view = undefined;
  }
  restore(value: Progression) {
    this.value = value;
    this.changed();
  }
  restrictToHuman() {
    this.value.physicalHeight = playerConfig.humanHeight;
    this.value.evolutionStage = Math.min(2, this.value.evolutionStage);
    this.value.flightUnlocked = false;
    this.changed();
  }
  evolve(stage: number, humanOnly: boolean) {
    if (stage <= this.value.evolutionStage || (humanOnly && stage > 2)) return false;
    this.value.evolutionStage = stage;
    this.value.physicalHeight = stage <= 2 ? playerConfig.humanHeight : stageHeight(stage);
    this.changed();
    return true;
  }
}
