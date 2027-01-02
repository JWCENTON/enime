import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';

/** Plates use the local coordinates of the WalkFire joints. Resources belong to AssetManager. */
export class AvenuePlates {
  private owner?: THREE.Object3D;
  private readonly pieces: THREE.Object3D[] = [];
  private fraction = 0;
  get visibleCount() {
    return this.pieces[0]?.visible ? this.pieces.length : 0;
  }
  get ready() {
    return this.visibleCount === 0 || this.fraction >= 1;
  }
  update(player: THREE.Object3D, kit: GLTF | undefined, active: boolean, dt: number) {
    if (this.owner !== player) {
      this.pieces.forEach((p) => p.removeFromParent());
      this.pieces.length = 0;
      this.owner = player;
      this.fraction = 0;
    }
    if (active && kit && this.pieces.length === 0) {
      for (const node of kit.scene.children) {
        const bone = player.getObjectByName(node.name.split('_')[0]);
        if (!bone) continue;
        const part = node.clone();
        bone.add(part);
        this.pieces.push(part);
      }
    }
    const visible = active && this.pieces.length > 0;
    this.fraction = visible ? Math.min(1, this.fraction + dt / 0.32) : 0;
    for (const part of this.pieces) {
      part.visible = visible;
      part.scale.setScalar(0.78 + 0.22 * this.fraction);
      part.position.z = -(1 - this.fraction) * 0.085;
    }
    return visible;
  }
}
