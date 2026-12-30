import terrain from '../../assets/world/krakow/wawel-terrain.json' with { type: 'json' };
import baseline from '../../assets/world/krakow/wawel-playable-v098.json' with { type: 'json' };
import playable from '../../assets/world/krakow/wawel-playable-v0981.json' with { type: 'json' };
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
export function baselinePlayableGroundHeight(x: number, z: number) {
  return sampleHeight(x, z, baseline.terrainValues);
}
// Offline sampled longitudinal elevations, spatially indexed once, shared by gameplay and presentation.
const cellSize = 12;
const profileCells = new Map<string, number[]>();
const profile = playable.promenadeProfile;
const finale = profile.at(-1)!;
const beforeFinale = profile.at(-2)!;
const finaleLength = Math.hypot(finale.x - beforeFinale.x, finale.z - beforeFinale.z);
const finaleDirection = {
  x: (finale.x - beforeFinale.x) / finaleLength,
  z: (finale.z - beforeFinale.z) / finaleLength,
};
/** Authored terrace foundation at the existing end of the promenade profile. */
function terraceBlend(x: number, z: number) {
  const dx = x - finale.x,
    dz = z - finale.z;
  const along = dx * finaleDirection.x + dz * finaleDirection.z;
  const across = Math.abs(dx * finaleDirection.z - dz * finaleDirection.x);
  const outside = Math.max(across - 9, -5 - along, along - 21, 0);
  return Math.max(0, 1 - outside / 4);
}
const key = (x: number, z: number) => Math.floor(x / cellSize) + ':' + Math.floor(z / cellSize);
for (let i = 1; i < profile.length; i++) {
  const a = profile[i - 1],
    b = profile[i];
  for (
    let x = Math.floor((Math.min(a.x, b.x) - 11) / cellSize);
    x <= Math.floor((Math.max(a.x, b.x) + 11) / cellSize);
    x++
  )
    for (
      let z = Math.floor((Math.min(a.z, b.z) - 11) / cellSize);
      z <= Math.floor((Math.max(a.z, b.z) + 11) / cellSize);
      z++
    ) {
      const k = x + ':' + z,
        list = profileCells.get(k) ?? [];
      list.push(i);
      profileCells.set(k, list);
    }
}
export function playableGroundHeight(x: number, z: number) {
  const terrain = sampleHeight(x, z, playable.terrainValues),
    lx = x + 80.32,
    lz = z + 54.55;
  let nearest = Infinity,
    height = terrain;
  for (const i of profileCells.get(key(lx, lz)) ?? []) {
    const a = profile[i - 1],
      b = profile[i],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((lx - a.x) * dx + (lz - a.z) * dz) / (dx * dx + dz * dz)));
    const distance = Math.hypot(lx - a.x - t * dx, lz - a.z - t * dz);
    if (distance < nearest) {
      nearest = distance;
      height = a.y + (b.y - a.y) * t;
    }
  }
  const blend = Math.max(0, Math.min(1, (11 - nearest) / 4));
  const natural = terrain + (height - terrain) * blend;
  return natural + (finale.y - natural) * terraceBlend(lx, lz);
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
