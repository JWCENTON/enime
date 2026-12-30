import type { Vec } from './steering.ts';
export function impactTime(a: Vec, b: Vec, c: Vec, d: Vec, radius: Vec): number | undefined {
  const x = (a.x - c.x) / radius.x,
    y = (a.y - c.y) / radius.y,
    z = (a.z - c.z) / radius.z;
  const dx = (b.x - d.x) / radius.x - x,
    dy = (b.y - d.y) / radius.y - y,
    dz = (b.z - d.z) / radius.z - z;
  const q = x * x + y * y + z * z - 1;
  if (q <= 0) return 0;
  const speed = dx * dx + dy * dy + dz * dz;
  if (speed < 1e-12) return;
  const dot = x * dx + y * dy + z * dz,
    disc = dot * dot - speed * q;
  if (disc < 0) return;
  const t = (-dot - Math.sqrt(disc)) / speed;
  return t >= 0 && t <= 1 ? t : undefined;
}
