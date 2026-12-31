import type { Sector } from '../campaign/encounter-types.ts';

export const avenue = Object.freeze({
  routeId: 'krk-02',
  required: 3,
  radius: 0.79,
  preview: 19,
  seconds: 3,
  initialScouts: 4,
  maxThreats: 18,
  plates: [
    { distance: 78, lane: -1.85 },
    { distance: 92, lane: -0.55 },
    { distance: 106, lane: 1.75 },
    { distance: 120, lane: 0.65 },
    { distance: 134, lane: -1.45 },
  ],
} as const);
export const isStarAvenue = (sector?: Sector) => sector?.routeId === avenue.routeId;
