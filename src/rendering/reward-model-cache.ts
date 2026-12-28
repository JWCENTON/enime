import * as THREE from 'three';
import { type Reward } from '../progression';
import { rewardModel } from '../reward-display';

/** A bounded cache of original reward display geometry shared by all sector instances. */
export class RewardModelCache {
  private readonly models = new Map<Reward, THREE.Group>();
  acquire(reward: Reward) {
    const key = reward === 'health' ? 'repair' : reward;
    let model = this.models.get(key);
    if (!model) {
      model = rewardModel(key);
      this.models.set(key, model);
    }
    return model.clone(true);
  }
  dispose() {
    const geometries = new Set<THREE.BufferGeometry>(),
      materials = new Set<THREE.Material>();
    for (const model of this.models.values())
      model.traverse((object) => {
        if (object instanceof THREE.Mesh) {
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
