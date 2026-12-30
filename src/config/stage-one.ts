import type { Sector } from '../campaign/encounter-types.ts';

export const stageOne = Object.freeze({
  maxThreats: 12,
  initialScouts: 0,
  initialAttackSlots: 2,
  lateAttackSlots: 3,
  impactScale: 0.5,
  lateImpactScale: 0.75,
  tutorialSeconds: 10,
  guardianHealth: 240,
  rewardDistances: [57, 91, 123, 155] as const,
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
