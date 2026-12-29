import playable from '../../assets/world/krakow/wawel-playable-v098.json' with { type: 'json' };
import pois from '../../assets/world/krakow/wawel-poi.json' with { type: 'json' };
import type { EnvironmentalEventDefinition } from '../systems/environmental-event-system.ts';

const dragon = pois.find((poi) => poi.name === 'Smok Wawelski');
export const environmentalEvents: Readonly<
  Record<string, readonly EnvironmentalEventDefinition[]>
> = {
  'krk-01': dragon
    ? [
        {
          id: 'wawel-dragon-fire',
          prepareDistance: playable.distanceMapping['196'],
          triggerDistance: playable.distanceMapping['219'],
          warmup: 1.1,
          duration: 2,
          landmark: { x: playable.dragon.x, z: playable.dragon.z, height: 2.55 },
          destination: { distance: playable.distanceMapping['255'], lane: 6, height: 2.4 },
          formation: [-1.6, 0, 1.6],
          radius: 2.5,
        },
      ]
    : [],
};
