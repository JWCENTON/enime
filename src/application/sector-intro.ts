import imageUrl from '../../assets/environment/golden-hour/intro.webp?url';
import type { GameSessionController } from '../core/game-session-controller';

/** Entry presentation owns its wall-clock deadline, never simulation time. */
export class SectorIntro {
  private readonly panel = document.getElementById('sector-intro')!;
  private readonly image = document.getElementById('intro-art') as HTMLImageElement;
  private started = 0;
  private sceneReady = false;
  private skipped = false;
  private fadeStarted = 0;
  constructor(
    private readonly session: GameSessionController,
    signal: AbortSignal,
  ) {
    this.image.src = imageUrl;
    document.getElementById('skip-intro')!.addEventListener(
      'click',
      () => {
        this.skipped = true;
      },
      { signal },
    );
  }
  get active() {
    return !this.panel.hidden;
  }
  begin() {
    this.started = performance.now();
    this.sceneReady = false;
    this.skipped = false;
    this.fadeStarted = 0;
    this.panel.classList.remove('leaving');
    this.panel.hidden = false;
  }
  ready() {
    if (!this.active) return;
    this.started = 0;
    this.sceneReady = true;
    this.session.openModal();
  }
  update(reset: () => void) {
    if (!this.active || !this.sceneReady) return;
    if (!this.started) this.started = performance.now();
    if (!this.skipped && performance.now() - this.started < 3000) return;
    if (!this.fadeStarted) {
      this.fadeStarted = performance.now();
      this.panel.classList.add('leaving');
      return;
    }
    if (performance.now() - this.fadeStarted < 260) return;
    this.cancel();
    this.session.closeModal();
    reset();
  }
  cancel() {
    this.panel.hidden = true;
  }
}
