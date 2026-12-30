import type { WorldSpace } from '../world/world-space.ts';
import type { Vec } from '../steering.ts';

export function projectContactShadow(world: WorldSpace, caster: Vec, radius: number) {
  const altitude = Math.max(0, caster.y - world.surfaceHeight(caster.x, caster.z));
  const x = caster.x + Math.min(0.7, altitude * 0.1),
    z = caster.z - Math.min(0.5, altitude * 0.075);
  return { x, z, radius: radius * (1 + altitude * 0.09), opacity: 1 / (1 + altitude * 0.32) };
}
export function sampleContactShadow(world: WorldSpace, caster: Vec, radius: number) {
  const projected = projectContactShadow(world, caster, radius);
  const { x, z } = projected;
  const h = world.surfaceHeight(x, z);
  const dx = (world.ground(x + 0.35, z) - world.ground(x - 0.35, z)) / 0.7;
  const dz = (world.ground(x, z + 0.35) - world.ground(x, z - 0.35)) / 0.7;
  return {
    position: { x, y: h + 0.04, z },
    normal: { x: -dx, y: 1, z: -dz },
    radius: projected.radius,
    opacity: projected.opacity,
  };
}
