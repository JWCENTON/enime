import type { Save, LegacySave } from '../ascension.ts';
import { campaignRegistry } from '../campaign/campaign-registry.ts';
import { initialProgression, type Progression } from '../progression.ts';

export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export type LoadResult =
  | { status: 'missing' }
  | { status: 'valid'; save: Save | LegacySave }
  | { status: 'invalid'; reason: string };
const KEY = 'enime-mech-v1';
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
function integer(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number {
  return finite(value) && Number.isSafeInteger(value) && value >= min && value <= max;
}
const numericFields = Object.keys(initialProgression()).filter(
  (key) => typeof initialProgression()[key as keyof Progression] === 'number',
);
function validProgression(value: unknown): value is Progression {
  if (!record(value)) return false;
  if (!numericFields.every((key) => finite(value[key]) && (value[key] as number) >= 0))
    return false;
  return (
    integer(value.evolutionStage, 1) &&
    integer(value.projectileCount, 1, 16) &&
    integer(value.weaponLevel, 1) &&
    (value.maxHealth as number) > 0 &&
    (value.fireRate as number) > 0 &&
    typeof value.weaponType === 'string' &&
    typeof value.flightUnlocked === 'boolean' &&
    Array.isArray(value.unlockedAbilities) &&
    value.unlockedAbilities.every((a) => typeof a === 'string')
  );
}

type SaveMetadata = Pick<Save, 'level' | 'lives' | 'seed' | 'pilot' | 'lost'>;
function validMetadata(data: unknown): data is Record<string, unknown> & SaveMetadata {
  return (
    record(data) &&
    integer(data.level, 1) &&
    integer(data.lives, 0, 3) &&
    integer(data.seed, 0, 0xffffffff) &&
    (data.pilot === 'kai' || data.pilot === 'nova') &&
    typeof data.lost === 'boolean'
  );
}
function optionalVitality(value: unknown) {
  return value === undefined || (finite(value) && value >= 0);
}
function validCurrent(
  data: Record<string, unknown> & SaveMetadata,
): data is Save & Record<string, unknown> {
  return (
    data.version === 2 &&
    validProgression(data.progression) &&
    optionalVitality(data.hp) &&
    optionalVitality(data.shield) &&
    (data.chapterCompleted === undefined ||
      (data.chapterCompleted === true && campaignRegistry.isChapterEnd(data.level) && !data.lost))
  );
}
function validLegacy(
  data: Record<string, unknown> & SaveMetadata,
): data is LegacySave & Record<string, unknown> {
  return data.version === 1 && integer(data.stage, 1) && finite(data.energy) && finite(data.damage);
}
export function decodeSave(raw: string | null): LoadResult {
  if (raw === null) return { status: 'missing' };
  try {
    const data: unknown = JSON.parse(raw);
    if (!validMetadata(data)) return { status: 'invalid', reason: 'Invalid campaign metadata' };
    if (validCurrent(data) || validLegacy(data)) return { status: 'valid', save: data };
    return { status: 'invalid', reason: 'Unsupported or incomplete save schema' };
  } catch (error) {
    return { status: 'invalid', reason: error instanceof Error ? error.message : String(error) };
  }
}

export class SaveGameService {
  private readonly storage: SaveStorage;
  constructor(storage: SaveStorage) {
    this.storage = storage;
  }
  load(): LoadResult {
    try {
      return decodeSave(this.storage.getItem(KEY));
    } catch (error) {
      return { status: 'invalid', reason: error instanceof Error ? error.message : String(error) };
    }
  }
  store(save: Save): void {
    const raw = JSON.stringify(save),
      checked = decodeSave(raw);
    if (checked.status !== 'valid') throw new Error('Refusing to store invalid campaign state');
    this.storage.setItem(KEY, raw);
  }
}
