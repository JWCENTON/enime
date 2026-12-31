import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { WorldSpace } from '../world/world-space';
import { court } from '../world/wawel-court';
import { topSurfaceUvBounds } from './top-surface-uv';

export function createCourtSurface(
  assets: ReadonlyMap<string, GLTF>,
  world: WorldSpace,
  center: { x: number; y: number; z: number },
  yaw: number,
) {
  const source = assets.get('plac05')?.scene.getObjectByName('Court18x24');
  if (!(source instanceof THREE.Mesh)) return;
  const geometry = new THREE.PlaneGeometry(court.width, court.depth, 24, 32).rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position,
    uv = geometry.attributes.uv;
  const { u0, v0, u1, v1 } = topSurfaceUvBounds(source.geometry);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      z = positions.getZ(i);
    const wx = center.x + Math.cos(yaw) * x + Math.sin(yaw) * z,
      wz = center.z - Math.sin(yaw) * x + Math.cos(yaw) * z;
    positions.setXYZ(i, wx, world.ground(wx, wz) + 0.345, wz);
    uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * (1 - uv.getY(i)));
  }
  geometry.computeVertexNormals();
  const material = Array.isArray(source.material) ? source.material[0] : source.material;
  const copy = material.clone();
  const mesh = new THREE.Mesh(geometry, copy);
  return mesh;
}
