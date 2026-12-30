import type { ThreatKind } from '../ascension-types.ts';
import type { Archetype } from './enemy-archetypes.ts';
import { targetingConfig } from './targeting.ts';

// Measured GLB extents after gameplay scales (scout .72, heavy 1.55, missile 1.5).
// The hull excludes exhaust and uses a small vertical allowance for animation.
export function projectileHull(kind: ThreatKind, archetype?: Archetype) {
  const dimensions =
    kind === 'heavy'
      ? { x: 2.269, y: 0.61, z: 1.76 }
      : kind === 'missile'
        ? { x: 0.683, y: 0.33, z: 1.38 }
        : {
            x: archetype === 'flanker' ? 0.719 : 0.659,
            y: archetype === 'kamikaze' ? 0.292 : 0.17,
            z: archetype === 'sniper' ? 0.774 : 0.4,
          };
  return { ...dimensions, y: dimensions.y + targetingConfig.verticalTolerance };
}
