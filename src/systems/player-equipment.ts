import type { Progression, ProgressionView } from '../progression.ts';
import { playerConfig } from '../config/combat.ts';
import { stageHeight } from '../campaign.ts';
/** The simulation owns the mutable equipment; the public view is cached until a reward or reset. */
export class PlayerEquipment {
  private view?: ProgressionView;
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
