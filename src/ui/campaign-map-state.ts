import type { Save, LegacySave } from '../ascension-types';
export interface CampaignMapState {
  replayLevel?: number;
  level: number;
  hp: number;
  maxHp: number;
  lives: number;
  completed: boolean;
}
export function savedMapState(
  saved: Save | LegacySave | undefined,
  replayLevel?: number,
): CampaignMapState {
  const modern = saved?.version === 2 ? saved : undefined;
  return {
    replayLevel,
    level: saved?.level ?? 1,
    hp: modern?.hp ?? 100,
    maxHp: modern?.progression.maxHealth ?? 100,
    lives: saved?.lives ?? 3,
    completed: !!modern?.chapterCompleted,
  };
}
