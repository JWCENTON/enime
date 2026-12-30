import type { Save } from '../ascension-types.ts';
import type { Progression } from '../progression.ts';
type Snapshot = Pick<Save, 'hp' | 'shield' | 'pilot' | 'level' | 'lives'> & { ended: boolean };
export function campaignSnapshot(state: Snapshot, equipment: Progression, seed: number): Save {
  return {
    version: 2,
    hp: state.hp,
    shield: state.shield,
    pilot: state.pilot,
    level: state.level,
    lives: state.lives,
    progression: structuredClone(equipment),
    lost: state.ended,
    seed,
  };
}
