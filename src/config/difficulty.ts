export type Difficulty = 'NORMAL' | 'HARD' | 'NIGHTMARE';
export const difficultyMultiplier: Readonly<Record<Difficulty, number>> = Object.freeze({
  NORMAL: 0.78,
  HARD: 1,
  NIGHTMARE: 1.25,
});
export type SegmentType =
  | 'RECRUITMENT'
  | 'COMBAT'
  | 'WEAPON_UPGRADE'
  | 'RESCUE'
  | 'BRANCHING_PATH'
  | 'NARROW_BRIDGE'
  | 'BONUS'
  | 'BOSS_ARENA';
export function levelConfig(level: number) {
  const n = Math.max(1, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(level) || 1)),
    p = Math.log1p(n - 1);
  const health = Math.min(1e12, 1 + 0.4 * (n - 1) + 0.055 * (n - 1) ** 2);
  return {
    id: n,
    environment: ['The Last Bridge', 'Storm Coast', 'Industrial Crossing', 'Night Passage'][
      Math.floor((n - 1) / 10) % 4
    ],
    length: Math.min(90, 60 + (n - 1) * 4),
    health,
    speed: Math.min(5, 1 + 0.15 * (n - 1) ** 0.78),
    damage: Math.min(1e8, 1 + 0.22 * (n - 1) ** 1.25),
    mutant: Math.min(1e14, 300 * health),
    throughput: Math.min(24, 1 + 0.75 * (n - 1) ** 0.85),
    attackInterval: Math.max(0.35, 1.2 / (1 + p * 0.22)),
    boss: n % 5 === 0,
    segments: [
      'RECRUITMENT',
      'RESCUE',
      'WEAPON_UPGRADE',
      'BRANCHING_PATH',
      'COMBAT',
      'NARROW_BRIDGE',
      'BONUS',
      'BOSS_ARENA',
    ] as SegmentType[],
  };
}
