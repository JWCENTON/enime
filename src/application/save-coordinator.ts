import type { Save, LegacySave } from '../ascension-types';
import { SaveGameService } from '../persistence/save-game-service.ts';
export class SaveCoordinator {
  private readonly service: SaveGameService;
  private checkpoint?: Save | LegacySave;
  readonly warning: string;
  private lastLost = false;
  private lastComplete = false;
  constructor(storage: Storage) {
    this.service = new SaveGameService(storage);
    const result = this.service.load();
    this.warning =
      result.status === 'invalid'
        ? 'Zapis wymaga naprawy. Możesz świadomie rozpocząć nową kampanię.'
        : '';
    if (result.status === 'valid') this.checkpoint = result.save;
    if (result.status === 'invalid') console.warn('Save validation failed:', result.reason);
  }
  get saved() {
    return this.checkpoint;
  }
  get resumable() {
    const save = this.checkpoint;
    return save && save.lives > 0 && !(save.version === 2 && save.chapterCompleted)
      ? save
      : undefined;
  }
  store(checkpoint: Save) {
    this.service.store(checkpoint);
    this.checkpoint = checkpoint;
  }
  persistTransitions(battle: { ended: boolean; completed: boolean }, persist: () => void) {
    if (battle.ended && !this.lastLost) persist();
    this.lastLost = battle.ended;
    if (battle.completed && !this.lastComplete) persist();
    this.lastComplete = battle.completed;
  }
}
