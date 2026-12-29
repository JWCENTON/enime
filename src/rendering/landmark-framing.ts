import type { GameplayView } from './gameplay-view.ts';
import { WAWEL_ORIGIN } from '../world/geography.ts';
import pois from '../../assets/world/krakow/wawel-poi.json' with { type: 'json' };

interface LandmarkCue {
  level: number;
  start: number;
  end: number;
  x: number;
  z: number;
  height: number;
}
const dragon = pois.find((poi) => poi.name === 'Smok Wawelski');
const cues: readonly LandmarkCue[] = dragon
  ? [
      {
        level: 1,
        start: 210,
        end: 252,
        x: dragon.x - WAWEL_ORIGIN.x,
        z: dragon.z - WAWEL_ORIGIN.z,
        height: 2,
      },
    ]
  : [];

/** A bounded presentation cue leaves route, weapons and simulation untouched. */
export function landmarkFraming(battle: GameplayView) {
  const distance = battle.routeDistanceMeters;
  const cue = cues.find(
    (item) => item.level === battle.level && distance > item.start && distance < item.end,
  );
  if (!cue) return undefined;
  const t = (distance - cue.start) / (cue.end - cue.start);
  const edge = Math.min(1, t * 5, (1 - t) * 5);
  const weight = edge * edge * (3 - 2 * edge);
  const point = battle.world.toView(distance, {
    x: cue.x,
    z: cue.z,
    y: battle.world.ground(cue.x, cue.z) + cue.height,
  });
  return { point, weight };
}
