import { krakow } from '../krakow.ts';

/** Authored geography ends with Krakow; later levels are explicitly survival arenas. */
export class CampaignRegistry {
  readonly chapter = { id: 'krakow', name: 'Ucieczka z Krakowa', sectors: krakow } as const;
  get lastLevel() {
    return this.chapter.sectors.length;
  }
  sector(level: number) {
    return this.chapter.sectors[level - 1];
  }
  isAuthored(level: number) {
    return !!this.sector(level);
  }
  isChapterEnd(level: number) {
    return level === this.lastLevel;
  }
}
export const campaignRegistry = new CampaignRegistry();
