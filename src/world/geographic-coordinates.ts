/** Local OSM projections use metres. The Wawel survey axes are south/west; other sectors east/south. */
export function localToGeographic(
  point: readonly number[],
  origin: readonly number[],
  wawel = false,
) {
  const metresPerDegree = 111195;
  const east = wawel ? -point[1] : point[0];
  const south = wawel ? point[0] : point[1];
  return {
    latitude: origin[0] - south / metresPerDegree,
    longitude: origin[1] + east / (metresPerDegree * Math.cos((origin[0] * Math.PI) / 180)),
  };
}
