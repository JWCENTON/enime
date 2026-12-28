import type { Pilot } from './ascension.ts';
export function pilotModel(pilot: Pilot, stage: number) {
  return stage < 2
    ? pilot
    : stage === 2
      ? pilot + '-armor'
      : stage === 3
        ? pilot + '-exo'
        : pilot + '-mech';
}
