import type { Upgrade } from './encounter-types.ts';
// Pass canReward bound to current save. Never offer unavailable rewards.
export function validPair(offers: readonly Upgrade[], allowed: (r: Upgrade) => boolean) {
  const pool: Upgrade[] = [
    ...offers,
    'rate',
    'armor',
    'damage',
    'shield',
    'health',
    'double',
    'pierce',
    'explosive',
  ];
  const a = [...new Set(pool)].filter(allowed);
  return a.length >= 2 ? ([a[0], a[1]] as const) : null;
}
