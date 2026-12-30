import type { Save, LegacySave } from '../ascension-types.ts';
import { initialProgression, heightLimit } from '../progression.ts';
import { stageHeight } from '../campaign.ts';
import { playerConfig } from '../config/combat.ts';
/** Normalize the historical save schemas without changing the persistent representation. */
export function loadEntryProgression(saved?: Save | LegacySave) {
  const p = saved?.version === 2 ? structuredClone(saved.progression) : initialProgression();
  if (saved?.version === 1) {
    p.physicalHeight = Math.min(heightLimit(saved.level), stageHeight(saved.stage));
    p.evolutionStage = Math.min(
      saved.stage,
      Array.from({ length: 12 }, (_, i) => i + 1)
        .filter((i) => stageHeight(i) <= p.physicalHeight)
        .at(-1) ?? 1,
    );
  }
  if (p.evolutionStage <= 2) p.physicalHeight = playerConfig.humanHeight;
  return p;
}
