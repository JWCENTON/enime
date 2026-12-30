import type { Save, LegacySave } from '../ascension-types';
import { decodeSave } from '../persistence/save-game-service';
import { initialProgression } from '../progression';

/** Entry history is separate from the authoritative active campaign checkpoint. */
export class ReplayHistory {
  private readonly key = 'enime-sector-entries-v1';
  constructor(private readonly storage: Storage) {}
  private entries(): Record<string, Save> {
    try {
      const raw: unknown = JSON.parse(this.storage.getItem(this.key) ?? '{}');
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
      const valid: Record<string, Save> = {};
      for (const [key, value] of Object.entries(raw)) {
        const decoded = decodeSave(JSON.stringify(value));
        if (
          decoded.status === 'valid' &&
          decoded.save.version === 2 &&
          String(decoded.save.level) === key
        )
          valid[key] = decoded.save;
      }
      return valid;
    } catch (error) {
      console.warn('Replay entry history invalid', error);
      return {};
    }
  }
  capture(save: Save) {
    const entries = this.entries();
    entries[String(save.level)] ??= structuredClone(save);
    this.storage.setItem(this.key, JSON.stringify(entries));
  }
  entry(level: number, active: Save | LegacySave): Save {
    const saved = this.entries()[String(level)];
    const entry: Save = saved
      ? { ...structuredClone(saved), lost: false, chapterCompleted: undefined }
      : {
          version: 2,
          level,
          pilot: active.pilot,
          lives: 3,
          progression: initialProgression(),
          lost: false,
          seed: active.seed,
          hp: 100,
          shield: 0,
        };
    if (level === 1 && !entry.progression.unlockedAbilities.includes('wawel-first-clear'))
      entry.progression.unlockedAbilities.push('wawel-first-clear');
    return entry;
  }
  reset() {
    this.storage.removeItem(this.key);
  }
}
