import type { GameplayView } from '../rendering/gameplay-view';
import type { GameSessionController } from '../core/game-session-controller';
import type { InputController } from '../input/input-controller';
import { rewardLabels, rewardDetails } from '../progression';
import { stageOne } from '../config/stage-one';

export class RewardTutorial {
  pending = false;
  private acknowledged = localStorage.getItem('enime-reward-tutorial-v1') === 'yes';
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
    this.acknowledged = true;
    localStorage.setItem('enime-reward-tutorial-v1', 'yes');
    document.getElementById('reward-tutorial')!.hidden = true;
    this.session.closeModal();
    this.input.reset(this.current().x);
  }
  check(replay: boolean) {
    const battle = this.current();
    if (replay || this.pending || this.session.paused || battle.level !== 1 || this.acknowledged)
      return;
    const first = battle.barriers[0];
    if (!first || first.distanceMeters !== stageOne.rewardDistances[0] || battle.claimedPairs.size)
      return;
    const offers = battle.barriers.filter((barrier) => barrier.pair === first.pair);
    if (offers.length !== 2) return;
    // Long straight shots can reach the pair before its usual label window.
    const underFire = offers.some((offer) => offer.hp < offer.max);
    if (!underFire && battle.routeDistanceMeters < first.distanceMeters - 29) return;
    document.getElementById('tutorial-choices')!.textContent = offers
      .map(
        (offer) =>
          `${offer.lane < 0 ? 'LEWA' : 'PRAWA'} · ${rewardLabels[offer.reward]} ${rewardDetails[offer.reward]}`,
      )
      .join('  |  ');
    this.pending = true;
    this.session.openModal();
    this.input.reset(battle.x);
    document.getElementById('reward-tutorial')!.hidden = false;
  }
}
