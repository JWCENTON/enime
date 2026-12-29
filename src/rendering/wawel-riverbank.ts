import * as THREE from 'three';
import type { Route } from '../navigation';
import { WAWEL_ORIGIN } from '../world/geography';
import { groundHeight, localToGrid } from '../world/terrain-height';
import terrain from '../../assets/world/krakow/wawel-terrain.json';

function surface(x: number, z: number) {
  return groundHeight(x + WAWEL_ORIGIN.x, z + WAWEL_ORIGIN.z);
}
function isWater(x: number, z: number) {
  const grid = localToGrid(x + WAWEL_ORIGIN.x, z + WAWEL_ORIGIN.z);
  const ix = Math.round((grid.e - terrain.west) / terrain.stepX);
  const iy = Math.round((terrain.north - grid.n) / terrain.stepY);
  return (
    ix >= 0 &&
    ix < terrain.width &&
    iy >= 0 &&
    iy < terrain.height &&
    !!terrain.water[iy * terrain.width + ix]
  );
}

/** Place original ornamental rails only at classified river banks outside the play corridor. */
export function riverRailings(route: Route) {
  const group = new THREE.Group();
  const segments: { x: number; y: number; z: number; angle: number; length: number }[] = [];
  let last: THREE.Vector3 | undefined;
  for (let distance = 150; distance <= route.length; distance += 2) {
    let edge: THREE.Vector3 | undefined;
    for (let offset = 4.8; offset < 15; offset += 0.6) {
      const probe = route.world(distance, -offset, 0);
      if (!isWater(probe.x, probe.z)) continue;
      const p = route.world(distance, -Math.max(4.4, offset - 1.6), 0);
      edge = new THREE.Vector3(p.x, surface(p.x, p.z) + 0.03, p.z);
      break;
    }
    if (edge && last) {
      const length = edge.distanceTo(last);
      if (length < 3.6 && length > 0.6) {
        const midpoint = edge.clone().add(last).multiplyScalar(0.5);
        segments.push({
          x: midpoint.x,
          y: midpoint.y,
          z: midpoint.z,
          angle: Math.atan2(edge.x - last.x, edge.z - last.z),
          length,
        });
      }
    }
    last = edge;
  }
  const marble = new THREE.MeshStandardMaterial({ color: 0xb8a38b, roughness: 0.92 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x26373a, metalness: 0.65, roughness: 0.5 });
  const dummy = new THREE.Object3D();
  const post = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), marble, segments.length);
  const rail = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), marble, segments.length);
  const bar = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1, 7),
    iron,
    segments.length * 5,
  );
  segments.forEach((s, i) => {
    dummy.rotation.y = s.angle;
    dummy.position.set(s.x, s.y + 0.48, s.z);
    dummy.scale.set(0.32, 0.96, 0.32);
    dummy.updateMatrix();
    post.setMatrixAt(i, dummy.matrix);
    dummy.position.y = s.y + 0.91;
    dummy.scale.set(0.2, 0.14, s.length);
    dummy.updateMatrix();
    rail.setMatrixAt(i, dummy.matrix);
    for (let k = 0; k < 5; k++) {
      const a = ((k - 2) * s.length) / 5;
      dummy.position.set(s.x + Math.sin(s.angle) * a, s.y + 0.42, s.z + Math.cos(s.angle) * a);
      dummy.scale.set(1, 0.82, 1);
      dummy.updateMatrix();
      bar.setMatrixAt(i * 5 + k, dummy.matrix);
    }
  });
  group.add(post, rail, bar);
  return group;
}
