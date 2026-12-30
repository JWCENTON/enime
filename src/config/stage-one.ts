import type { Sector } from '../campaign/encounter-types.ts';

export const stageOne = Object.freeze({
  maxThreats: 12,
  initialScouts: 0,
  initialAttackSlots: 2,
  lateAttackSlots: 3,
  impactScale: 0.5,
  lateImpactScale: 0.75,
  tutorialSeconds: 10,
  guardianOpeningSeconds: 1.8,
  guardianHealth: 240,
  rewardDistances: [57, 123, 236] as const,
  guardianRewardPair: 2,
  initialScoutReadiness: 1.7,
  shieldReward: 'boost-shield',
  rateReward: 'boost-rate',
  doubleReward: 'boost-double',
  rateMultiplier: 1.3,
  rateSeconds: 10,
  doubleSeconds: 8,
  firstClearMultiplier: 1.05,
  firstClearAbility: 'wawel-first-clear',
} as const);

export const isWawelSlice = (sector?: Sector) => sector?.routeId === 'krk-01';

export const stageOneImpactScale = (time: number) =>
  time < stageOne.tutorialSeconds ? stageOne.impactScale : stageOne.lateImpactScale;
