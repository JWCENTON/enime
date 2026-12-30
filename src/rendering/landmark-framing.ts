import type { GameplayView } from './gameplay-view.ts';
import { WAWEL_ORIGIN } from '../world/geography.ts';
import sector from '../../assets/world/krakow/wawel-playable-v0981.json' with { type: 'json' };
import pois from '../../assets/world/krakow/wawel-poi.json' with { type: 'json' };

interface LandmarkCue {
  level: number;
  start: number;
  end: number;
  x: number;
  z: number;
  height: number;
  liftPitch?: number;
  nearFade?: readonly [number, number];
  lateralOffsetScale?: number;
  lateralYawResponse?: number;
}
const dragon = pois.find((poi) => poi.name === 'Smok Wawelski');
const cathedral = sector.buildings.find((b) => b.name === 'Wieża Zygmuntowska');
const castleCue: LandmarkCue[] = cathedral
  ? [
      {
        level: 1,
        start: sector.distanceMapping['492'],
        end: sector.distanceMapping['570'],
        x:
          cathedral.points.reduce((sum, p) => sum + p[0], 0) / cathedral.points.length -
          WAWEL_ORIGIN.x,
        z:
          cathedral.points.reduce((sum, p) => sum + p[1], 0) / cathedral.points.length -
          WAWEL_ORIGIN.z,
        height: 28,
        liftPitch: 7,
      },
    ]
  : [];
const cues: readonly LandmarkCue[] = dragon
  ? [
      {
        level: 1,
        start: 168.5,
        end: 216,
        x: sector.dragon.x,
        z: sector.dragon.z,
        height: 3,
        nearFade: [2, 9],
        lateralOffsetScale: 0.2,
        lateralYawResponse: 0.14,
      },
      ...castleCue,
    ]
  : castleCue;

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
  const side = Math.sign(point.x);
  const lane = battle.world.toView(distance, battle.playerFoot).x;
  const yawWeight =
    side * Math.max(0.5, Math.min(1, 1 - side * lane * (cue.lateralYawResponse ?? 0)));
  return {
    point,
    weight,
    yawWeight,
    liftPitch: cue.liftPitch ?? 0,
    nearFade: cue.nearFade ?? [18, 30],
    lateralOffsetScale: cue.lateralOffsetScale ?? 0.55,
  };
}
