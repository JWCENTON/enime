import { guardianEyeRadius, iskra, iskraAnchor } from './iskra.ts';
import type { Vec } from '../steering.ts';

// Local positions of the amber arcs in the Blender duct mesh, after glTF Y-up export.
// Each arc is on the forward rim, not at the propeller pivot.
const scale = 1.95 * iskra.armoredScale;
export const lightFlashSeconds = 0.18;
export const guardianLights = [
  { id: 'eye', x: 0, y: 0, z: 0, radius: guardianEyeRadius },
  ...([-1, 1] as const).flatMap((side) => [
    {
      id: 'front' + side,
      x: side * 0.555 * scale,
      y: 0.002 * scale,
      z: (0.291 + 0.291) * scale,
      radius: 0.186,
    },
    {
      id: 'rear' + side,
      x: side * 0.495 * scale,
      y: 0.135 * scale,
      z: (0.273 - 0.357) * scale,
      radius: 0.17,
    },
  ]),
];
export function lightPosition(
  center: Vec,
  yaw: number,
  light: (typeof guardianLights)[number],
): Vec {
  if (light.id === 'eye') return iskraAnchor(center, yaw, true, 'Eye');
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return {
    x: center.x + light.x * c + light.z * s,
    y: center.y + light.y,
    z: center.z - light.x * s + light.z * c,
  };
}
