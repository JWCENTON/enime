import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';

export type ModulePlacement = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch?: number;
  scale: THREE.Vector3;
};
/** Named modules share asset geometry/materials and own only instance buffers. */
export class StaticModuleBatches {
  private readonly batches: THREE.InstancedMesh[] = [];
  constructor(
    private readonly assets: ReadonlyMap<string, GLTF>,
    readonly group: THREE.Group,
  ) {}
  batch(
    library: string,
    name: string,
    placements: ModulePlacement[],
    host: THREE.Group = this.group,
  ) {
    const source = this.assets.get(library)?.scene.getObjectByName(name);
    if (!source || !placements.length) return;
    source.updateWorldMatrix(true, true);
    source.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const mesh = new THREE.InstancedMesh(node.geometry, node.material, placements.length);
      const dummy = new THREE.Object3D();
      placements.forEach((p, i) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.yaw, p.pitch ?? 0, 'YXZ');
        dummy.scale.copy(p.scale);
        dummy.updateMatrix();
        dummy.matrix.multiply(node.matrixWorld);
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.computeBoundingSphere();
      mesh.userData.sharedAsset = true;
      this.batches.push(mesh);
      host.add(mesh);
    });
  }
  detailBatches(library: string, name: string, placements: ModulePlacement[]) {
    const chunks = new Map<string, ModulePlacement[]>();
    for (const p of placements) {
      const key = Math.floor(p.x / 24) + ':' + Math.floor(p.z / 24);
      const list = chunks.get(key) ?? [];
      list.push(p);
      chunks.set(key, list);
    }
    for (const points of chunks.values()) {
      const center = points[0];
      const lod = new THREE.LOD();
      lod.position.set(center.x, center.y, center.z);
      const local = points.map((p) => ({
        ...p,
        x: p.x - center.x,
        y: p.y - center.y,
        z: p.z - center.z,
      }));
      const high = new THREE.Group(),
        low = new THREE.Group();
      this.batch(library, name, local, high);
      this.batch(library, name + 'Low', local, low);
      lod.addLevel(high, 0);
      lod.addLevel(low, 48, 0.15);
      this.group.add(lod);
    }
  }
  dispose() {
    for (const mesh of this.batches) mesh.dispose();
    this.batches.length = 0;
  }
}
