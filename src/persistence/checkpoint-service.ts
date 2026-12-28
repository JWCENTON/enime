import type { Save } from '../ascension.ts';
import { campaignRegistry } from '../campaign/campaign-registry.ts';
/** Owns the level entry snapshot and preserves consumed lives on retry. */
export class CheckpointService {
  private entry?: Save;
  capture(save: Save) {
    this.entry = structuredClone(save);
  }
  restore(): Save {
    if (!this.entry) throw new Error('Checkpoint not initialized');
    return structuredClone(this.entry);
  }
  persistent(current: Save, completed: boolean, seed: number): Save {
    if (completed && campaignRegistry.isChapterEnd(current.level))
      return { ...current, chapterCompleted: true, seed, lost: false };
    if (completed) return { ...current, level: current.level + 1, seed, lost: false };
    return { ...this.restore(), lives: current.lives, lost: current.lost };
  }
}
