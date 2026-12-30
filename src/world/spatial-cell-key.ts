/** Exact numeric key for geographic sector cells; large external coordinates retain a string fallback. */
export function spatialCellKey(x: number, z: number): number | string {
  const limit = 65536;
  if (Math.abs(x) < limit && Math.abs(z) < limit) return (x + limit) * 131072 + z + limit;
  return x + ',' + z;
}
