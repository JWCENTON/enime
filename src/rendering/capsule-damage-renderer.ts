import { isStarAvenue } from '../config/star-avenue.ts';
import { isWawelSlice } from '../config/stage-one';
import * as THREE from 'three';
import type { GameplayView } from './gameplay-view.ts';

/** A bounded reusable mesh budget for visible shield cracks on intact capsules. */
export class CapsuleDamageRenderer {
  private readonly cracks: THREE.InstancedMesh;
  private readonly transform = new THREE.Object3D();
  constructor(scene: THREE.Scene) {
    this.cracks = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.022, 0.48, 0.022),
      new THREE.MeshBasicMaterial({ color: 0xffb875 }),
      360,
    );
    this.cracks.count = 0;
    this.cracks.frustumCulled = false;
    scene.add(this.cracks);
  }
  update(battle: GameplayView) {
    this.cracks.count = 0;
    if (isWawelSlice(battle.sector) || isStarAvenue(battle.sector)) return;
    for (const capsule of battle.barriers) {
      if (capsule.unlocked || capsule.hp >= capsule.max) continue;
      const severity = Math.min(6, Math.ceil(6 * (1 - capsule.hp / capsule.max)));
      const point = battle.world.toView(battle.routeDistanceMeters, capsule);
      for (let i = 0; i < severity && this.cracks.count < this.cracks.instanceMatrix.count; i++) {
        const angle = ((capsule.id * 0.73 + i * 2.39996) % Math.PI) * 2;
        this.transform.position.set(
          point.x + Math.cos(angle) * 0.67,
          point.y + 0.12 + ((i % 3) - 1) * 0.3,
          point.z + Math.sin(angle) * 0.67,
        );
        this.transform.rotation.set(Math.sin(angle) * 0.4, angle, Math.cos(angle) * 0.7);
        this.transform.updateMatrix();
        this.cracks.setMatrixAt(this.cracks.count++, this.transform.matrix);
      }
    }
    this.cracks.instanceMatrix.needsUpdate = true;
  }
}
