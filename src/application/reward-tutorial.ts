import type { GameplayView } from '../rendering/gameplay-view';
import type { GameSessionController } from '../core/game-session-controller';
import type { InputController } from '../input/input-controller';

export class RewardTutorial {
  pending = false;
  constructor(
    private readonly session: GameSessionController,
    private readonly input: InputController,
    private readonly current: () => GameplayView,
    signal: AbortSignal,
  ) {
    document
      .getElementById('tutorial-ok')
      ?.addEventListener('click', () => this.acknowledge(), { signal });
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Enter' && this.pending) {
          e.preventDefault();
          this.acknowledge();
        }
      },
      { signal },
    );
  }
  private acknowledge() {
    if (!this.pending) return;
    this.pending = false;
    localStorage.setItem('enime-reward-tutorial-v1', 'yes');
    document.getElementById('reward-tutorial')!.hidden = true;
    this.session.closeModal();
    this.input.reset(this.current().x);
  }
  check(replay: boolean) {
    const battle = this.current();
    if (
      replay ||
      this.pending ||
      this.session.paused ||
      battle.level !== 1 ||
      localStorage.getItem('enime-reward-tutorial-v1')
    )
      return;
    const first = battle.barriers[0];
    if (
      !first ||
      battle.routeDistanceMeters < first.distanceMeters - 29 ||
      battle.routeDistanceMeters > first.distanceMeters - 17 ||
      battle.claimedPairs.size
    )
      return;
    this.pending = true;
    this.session.openModal();
    this.input.reset(battle.x);
    document.getElementById('reward-tutorial')!.hidden = false;
  }
}
