import type { Ascension } from '../ascension';
import type { Camera, WebGLRenderer } from 'three';
import type { WorldManager } from '../rendering/world-manager';
import { campaignRegistry } from '../campaign/campaign-registry';
/** Coordinate preparation, deferred confirmation and committing a completed sector exactly once. */
export class SectorTransitionCoordinator {
  private requested = false;
  constructor(
    private readonly world: WorldManager,
    private readonly renderer: WebGLRenderer,
    private readonly camera: Camera,
    private readonly onAdvance: (battle: Ascension) => void,
  ) {}
  request(battle: Ascension) {
    if (
      battle.completed &&
      battle.level < campaignRegistry.lastLevel &&
      !this.world.ready(battle.level + 1)
    ) {
      this.requested = true;
      this.world.prepare(battle.level + 1, this.renderer, this.camera);
      return;
    }
    this.requested = false;
    if (battle.next()) {
      this.world.switch(battle.level);
      this.onAdvance(battle);
    }
  }
  update(battle: Ascension, finaleFinished = false) {
    // Keep shader compilation and GPU uploads outside the guardian destruction animation.
    if (battle.guardianDefeat && !finaleFinished) return;
    if (
      battle.level < campaignRegistry.lastLevel &&
      (battle.level === 1
        ? battle.completed
        : battle.routeDistanceMeters / battle.routeLengthMeters >= 0.7)
    )
      this.world.prepare(battle.level + 1, this.renderer, this.camera);
    if (this.requested && battle.completed && this.world.ready(battle.level + 1))
      this.request(battle);
  }
}
