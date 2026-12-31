import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { wawelProps, type WawelProp } from '../world/wawel-props';
type Placement = WawelProp;
const CHUNK_METERS = 24;
const FAR_METERS = 36;
const LAMP_DETAIL_METERS = 84;
/** Static world-space instancing with one LOD decision per kind and route chunk. */
export class BoulevardKit {
  readonly group = new THREE.Group();
  private readonly instances: THREE.InstancedMesh[] = [];
  constructor(assets: ReadonlyMap<string, GLTF>, placements: readonly Placement[] = wawelProps) {
    // The two authored lamp LODs share the same luminous glass response.
    for (const name of ['golden-lamp', 'golden-lamp-low']) {
      assets.get(name)?.scene.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        for (const material of materials) {
          if (material instanceof THREE.MeshStandardMaterial && material.name === 'AmberGlass') {
            material.emissiveIntensity = 1.35;
          }
        }
      });
    }
    const cells = new Map<string, Placement[]>();
    for (const p of placements) {
      if (placements === wawelProps && assets.has('wawel02') && p.kind === 'brick-watchtower')
        continue;
      if (
        placements === wawelProps &&
        assets.has('green04') &&
        ['linden', 'maple', 'poplar'].includes(p.kind)
      )
        continue;
      const key = p.kind + ':' + Math.floor(p.distance / CHUNK_METERS);
      const list = cells.get(key) ?? [];
      list.push(p);
      cells.set(key, list);
    }
    for (const list of cells.values()) this.addChunk(list, assets);
  }
  private addChunk(points: Placement[], assets: ReadonlyMap<string, GLTF>) {
    const kind =
        points[0].kind === 'lamp' && assets.has('golden-lamp') ? 'golden-lamp' : points[0].kind,
      high = assets.get(kind),
      low = assets.get(kind + '-low') ?? high;
    if (!high || !low) return;
    const center = points[0];
    const lod = new THREE.LOD();
    lod.position.set(center.x, center.y, center.z);
    lod.addLevel(this.batch(high, points, center), 0);
    if (low !== high) {
      const limit = center.kind === 'lamp' ? LAMP_DETAIL_METERS : FAR_METERS;
      lod.addLevel(this.batch(low, points, center), limit, 0.12);
    }
    this.group.add(lod);
  }
  private batch(asset: GLTF, points: Placement[], center: Placement) {
    const group = new THREE.Group();
    asset.scene.updateMatrixWorld(true);
    asset.scene.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const mesh = new THREE.InstancedMesh(node.geometry, node.material, points.length);
      const dummy = new THREE.Object3D();
      points.forEach((p, i) => {
        dummy.position.set(p.x - center.x, p.y - center.y, p.z - center.z);
        dummy.rotation.y = p.angle;
        dummy.scale.set(p.scaleX, p.scaleY, p.scaleZ);
        dummy.updateMatrix();
        dummy.matrix.multiply(node.matrixWorld);
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.computeBoundingSphere();
      mesh.userData.sharedAsset = true;
      this.instances.push(mesh);
      group.add(mesh);
    });
    return group;
  }
  dispose() {
    this.group.removeFromParent();
    for (const mesh of this.instances) mesh.dispose();
    this.instances.length = 0;
  }
}
