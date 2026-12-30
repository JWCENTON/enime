import type { Ascension } from '../../src/ascension.ts';
import type { GameplayView } from '../../src/rendering/gameplay-view.ts';
export function verifyReadOnlyContract(battle: Ascension, view: GameplayView) {
  // @ts-expect-error Health is simulation-owned.
  battle.hp = 0;
  // @ts-expect-error Entity collections cannot be replaced by presentation.
  battle.threats = [];
  // @ts-expect-error Equipment cannot be changed through the read model.
  view.progression.fireRate = 99;
  // @ts-expect-error Nested ability collection is read-only.
  view.progression.unlockedAbilities.push('homing');
  // @ts-expect-error Entity list cannot be appended to through the read model.
  view.threats.push({});
}
