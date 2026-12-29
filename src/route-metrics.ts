import playable from '../assets/world/krakow/wawel-playable-v0981.json' with { type: 'json' };
import lengths from '../assets/world/krakow/route-lengths.json' with { type: 'json' };
export const TRAVEL_SPEED_METERS_PER_SECOND = 2.2;
export function routeLengthMeters(level: number) {
  return level === 1 ? playable.length : (lengths[level - 1] ?? lengths.at(-1)!);
}
export function routeDurationSeconds(level: number) {
  return routeLengthMeters(level) / TRAVEL_SPEED_METERS_PER_SECOND;
}
