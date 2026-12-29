import terrain from '../../assets/world/krakow/wawel-terrain.json' with { type: 'json' };
import playable from '../../assets/world/krakow/wawel-playable-v098.json' with { type: 'json' };
const convergence = ((19.9321 - 19) * Math.sin((50.05265 * Math.PI) / 180) * Math.PI) / 180;
const c = Math.cos(convergence),
  s = Math.sin(convergence);
export function gridToLocal(e: number, n: number) {
  const de = e - terrain.origin[0],
    dn = n - terrain.origin[1];
  return { x: s * de - c * dn, z: -c * de - s * dn };
}
export function localToGrid(x: number, z: number) {
  return { e: terrain.origin[0] - c * z + s * x, n: terrain.origin[1] - s * z - c * x };
}
export function groundHeight(x: number, z: number) {
  return sampleHeight(x, z, terrain.values);
}
export function playableGroundHeight(x: number, z: number) {
  return sampleHeight(x, z, playable.terrainValues);
}
function sampleHeight(x: number, z: number, values: readonly number[]) {
  const p = localToGrid(x, z),
    ix = Math.max(0, Math.min(terrain.width - 1, (p.e - terrain.west) / terrain.stepX)),
    iy = Math.max(0, Math.min(terrain.height - 1, (terrain.north - p.n) / terrain.stepY));
  const x0 = Math.floor(ix),
    y0 = Math.floor(iy),
    x1 = Math.min(terrain.width - 1, x0 + 1),
    y1 = Math.min(terrain.height - 1, y0 + 1),
    a = ix - x0,
    b = iy - y0;
  const v = (xx: number, yy: number) => values[yy * terrain.width + xx];
  return a + b <= 1
    ? v(x0, y0) * (1 - a - b) + v(x1, y0) * a + v(x0, y1) * b
    : v(x1, y1) * (a + b - 1) + v(x1, y0) * (1 - b) + v(x0, y1) * (1 - a);
}
