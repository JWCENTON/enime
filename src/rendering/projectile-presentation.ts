import type { Vec } from '../steering.ts';

export const projectileGeometry = Object.freeze({
  bodyLength: 0.65,
  trailLength: 1.15,
  trailDelay: 0.025,
  clearance: 0.12,
});

/** Lift both visual meshes together; physics and the world-space XZ ray remain untouched. */
export function projectileLift(
  position: Vec,
  velocity: Vec,
  surfaceHeight: (x: number, z: number) => number,
): number {
  const speed = Math.hypot(velocity.x, velocity.y, velocity.z);
  const front = speed ? projectileGeometry.bodyLength / (2 * speed) : 0;
  const rear = speed
    ? -projectileGeometry.trailDelay - projectileGeometry.trailLength / (2 * speed)
    : 0;
  let lift = 0;
  for (let i = 0; i <= 8; i++) {
    const t = rear + ((front - rear) * i) / 8;
    const height = surfaceHeight(position.x + velocity.x * t, position.z + velocity.z * t);
    lift = Math.max(lift, height + projectileGeometry.clearance - position.y - velocity.y * t);
  }
  return lift;
}
