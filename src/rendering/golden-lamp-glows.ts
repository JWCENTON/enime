import * as THREE from 'three';
import haloUrl from '../../assets/environment/golden-hour/halo.png?url';
import poolUrl from '../../assets/environment/golden-hour/pool.png?url';
import { wawelProps } from '../world/wawel-props';
import type { WorldSpace } from '../world/world-space';
/** Static instanced lamp glow and ground pools; no per-lamp lights. */
export function goldenLampGlows(world: WorldSpace) {
  const group = new THREE.Group(),
    lamps = wawelProps.filter((p) => p.kind === 'lamp');
  const create = (url: string, opacity: number) => {
    const map = new THREE.TextureLoader().load(url);
    map.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    return new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), material, lamps.length);
  };
  const halos = create(haloUrl, 0.42),
    pools = create(poolUrl, 0.32),
    dummy = new THREE.Object3D();
  lamps.forEach((p, i) => {
    dummy.position.set(p.x, p.y + 3.02, p.z);
    dummy.rotation.set(0, -world.route.frame(p.distance).angle, 0);
    dummy.scale.set(1.3, 1.3, 1);
    dummy.updateMatrix();
    halos.setMatrixAt(i, dummy.matrix);
    const center = world.at(p.distance),
      direction = world.forward(p.distance);
    const side = Math.sign((p.x - center.x) * -direction.z + (p.z - center.z) * direction.x);
    const ground = world.at(p.distance, 3.8 * side);
    dummy.position.set(ground.x, ground.y + 0.065, ground.z);
    dummy.rotation.set(-Math.PI / 2, 0, world.route.frame(p.distance).angle);
    dummy.scale.set(1.6, 2.6, 1);
    dummy.updateMatrix();
    pools.setMatrixAt(i, dummy.matrix);
  });
  halos.computeBoundingSphere();
  pools.computeBoundingSphere();
  group.add(halos, pools);
  return group;
}
