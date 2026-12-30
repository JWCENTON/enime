import type { Pilot } from '../ascension-types';

/** Stage-one assets are isolated from the remaining Krakow chapter. */
export function missionAssets(urls: Record<string, string>, level: number, pilot: Pilot) {
  return Object.fromEntries(
    Object.entries(urls).filter(([path]) => {
      const name = path.split('/').pop()!.replace('.glb', '');
      const boulevard =
        /\/(bulwary-v098|capsules-v0981|wawel-modules-v0981|stage1-v0982|golden-hour)\//.test(path);
      if (level === 1) return stageOneAsset(boulevard, name, pilot);
      return (
        !boulevard &&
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
