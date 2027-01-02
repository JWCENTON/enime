import type { Threat } from '../ascension-types.ts';

const baseNames = [
  'aleja-zadlo',
  'aleja-bastion',
  'aleja-wing',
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
  const base = renderBase(threat, wawel, aleja);
  return detail === 0 ? base : base + '-lod' + detail;
}
function renderBase(threat: Readonly<Threat>, wawel: boolean, aleja: boolean) {
  if (aleja) {
    const name = avenueModel(threat);
    if (name) return name;
  }
  return wawel && threat.kind !== 'missile'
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
}

function ordinaryScout(threat: Readonly<Threat>) {
  return threat.kind === 'scout' && (!threat.archetype || threat.archetype === 'scout');
}

function avenueModel(threat: Readonly<Threat>) {
  if (threat.bossPart === 'guardian') return 'aleja-zadlo';
  if (threat.kind === 'heavy') return 'aleja-bastion';
  if (threat.archetype === 'flanker') return 'aleja-wing';
  return ordinaryScout(threat) ? 'iskra' : undefined;
}
