import * as THREE from 'three';
import playable from '../../assets/world/krakow/wawel-playable-v0981.json';
import { wawelSurface } from './wawel-surfaces';
/** The same offline wall data defines static rendering and collision footprints. */
export function buildWawelWalls(textures?: ReadonlyMap<string, THREE.Texture>) {
  const group = new THREE.Group(),
    geometry = new THREE.BoxGeometry(1, 1, 1);
  const brick = new THREE.MeshStandardMaterial({ ...wawelSurface('brick_wall_006', textures) });
  const stone = new THREE.MeshStandardMaterial({ color: 0xb8a38b, roughness: 0.92 });
  const walls = new THREE.InstancedMesh(geometry, brick, playable.walls.length),
    caps = new THREE.InstancedMesh(geometry, stone, playable.walls.length);
  const dummy = new THREE.Object3D();
  playable.walls.forEach((w, i) => {
    dummy.rotation.y = w.angle;
    dummy.position.set(w.x, w.y + w.height * 0.5 - 0.25, w.z);
    dummy.scale.set(0.9, w.height + 0.5, w.length + 0.08);
    dummy.updateMatrix();
    walls.setMatrixAt(i, dummy.matrix);
    dummy.position.y = w.y + w.height + 0.07;
    dummy.scale.set(1.05, 0.17, w.length + 0.08);
    dummy.updateMatrix();
    caps.setMatrixAt(i, dummy.matrix);
  });
  walls.computeBoundingSphere();
  caps.computeBoundingSphere();
  group.add(walls, caps);
  return group;
}
