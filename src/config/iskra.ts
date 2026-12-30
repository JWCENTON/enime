import type { Threat } from '../ascension-types.ts';
import type { Vec } from '../steering.ts';
import manifest from '../../tools/blender/iskra-v0981/manifest.json' with { type: 'json' };

export const iskra = Object.freeze({
  scoutScale: 0.72,
  armoredScale: 1.1,
  scoutWarning: 1.2,
  guardianWarning: 1,
  cooldown: 4.5,
  maxAltitude: 3.4,
  escortThresholds: [0.7, 0.35],
  escorts: 2,
});
/** Shared altitude gate for combat and the visible approach representation. */
export const iskraArrivalSeconds = 0.75;
export function iskraCombatActive(
  position: Vec & { arrivalRemaining?: number },
  surfaceHeight: number,
) {
  return (
    !(position.arrivalRemaining && position.arrivalRemaining > 0) &&
    position.y < surfaceHeight + iskra.maxAltitude
  );
}
export const armoredGuardian = (threat: Pick<Threat, 'bossPart'>, level: number) =>
  level === 1 && threat.bossPart === 'guardian';
export function iskraAnchor(
  position: Vec,
  yaw: number,
  heavy: boolean,
  name: 'Eye' | 'Laser_C' | 'Laser_L' | 'Laser_R',
): Vec {
  const anchors = heavy
    ? manifest['iskra-armored.glb'].localAnchors
    : manifest['iskra.glb'].localAnchors;
  const vector = (anchors as Record<string, number[]>)[name];
  const [x, y, z] = vector;
  const scale = heavy ? iskra.armoredScale : iskra.scoutScale;
  return {
    x: position.x + (x * Math.cos(yaw) + z * Math.sin(yaw)) * scale,
    y: position.y + y * scale,
    z: position.z + (-x * Math.sin(yaw) + z * Math.cos(yaw)) * scale,
  };
}
export const guardianEyeRadius = manifest['iskra-armored.glb'].eyeRadius * iskra.armoredScale;
