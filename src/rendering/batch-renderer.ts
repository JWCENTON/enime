import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { WorldSpace } from '../world/world-space.ts';
import type { Vec } from '../steering.ts';

export interface RenderInstance extends Vec {
  scale: number;
  angle?: number;
  bank?: number;
}

/** Owns merged GPU geometry; asset materials are borrowed from the asset repository. */
export class BatchRenderer {
  private readonly meshes = new Map<string, THREE.InstancedMesh[]>();
  private readonly dummy = new THREE.Object3D();
  private readonly scene: THREE.Scene;
  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }
  add(name: string, asset: GLTF, capacity: number) {
    asset.scene.updateMatrixWorld(true);
    const groups = new Map<THREE.Material, THREE.BufferGeometry[]>();
    asset.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || Array.isArray(o.material)) return;
      const geometry = o.geometry.clone();
      geometry.applyMatrix4(o.matrixWorld);
      const normalized = geometry.index ? geometry.toNonIndexed() : geometry;
      if (normalized !== geometry) geometry.dispose();
      const group = groups.get(o.material) ?? [];
      group.push(normalized);
      groups.set(o.material, group);
    });
    const meshes: THREE.InstancedMesh[] = [];
    for (const [material, geometries] of groups) {
      const geometry = mergeGeometries(geometries, false);
      geometries.forEach((g) => g.dispose());
      if (!geometry) continue;
      const mesh = new THREE.InstancedMesh(geometry, material, capacity);
      mesh.count = 0;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      meshes.push(mesh);
    }
    this.meshes.set(name, meshes);
  }
  draw(name: string, items: readonly RenderInstance[], world: WorldSpace, distance: number) {
    const angle = world.route.frame(distance).angle;
    for (const mesh of this.meshes.get(name) ?? []) {
      mesh.count = Math.min(items.length, mesh.instanceMatrix.count);
      for (let i = 0; i < mesh.count; i++) {
        const item = items[i],
          point = world.toView(distance, item);
        this.dummy.position.set(point.x, point.y, point.z);
        this.dummy.scale.setScalar(item.scale);
        this.dummy.rotation.set(0, (item.angle ?? 0) + angle, item.bank ?? 0);
        this.dummy.updateMatrix();
        mesh.setMatrixAt(i, this.dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  dispose() {
    for (const meshes of this.meshes.values())
      for (const mesh of meshes) {
        this.scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.dispose();
      }
    this.meshes.clear();
  }
}
