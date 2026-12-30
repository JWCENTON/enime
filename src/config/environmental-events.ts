import { dragonAnchor } from './dragon-presentation.ts';
import playable from '../../assets/world/krakow/wawel-playable-v0981.json' with { type: 'json' };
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
          landmark: {
            x: playable.dragon.x,
            z: playable.dragon.z,
            height: dragonAnchor('mouth').height,
          },
          emitterOffset: dragonAnchor('mouth'),
          destination: { distance: 211, lane: 2.8, height: 2.4 },
          formation: [-0.8, 0, 0.8],
          radius: 2.5,
        },
      ]
    : [],
};
