import type { Sector } from '../campaign/encounter-types.ts';

export const avenue = Object.freeze({
  routeId: 'krk-02',
  required: 3,
  radius: 0.79,
  preview: 19,
  seconds: 6,
  reinforcementDelay: 0.35,
  arrivalSeconds: 0.6,
  initialScouts: 4,
  maxThreats: 14,
  scoutHp: 10,
  flankerHp: 15,
  heavyHp: 50,
  heavyDistance: 184,
  shieldHp: 100,
  guardianHp: 170,
  // Collection windows deliberately avoid the sharp descent and final turn.
  rewardDistances: [72, 85, 98],
  plates: [
    { distance: 111, lane: -1.85 },
    { distance: 114.3, lane: -0.55 },
    { distance: 117.6, lane: 1.75 },
    { distance: 120.9, lane: 0.65 },
    { distance: 124.2, lane: -1.45 },
  ],
} as const);
export const isStarAvenue = (sector?: Sector) => sector?.routeId === avenue.routeId;

/** Authored gun ports measured from the supplied ŻĄDŁO mesh, in GLB metres. */
export const zadlo = Object.freeze({ scale: 1.55, portX: 0.29, portY: -0.21, portZ: 0.648 });
export function zadloPort(
  position: { x: number; y: number; z: number },
  yaw: number,
  right: boolean,
) {
  const x = (right ? 1 : -1) * zadlo.portX;
  return {
    x: position.x + zadlo.scale * (x * Math.cos(yaw) + zadlo.portZ * Math.sin(yaw)),
    y: position.y + zadlo.scale * zadlo.portY,
    z: position.z + zadlo.scale * (-x * Math.sin(yaw) + zadlo.portZ * Math.cos(yaw)),
  };
}
