import type { Threat } from '../ascension-types.ts';

const baseNames = [
  'iskra',
  'iskra-armored',
  'scout-drone',
  'heavy-drone',
  'missile',
  'drone-flanker',
  'drone-kamikaze',
  'drone-hunter',
  'drone-shield',
  'drone-sniper',
  'drone-carrier',
  'drone-elite',
];
export const droneRenderNames = baseNames.flatMap((name) => [name, `${name}-lod1`, `${name}-lod2`]);
export function droneRenderName(
  threat: Readonly<Threat>,
  detail: number,
  wawel = false,
  aleja = false,
) {
  const base =
    aleja && ordinaryScout(threat)
      ? 'iskra'
      : wawel && threat.kind !== 'missile'
        ? threat.kind === 'heavy'
          ? 'iskra-armored'
          : 'iskra'
        : threat.archetype && threat.archetype !== 'scout' && threat.archetype !== 'heavy'
          ? 'drone-' + threat.archetype
          : threat.kind === 'scout'
            ? 'scout-drone'
            : threat.kind === 'heavy'
              ? 'heavy-drone'
              : 'missile';
  return detail === 0 ? base : `${base}-lod${detail}`;
}

function ordinaryScout(threat: Readonly<Threat>) {
  return threat.kind === 'scout' && (!threat.archetype || threat.archetype === 'scout');
}
