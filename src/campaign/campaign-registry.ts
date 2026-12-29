import { krakow } from '../krakow.ts';
import type { Sector } from './encounter-types.ts';
export interface ChapterDefinition {
  readonly id: string;
  readonly name: string;
  readonly sectors: readonly Sector[];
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
  private readonly chapterEnds = new Set<number>();
  constructor(chapters: readonly ChapterDefinition[] = [krakowChapter]) {
    this.chapters = [...chapters];
    let next = 1;
    for (const chapter of chapters) {
      if (!chapter.sectors.length) throw new RangeError('Empty chapter');
      for (const sector of chapter.sectors) {
        if (sector.level !== next++) throw new RangeError('Non-contiguous campaign sector');
        this.sectors.set(sector.level, sector);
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
  isAuthored(level: number) {
    return !!this.sector(level);
  }
  isChapterEnd(level: number) {
    return this.chapterEnds.has(level);
  }
}
export const campaignRegistry = new CampaignRegistry();
