import { chapterCombatScale, krakowDifficulty } from '../config/krakow-difficulty.ts';
import { krakow } from '../krakow.ts';
import type { Sector } from './encounter-types.ts';
export interface ChapterDifficulty {
  scale(offset: number): { damage: number; health: number };
  readonly initialAttackSlots: number;
  readonly progressionAttackSlots: number;
}
const defaultDifficulty: ChapterDifficulty = { ...krakowDifficulty, scale: chapterCombatScale };
export interface ChapterDefinition {
  readonly id: string;
  readonly name: string;
  readonly sectors: readonly Sector[];
  readonly difficulty?: ChapterDifficulty;
}
const krakowChapter: ChapterDefinition = {
  id: 'krakow',
  name: 'Ucieczka z Krakowa',
  sectors: krakow,
};
/** Lookup uses registered global sector identifiers and preserves the explicit survival boundary. */
export class CampaignRegistry {
  readonly chapters: readonly ChapterDefinition[];
  private readonly sectors = new Map<number, Sector>();
  private readonly chapterByLevel = new Map<number, ChapterDefinition>();
  private readonly chapterEnds = new Set<number>();
  private readonly difficultyByLevel = new Map<
    number,
    Readonly<ReturnType<CampaignRegistry['calculateDifficulty']>>
  >();
  constructor(chapters: readonly ChapterDefinition[] = [krakowChapter]) {
    this.chapters = [...chapters];
    let next = 1;
    for (const chapter of chapters) {
      if (!chapter.sectors.length) throw new RangeError('Empty chapter');
      for (const sector of chapter.sectors) {
        if (sector.level !== next++) throw new RangeError('Non-contiguous campaign sector');
        this.sectors.set(sector.level, sector);
        this.chapterByLevel.set(sector.level, chapter);
        this.difficultyByLevel.set(sector.level, this.calculateDifficulty(sector.level));
      }
      this.chapterEnds.add(next - 1);
    }
  }
  get chapter() {
    return this.chapters[0];
  }
  get lastLevel() {
    return this.sectors.size;
  }
  sector(level: number) {
    return this.sectors.get(level);
  }
  difficulty(level: number) {
    return this.difficultyByLevel.get(level) ?? this.calculateDifficulty(level);
  }
  private calculateDifficulty(level: number) {
    const chapter = this.chapterByLevel.get(level);
    const policy = chapter?.difficulty ?? defaultDifficulty;
    const offset = Math.max(0, level - (chapter?.sectors[0].level ?? 1));
    return {
      ...policy.scale(offset),
      initialAttackSlots: policy.initialAttackSlots,
      progressionAttackSlots: policy.progressionAttackSlots,
    };
  }
  isAuthored(level: number) {
    return !!this.sector(level);
  }
  isChapterEnd(level: number) {
    return this.chapterEnds.has(level);
  }
}
export const campaignRegistry = new CampaignRegistry();
