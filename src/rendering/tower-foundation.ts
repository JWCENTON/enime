import * as THREE from 'three';

/** Scale the masonry in metres and follow each wall instead of projecting across corners. */
export function finishTowerFoundation(geometry: THREE.ExtrudeGeometry) {
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(normal.getZ(i)) > 0.9) continue;
    const u = position.getX(i) * normal.getY(i) - position.getY(i) * normal.getX(i);
    uv.setXY(i, u / 2.5, position.getZ(i) / 2.5);
  }
  uv.needsUpdate = true;
}

export function towerFoundationMaterial(stone: THREE.MeshStandardMaterial) {
  const material = stone.clone();
  material.color.setHex(0xe4c6ab);
  material.emissiveMap = material.map;
  material.emissive.setHex(0xb7a592);
  material.emissiveIntensity = 0.42;
  material.normalScale.setScalar(0.28);
  material.polygonOffset = true;
  material.polygonOffsetFactor = 1;
  material.polygonOffsetUnits = 1;
  return material;
}
