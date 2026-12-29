import pois from '../../assets/world/krakow/wawel-poi.json' with { type: 'json' };
import { WAWEL_ORIGIN } from '../world/geography.ts';
import type { EnvironmentalEventDefinition } from '../systems/environmental-event-system.ts';

const dragon = pois.find((poi) => poi.name === 'Smok Wawelski');
export const environmentalEvents: Readonly<
  Record<string, readonly EnvironmentalEventDefinition[]>
> = {
  'krk-01': dragon
    ? [
        {
          id: 'wawel-dragon-fire',
          prepareDistance: 196,
          triggerDistance: 219,
          warmup: 1.1,
          duration: 2,
          landmark: { x: dragon.x - WAWEL_ORIGIN.x, z: dragon.z - WAWEL_ORIGIN.z, height: 2.55 },
          destination: { distance: 255, lane: 6, height: 2.4 },
          formation: [-1.6, 0, 1.6],
          radius: 2.5,
        },
      ]
    : [],
};
