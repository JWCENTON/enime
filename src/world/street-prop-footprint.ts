import { footprint } from '../navigation.ts';
import type { WawelProp } from './wawel-props.ts';

export function propFootprint(prop: WawelProp) {
  const size: Record<string, readonly [number, number, number]> = {
    lamp: [0.3, 0.3, 3.8],
    linden: [0.35, 0.35, 5.5],
    maple: [0.35, 0.35, 6],
    poplar: [0.35, 0.35, 7],
    'flower-trough': [0.95, 0.5, 0.8],
    'brick-watchtower': [3.5, 3.5, 15],
    bench: [1.05, 0.43, 1.05],
    bin: [0.35, 0.35, 1],
    'low-quay': [1.5, 0.32, 0.95],
    'retaining-wall': [2.83, 0.55, 3.8],
    'wisla-post': [0.27, 0.27, 1.05],
    'wisla-balustrade-240': [1.2 * prop.scaleX, 0.2, 1.0],
  };
  const [x, z, height] = size[prop.kind] ?? [0.3, 0.3, 1];
  return {
    ...footprint(
      [
        [-x, -z],
        [x, -z],
        [x, z],
        [-x, z],
      ].map(([a, b]) => ({
        x: prop.x + a * Math.cos(prop.angle) + b * Math.sin(prop.angle),
        z: prop.z - a * Math.sin(prop.angle) + b * Math.cos(prop.angle),
      })),
      height,
    ),
    id: `${prop.kind}:${prop.x}:${prop.z}`,
    kind: prop.kind,
    ballistic: prop.kind === 'brick-watchtower' || prop.kind === 'retaining-wall',
  };
}
