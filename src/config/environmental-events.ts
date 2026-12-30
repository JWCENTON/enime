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
          // Move the entire formation and salvo forward by 2 s at 2.2 m/s.
          prepareDistance: 171.1,
          triggerDistance: 186.1,
          warmup: 2.2,
          salvoSeconds: 0.85,
          duration: 2,
          landmark: {
            x: playable.dragon.x,
            z: playable.dragon.z,
            height: dragonAnchor('mouth').height,
          },
          emitterOffset: dragonAnchor('mouth'),
          destination: { distance: 211, lane: 2.8, height: 2.4 },
          formation: [-1.25, 0, 1.25],
          radius: 2.5,
        },
      ]
    : [],
};
