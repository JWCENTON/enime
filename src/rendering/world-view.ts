import * as THREE from 'three';
import type { WorldSpace } from '../world/world-space.ts';

export function applyWorldView(group: THREE.Group, world: WorldSpace, distance: number) {
  const translation = world.toView(distance, { x: 0, y: 0, z: 0 });
  group.rotation.set(0, world.route.frame(distance).angle, 0);
  group.position.set(translation.x, translation.y, translation.z);
  group.updateWorldMatrix(true, false);
}

/** Dispose only sector-owned resources; shared imported assets remain in the asset repository. */
export function disposeOwnedWorld(_scene: THREE.Scene, group: THREE.Group, deferred = false) {
  const geometries = new Set<THREE.BufferGeometry>(),
    materials = new Set<THREE.Material>(),
    textures = new Set<THREE.Texture>(),
    instances = new Set<THREE.InstancedMesh>();
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || object.userData.sharedAsset) return;
    geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(material);
      for (const value of Object.values(material))
        if (value instanceof THREE.Texture) textures.add(value);
      const owned = material.userData.ownedTextures as THREE.Texture[] | undefined;
      owned?.forEach((texture) => textures.add(texture));
    }
    if (object instanceof THREE.InstancedMesh) instances.add(object);
  });
  group.removeFromParent();
  const resources = [...instances, ...geometries, ...textures, ...materials];
  if (!deferred) {
    resources.forEach((resource) => resource.dispose());
    return;
  }
  let cursor = 0;
  const disposeBatch = () => {
    const stop = Math.min(cursor + 4, resources.length);
    const started = performance.now();
    do {
      resources[cursor++].dispose();
    } while (cursor < stop && performance.now() - started < 1.5);
    if (cursor < resources.length) setTimeout(disposeBatch, 16);
  };
  if (resources.length) setTimeout(disposeBatch, 16);
}
