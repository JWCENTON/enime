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

/** Limit only the coarse display mesh. A triangle touching the paving can have
 * a vertex up to one grid diagonal outside it. Keep the simulation terrain intact. */
export function courtTerrainCap(route: Route, base: number, gridDiagonal: number) {
  const project = courtCoordinates(route);
  return (point: Point, height: number) => {
    const { lateral, forward } = project(point);
    const dx = Math.max(0, Math.abs(lateral) - court.width / 2);
    const dz = Math.max(0, Math.abs(forward) - court.depth / 2);
    return dx * dx + dz * dz <= gridDiagonal * gridDiagonal ? Math.min(height, base) : height;
  };
}
