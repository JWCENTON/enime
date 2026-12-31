import type { Threat } from '../ascension-types.ts';

import { avenue } from '../config/star-avenue.ts';
export { avenue } from '../config/star-avenue.ts';

export interface StarView {
  readonly count: number;
  readonly remaining: number;
  readonly next: number;
  collected(index: number): boolean;
}

/** All activation tests use the same metre-based route coordinates as locomotion. */
export class StarAvenue implements StarView {
  private mask = 0;
  private hits = 0;
  private timer = 0;
  private current = 0;
  get count() {
    return this.hits;
  }
  get remaining() {
    return this.timer;
  }
  get next() {
    return this.current;
  }
  collected(index: number) {
    return (this.mask & (1 << index)) !== 0;
  }
  reset() {
    this.current = 0;
    this.mask = 0;
    this.hits = 0;
    this.timer = 0;
  }
  advance(dt: number, from: number, lane: number, to: number, endLane: number) {
    if (dt <= 0) return;
    this.timer = this.timer <= dt + 1e-9 ? 0 : this.timer - dt;
    if (this.current < 0) return;
    const dx = to - from,
      dy = endLane - lane;
    while (this.current < avenue.plates.length) {
      const p = avenue.plates[this.current];
      if (to < p.distance - avenue.radius) return;
      const x = p.distance - from,
        y = p.lane - lane;
      const t = Math.max(0, Math.min(1, (x * dx + y * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(x - dx * t, y - dy * t) <= avenue.radius) {
        this.mask |= 1 << this.current;
        this.hits++;
        if (this.hits === avenue.required) {
          this.timer = avenue.seconds;
          this.current = -1;
          return;
        }
      } else if (to <= p.distance + avenue.radius) return;
      this.current++;
    }
    this.current = -1;
  }
}

export function affectedByPulse(t: Threat) {
  return !t.bossPart && t.kind !== 'missile' && !t.environmentFlight && t.state !== 'EXIT';
}
