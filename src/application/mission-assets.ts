import type { Pilot } from '../ascension-types';

/** Stage-one assets are isolated from the remaining Krakow chapter. */
export function missionAssets(urls: Record<string, string>, level: number, pilot: Pilot) {
  return Object.fromEntries(
    Object.entries(urls).filter(([path]) => {
      const name = path.split('/').pop()!.replace('.glb', '');
      const boulevard =
        /\/(bulwary-v098|capsules-v0981|wawel-modules-v0981|stage1-v0982|golden-hour)\//.test(path);
      if (level <= 2 && name === 'campaign-vessels') return true;
      if (level <= 2 && /^(aleja-trees|green04|river-launch)(-low)?$/.test(name)) return false;
      if (level === 1) return stageOneAsset(boulevard, name, pilot);
      if (level === 2) return alejaAsset(boulevard, name, pilot);
      return (
        !boulevard &&
        !name.startsWith('aleja-') &&
        !name.startsWith('wawel-') &&
        !name.startsWith('iskra') &&
        !name.endsWith('-v097') &&
        !name.endsWith('-walk') &&
        name !== 'smok-v0971'
      );
    }),
  );
}

function stageOneAsset(boulevard: boolean, name: string, pilot: Pilot) {
  if (boulevard && /^(lamp|linden|maple|poplar)(-low)?$/.test(name)) return false;
  return (
    boulevard ||
    name.startsWith('iskra') ||
    ['wawel-v09810', 'wawel-survey-v0986'].includes(name) ||
    name === 'smok-v0971' ||
    name === `${pilot}-walk` ||
    name === `${pilot}-armor-kit` ||
    ['weapon-pistol', 'weapon-reinforced-pistol', 'weapon-dual-pistol'].includes(name) ||
    name.startsWith('missile')
  );
}

function alejaAsset(boulevard: boolean, name: string, pilot: Pilot) {
  return (
    (name.startsWith('aleja-') &&
      (!name.startsWith('aleja-nova-') || pilot === 'nova') &&
      (pilot === 'kai' || (!name.startsWith('aleja-weapon-') && name !== 'aleja-kai-plates'))) ||
    /^crack-[123]$/.test(name) ||
    name === 'wawel-v09810' ||
    name === pilot + '-walk' ||
    name === pilot + '-armor-kit' ||
    /^(iskra|missile)(-lod[12])?$/.test(name) ||
    name.startsWith('weapon-') ||
    (boulevard &&
      /^(bench|bin|golden-lamp|flower-trough|river-launch|wisla-post|wisla-balustrade-240|green04|plac05|wawel02)(-low)?$/.test(
        name,
      ))
  );
}
