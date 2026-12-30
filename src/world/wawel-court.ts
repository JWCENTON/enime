import type { Route, Point } from '../navigation.ts';

export const court = Object.freeze({ forward: 8, depth: 24, width: 18 });

/** Signed metres in the terminal tangent frame. The pavement keeps curving beyond the gate. */
export function courtCoordinates(route: Route) {
  const end = route.frame(route.length);
  const c = Math.cos(end.angle),
    s = Math.sin(end.angle);
  return (point: Point) => {
    const dx = point.x - end.x,
      dz = point.z - end.z;
    return { lateral: c * dx + s * dz, forward: s * dx - c * dz - court.forward };
  };
}
