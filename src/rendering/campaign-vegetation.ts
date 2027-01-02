import * as THREE from 'three';
import catalog from '../../assets/environment/aleja-05/plants.json' with { type: 'json' };
import { Vegetation05, type Plant05 } from './vegetation-05.ts';

type Maps = readonly [THREE.Texture, THREE.Texture];
type TrunkResource = {
  geometry: THREE.CylinderGeometry;
  material: THREE.MeshStandardMaterial;
  users: number;
};
const trunks = new WeakMap<THREE.Texture, TrunkResource>();
function acquire(map: THREE.Texture) {
  let resource = trunks.get(map);
  if (!resource) {
    resource = {
      geometry: new THREE.CylinderGeometry(0.42, 0.65, 1, 8),
      material: new THREE.MeshStandardMaterial({ color: 0x78604a, roughness: 0.92 }),
      users: 0,
    };
    trunks.set(map, resource);
  }
  resource.users++;
  return resource;
}
const trunkFractions: Readonly<Record<string, number>> = {
  lipa: 0.27,
  brzoza: 0.21,
  topola: 0.16,
  kasztanowiec: 0.24,
  klon: 0.36,
  dab: 0.23,
  wierzba: 0.22,
  grab: 0.27,
};

/** A single campaign vegetation renderer. Near crowns are crossed, with individual distance fade of the second layer. */
export class CampaignVegetation {
  readonly group = new THREE.Group();
  readonly shadows: { x: number; z: number; height: number }[] = [];
  private readonly batches: Vegetation05[] = [];
  private readonly instances: THREE.InstancedMesh[] = [];
  private readonly resource: TrunkResource;
  private readonly map: THREE.Texture;
  private disposed = false;
  constructor(maps: Maps, plants: readonly Plant05[]) {
    this.map = maps[0];
    this.resource = acquire(this.map);
    const chunks = new Map<string, Plant05[]>();
    for (const p of plants) {
      const key = `${Math.floor(p.x / 36)}:${Math.floor(p.z / 36)}`;
      const entries = chunks.get(key) ?? [];
      entries.push(p);
      chunks.set(key, entries);
    }
    for (const entries of chunks.values()) this.addChunk(maps, entries);
  }
  private addChunk(maps: Maps, plants: Plant05[]) {
    const layers: Plant05[] = [],
      treePlants: Plant05[] = [];
    for (const p of plants) {
      const entry = catalog[p.id as keyof typeof catalog];
      if (entry.mode !== 'tree') {
        layers.push(p);
        continue;
      }
      const height = p.height ?? entry.meters;
      const cropBottom = trunkFractions[p.id] ?? 0.25;
      layers.push(
        { ...p, height, cropBottom },
        { ...p, height, cropBottom, yaw: p.yaw + Math.PI / 2, secondary: true },
      );
      treePlants.push({ ...p, height, cropBottom });
      this.shadows.push({ x: p.x, z: p.z, height });
    }
    const batch = new Vegetation05(catalog, maps, layers);
    this.batches.push(batch);
    this.group.add(batch);
    if (!treePlants.length) return;
    const mesh = new THREE.InstancedMesh(
      this.resource.geometry,
      this.resource.material,
      treePlants.length,
    );
    const dummy = new THREE.Object3D();
    treePlants.forEach((p, i) => {
      const height = (p.height ?? 5) * (p.cropBottom ?? 0.25) + 0.12;
      const width = Math.max(0.17, (p.height ?? 5) * 0.045);
      dummy.position.set(p.x, p.y + height / 2 - 0.04, p.z);
      dummy.scale.set(width, height, width);
      dummy.rotation.y = p.yaw;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.computeBoundingSphere();
    mesh.name = 'Campaign.TreeTrunks';
    mesh.userData.sharedAsset = true;
    this.instances.push(mesh);
    this.group.add(mesh);
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const batch of this.batches) batch.dispose();
    for (const mesh of this.instances) {
      mesh.removeFromParent();
      mesh.dispose();
    }
    this.batches.length = this.instances.length = 0;
    if (--this.resource.users === 0) {
      this.resource.geometry.dispose();
      this.resource.material.dispose();
      trunks.delete(this.map);
    }
    this.group.removeFromParent();
  }
}
