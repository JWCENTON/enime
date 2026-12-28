export type Medal = 'bronze' | 'silver' | 'gold';
export interface SectorObjectiveResult {
  reward: boolean;
  vitality: boolean;
  medal: Medal;
}
/** Optional objectives never gate completion or award combat power. */
export function sectorObjectives(
  rewards: number,
  health: number,
  maximum: number,
): SectorObjectiveResult {
  const reward = rewards >= 2;
  const vitality = health >= maximum * 0.6;
  return {
    reward,
    vitality,
    medal: reward && vitality ? 'gold' : reward || vitality ? 'silver' : 'bronze',
  };
}
