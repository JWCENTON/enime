import type { Ascension, Barrier, Threat } from '../ascension.ts';
import type { Projectile } from '../physics/projectile-system.ts';
import type { Progression } from '../progression.ts';
/** Presentation has no access to mutation commands or writable gameplay collections. */
export type GameplayView = Readonly<
  Pick<
    Ascension,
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
    | 'ended'
    | 'damage'
    | 'hp'
    | 'lives'
    | 'maxHp'
    | 'kills'
    | 'rewardNotice'
    | 'shield'
    | 'time'
    | 'transform'
  >
> & {
  readonly progression: Readonly<Progression>;
  readonly aim: Readonly<Pick<Ascension['aim'], 'direction' | 'selectedTarget'>>;
  readonly threats: readonly Readonly<Threat>[];
  readonly barriers: readonly Readonly<Barrier>[];
  readonly bolts: readonly Readonly<Projectile>[];
  readonly bursts: readonly Readonly<Ascension['bursts'][number]>[];
};
