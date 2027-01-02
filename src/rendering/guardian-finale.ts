import type { GameplayView } from './gameplay-view.ts';
import { isWawelSlice } from '../config/stage-one.ts';
import { isStarAvenue } from '../config/star-avenue.ts';

/** Advance only the visual impact after the simulation has committed victory. */
export class GuardianFinale {
  private origin?: GameplayView['guardianDefeat'];
  private elapsed = 0;
  private wawel = false;

  advance(battle: GameplayView, dt: number) {
    this.wawel = isWawelSlice(battle.sector);
    const origin =
      battle.completed && (isWawelSlice(battle.sector) || isStarAvenue(battle.sector))
        ? battle.guardianDefeat
        : undefined;
    if (origin !== this.origin) {
      this.origin = origin;
      this.elapsed = 0;
      return;
    }
    if (this.origin) this.elapsed += Math.max(0, dt);
  }
  get active() {
    return this.origin !== undefined;
  }
  get pending() {
    return this.active && this.elapsed < 1.25;
  }
  get eyeFlash() {
    return this.wawel && this.elapsed < 0.15 ? this.origin?.eye : undefined;
  }
  get burst() {
    if (!this.origin || this.elapsed >= 1.05) return undefined;
    const phase = this.elapsed / 1.05;
    return { ...this.origin, age: phase * 0.65, size: 2.2 * Math.min(1, (1 - phase) * 4) };
  }
}
