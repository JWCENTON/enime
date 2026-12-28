import { Route, type Point } from '../navigation.ts';

export type RouteIssue = { kind: string; distance: number; detail: string };
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const angleDifference = (a: number, b: number) =>
  Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** Audit geometry without changing geographically justified turns. */
export class RouteValidator {
  inspect(points: readonly Point[], blocked?: (distance: number) => boolean): RouteIssue[] {
    const issues: RouteIssue[] = [];
    let distance = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      const length = gap(a, b);
      if (length < 0.001) issues.push({ kind: 'DUPLICATE', distance, detail: `Node ${i}` });
      if (i > 1) {
        const p = points[i - 2];
        if (gap(p, b) < 0.001 && length >= 0.001)
          issues.push({ kind: 'BACKTRACK', distance, detail: `Nodes ${i - 2}–${i}` });
        else if (
          length > 0.001 &&
          gap(p, a) > 0.001 &&
          angleDifference(Math.atan2(a.z - p.z, a.x - p.x), Math.atan2(b.z - a.z, b.x - a.x)) >
            Math.PI * 0.85
        )
          issues.push({ kind: 'TURN_REVIEW', distance, detail: `Node ${i - 1}` });
      }
      distance += length;
    }
    if (points.length < 2 || issues.some((i) => i.kind === 'DUPLICATE')) return issues;
    const route = new Route([...points]);
    let previous = route.frame(0).angle;
    let wasBlocked = false;
    for (let d = 0; d <= route.length; d += 0.25) {
      const angle = route.frame(d).angle;
      if (angleDifference(previous, angle) > 0.35)
        issues.push({
          kind: 'ORIENTATION_JUMP',
          distance: d,
          detail: 'Heading changes >20 degrees per 25 cm',
        });
      previous = angle;
      const collision = blocked?.(d) ?? false;
      if (collision && !wasBlocked)
        issues.push({ kind: 'BUILDING_COLLISION', distance: d, detail: 'Pilot centreline' });
      wasBlocked = collision;
    }
    return issues;
  }
  connection(end: Point, start: Point): RouteIssue | undefined {
    const distance = gap(end, start);
    if (distance > 1)
      return { kind: 'SECTOR_GAP', distance, detail: 'Endpoints differ by more than one metre' };
  }
}
