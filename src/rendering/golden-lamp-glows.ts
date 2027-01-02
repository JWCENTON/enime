import * as THREE from 'three';
import haloUrl from '../../assets/environment/golden-hour/halo.png?url';
import poolUrl from '../../assets/environment/golden-hour/pool.png?url';
import { wawelProps } from '../world/wawel-props';
import type { WorldSpace } from '../world/world-space';
/** Static instanced lamp glow and ground pools; no per-lamp lights. */
export function goldenLampGlows(world: WorldSpace, placements = wawelProps, bakedPools = false) {
  const group = new THREE.Group(),
    lamps = placements.filter((p) => p.kind === 'lamp');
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
    material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float glowDistance;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nglowDistance=length(mvPosition.xyz);',
        );
      shader.fragmentShader =
        'varying float glowDistance;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          '#include <map_fragment>\ndiffuseColor.a*=1.-smoothstep(40.,92.,glowDistance);',
        );
    };
    return new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), material, lamps.length);
  };
  const halos = create(haloUrl, 0.72),
    pools = bakedPools ? undefined : create(poolUrl, 0.68),
    dummy = new THREE.Object3D();
  lamps.forEach((p, i) => {
    dummy.position.set(p.x, p.y + 3.02, p.z);
    dummy.rotation.set(0, -world.route.frame(p.distance).angle, 0);
    dummy.scale.set(1.65, 1.65, 1);
    dummy.updateMatrix();
    halos.setMatrixAt(i, dummy.matrix);
    if (!pools) return;
    const center = world.at(p.distance),
      direction = world.forward(p.distance);
    const side = Math.sign((p.x - center.x) * -direction.z + (p.z - center.z) * direction.x);
    const ground = world.at(p.distance, 3.8 * side);
    dummy.position.set(ground.x, ground.y + 0.065, ground.z);
    dummy.rotation.set(-Math.PI / 2, 0, world.route.frame(p.distance).angle);
    dummy.scale.set(2.6, 3.8, 1);
    dummy.updateMatrix();
    pools.setMatrixAt(i, dummy.matrix);
  });
  halos.computeBoundingSphere();
  group.add(halos);
  if (pools) {
    pools.computeBoundingSphere();
    group.add(pools);
  }
  return group;
}
