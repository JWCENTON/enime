import { campaignObjects } from './campaign-object-catalog.ts';
import { footprint } from '../navigation.ts';
import type { WawelProp } from './wawel-props.ts';

export function propFootprint(prop: WawelProp) {
  const definition = campaignObjects[prop.kind];
  const [width, z, height] = definition?.collision ?? [0.3, 0.3, 1];
  const x = prop.kind === 'wisla-balustrade-240' ? width * prop.scaleX : width;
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
    ballistic: definition?.ballistic ?? false,
  };
}
