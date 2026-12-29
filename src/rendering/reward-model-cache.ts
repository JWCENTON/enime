import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { type Reward } from '../progression';
import { rewardModel } from '../reward-display';

const weaponRewards: Partial<Record<Reward, string>> = {
  'boost-shield': 'wawel-icon-shield',
  'boost-rate': 'wawel-icon-rate',
  'boost-double': 'wawel-icon-double',
  rate: 'weapon-reinforced-pistol',
  damage: 'weapon-pistol',
  double: 'weapon-dual-pistol',
  triple: 'weapon-triple-pistol',
};

/** A bounded cache of original reward display geometry shared by all sector instances. */
export class RewardModelCache {
  private readonly models = new Map<Reward, THREE.Group>();
  constructor(private readonly assets: ReadonlyMap<string, GLTF>) {}

  acquire(reward: Reward) {
    const key = reward === 'health' ? 'repair' : reward;
    let model = this.models.get(key);
    if (!model) {
      model = this.create(key);
      this.models.set(key, model);
    }
    return model.clone(true);
  }
  private create(reward: Reward) {
    const name = weaponRewards[reward];
    const asset = name ? this.assets.get(name) : undefined;
    if (!asset) return rewardModel(reward);
    const model = asset.scene.clone(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = 0.72 / Math.max(size.x, size.y, size.z, 0.01);
    model.scale.multiplyScalar(scale);
    model.position.sub(center.multiplyScalar(scale));
    model.traverse((object) => {
      object.userData.sharedAsset = true;
    });
    const group = new THREE.Group();
    group.add(model);
    return group;
  }
  dispose() {
    const geometries = new Set<THREE.BufferGeometry>(),
      materials = new Set<THREE.Material>();
    for (const model of this.models.values())
      model.traverse((object) => {
        if (object instanceof THREE.Mesh && !object.userData.sharedAsset) {
          geometries.add(object.geometry);
          for (const mat of Array.isArray(object.material) ? object.material : [object.material])
            materials.add(mat);
        }
      });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    this.models.clear();
  }
}
