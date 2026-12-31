import type { Ascension, Barrier, ThreatView, ProjectileView } from '../ascension.ts';
import type { ProgressionView } from '../progression.ts';
/** Presentation has no access to mutation commands or writable gameplay collections. */
export type GameplayView = Readonly<
  Pick<
    Ascension,
    | 'stars'
    | 'environmentEvents'
    | 'temporaryBoosts'
    | 'physicalHeight'
    | 'playerFoot'
    | 'playerCenter'
    | 'routeDistanceMeters'
    | 'routeLengthMeters'
    | 'world'
    | 'x'
    | 'level'
    | 'pilot'
    | 'sector'
    | 'shotsFired'
    | 'stage'
    | 'bossName'
    | 'objectives'
    | 'completed'
    | 'guardianDefeat'
    | 'ended'
    | 'damage'
    | 'hp'
    | 'lives'
    | 'maxHp'
    | 'kills'
    | 'rewardNotice'
    | 'claimedPairs'
    | 'shield'
    | 'time'
    | 'transform'
  >
> & {
  readonly progression: ProgressionView;
  readonly aim: Readonly<Pick<Ascension['aim'], 'direction' | 'selectedTarget'>>;
  readonly threats: readonly ThreatView[];
  readonly barriers: readonly Readonly<Barrier>[];
  readonly bolts: readonly ProjectileView[];
  readonly bursts: readonly Readonly<Ascension['bursts'][number]>[];
};
