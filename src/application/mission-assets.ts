import type { Pilot } from '../ascension-types';

/** Stage-one assets are isolated from the remaining Krakow chapter. */
export function missionAssets(urls: Record<string, string>, level: number, pilot: Pilot) {
  return Object.fromEntries(
    Object.entries(urls).filter(([path]) => {
      const name = path.split('/').pop()!.replace('.glb', '');
      const boulevard = path.includes('/bulwary-v098/');
      if (level === 1)
        return (
          boulevard ||
          name.startsWith('iskra') ||
          name.startsWith('wawel-') ||
          name === 'smok-v0971' ||
          name === `${pilot}-v097` ||
          name === `${pilot}-armor-kit` ||
          ['weapon-pistol', 'weapon-reinforced-pistol', 'weapon-dual-pistol'].includes(name) ||
          name.startsWith('missile')
        );
      return (
        !boulevard &&
        !name.startsWith('wawel-') &&
        !name.startsWith('iskra') &&
        !name.endsWith('-v097') &&
        name !== 'smok-v0971'
      );
    }),
  );
}
