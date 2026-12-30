import { Route, type Point } from '../navigation.ts';

export type RouteIssueKind =
  | 'INVALID_ROUTE'
  | 'DUPLICATE'
  | 'BACKTRACK'
  | 'TURN_REVIEW'
  | 'ORIENTATION_JUMP'
  | 'BUILDING_COLLISION'
  | 'SECTOR_GAP';
export type RouteIssue = { kind: RouteIssueKind; distance: number; detail: string };
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const angleDifference = (a: number, b: number) =>
  Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const samePoint = (a: Point, b: Point) => gap(a, b) < 0.001;

/** Audit geometry without changing geographically justified turns. */
export class RouteValidator {
  inspect(
    points: readonly Point[],
    blocked?: (distance: number, previousDistance: number) => boolean,
  ): RouteIssue[] {
    if (points.length < 2 || points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.z)))
      return [
        { kind: 'INVALID_ROUTE', distance: 0, detail: 'Expected at least two finite points' },
      ];
    const issues = this.inspectNodes(points);
    if (issues.some((i) => i.kind === 'DUPLICATE')) return issues;
    return [...issues, ...this.inspectFrames(new Route([...points]), blocked)];
  }
  private inspectNodes(points: readonly Point[]): RouteIssue[] {
    const issues: RouteIssue[] = [];
    let distance = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        length = gap(a, b);
      if (samePoint(a, b)) issues.push({ kind: 'DUPLICATE', distance, detail: `Node ${i}` });
      else if (i > 1) {
        const p = points[i - 2];
        if (samePoint(p, b))
          issues.push({ kind: 'BACKTRACK', distance, detail: `Nodes ${i - 2}–${i}` });
        else if (this.isSharpTurn(p, a, b))
          issues.push({ kind: 'TURN_REVIEW', distance, detail: `Node ${i - 1}` });
      }
      distance += length;
    }
    return issues;
  }
  private isSharpTurn(p: Point, a: Point, b: Point) {
    return (
      !samePoint(p, a) &&
      angleDifference(Math.atan2(a.z - p.z, a.x - p.x), Math.atan2(b.z - a.z, b.x - a.x)) >
        Math.PI * 0.85
    );
  }
  private inspectFrames(
    route: Route,
    blocked?: (distance: number, previousDistance: number) => boolean,
  ): RouteIssue[] {
    const issues: RouteIssue[] = [];
    let previousAngle = route.frame(0).angle,
      previousDistance = 0,
      wasBlocked = false;
    for (let sample = 0; sample <= Math.ceil(route.length / 0.25); sample++) {
      const distance = Math.min(route.length, sample * 0.25),
        angle = route.frame(distance).angle;
      if (angleDifference(previousAngle, angle) > 0.35)
        issues.push({
          kind: 'ORIENTATION_JUMP',
          distance,
          detail: 'Heading changes >20 degrees per 25 cm',
        });
      const collision = blocked?.(distance, previousDistance) ?? false;
      if (collision && !wasBlocked)
        issues.push({ kind: 'BUILDING_COLLISION', distance, detail: 'Pilot centreline sweep' });
      previousAngle = angle;
      previousDistance = distance;
      wasBlocked = collision;
    }
    return issues;
  }
  connection(end: Point, start: Point): RouteIssue | undefined {
    const distance = gap(end, start);
    if (distance > 1)
      return { kind: 'SECTOR_GAP', distance, detail: 'Endpoints differ by more than one metre' };
    return undefined;
  }
}
