import type { Sector } from '../campaign/encounter-types.ts';
import { isWawelSlice } from './stage-one.ts';
import { isStarAvenue } from './star-avenue.ts';

/** Authored WalkFire rigs use the measured offset weapon mount. */
export const usesWalkingPilot = (sector?: Sector) => isWawelSlice(sector) || isStarAvenue(sector);
