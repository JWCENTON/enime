import * as THREE from 'three';
import type { GameplayView } from './gameplay-view';

/** Read-only laser presentation, with a single reusable batch per phase. */
export class LaserRenderer {
  private readonly axis = new THREE.Vector3(0, 1, 0);
  private readonly from = new THREE.Vector3();
  private readonly to = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();
  private readonly transform = new THREE.Object3D();
  private readonly geometry = new THREE.CylinderGeometry(1, 1, 1, 6);
  private readonly warning = this.batch(0xff9a32, 0.65);
  private readonly pulse = this.batch(0xff293a, 0.95);
  constructor(scene: THREE.Scene) {
    scene.add(this.warning, this.pulse);
  }
  private batch(color: number, opacity: number) {
    const mesh = new THREE.InstancedMesh(
      this.geometry,
      new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false }),
      420,
    );
    mesh.count = 0;
    mesh.frustumCulled = false;
    return mesh;
  }
  update(battle: GameplayView) {
    this.warning.count = this.pulse.count = 0;
    for (const threat of battle.threats) {
      const laser = threat.laser;
      if (!laser || threat.hp <= 0 || threat.resolution) continue;
      const batch = laser.phase === 'WARNING' ? this.warning : this.pulse;
      const a = battle.world.toView(battle.routeDistanceMeters, laser.origin),
        b = battle.world.toView(battle.routeDistanceMeters, laser.target);
      this.from.set(a.x, a.y, a.z);
      this.to.set(b.x, b.y, b.z);
      this.direction.subVectors(this.to, this.from);
      const length = this.direction.length();
      if (length < 0.01 || batch.count >= batch.instanceMatrix.count) continue;
      this.transform.position.copy(this.from).addScaledVector(this.direction, 0.5);
      this.transform.quaternion.setFromUnitVectors(this.axis, this.direction.normalize());
      const thickness = laser.phase === 'WARNING' ? 0.018 : 0.065;
      this.transform.scale.set(thickness, length, thickness);
      this.transform.updateMatrix();
      batch.setMatrixAt(batch.count++, this.transform.matrix);
    }
    this.warning.instanceMatrix.needsUpdate = this.pulse.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    for (const mesh of [this.warning, this.pulse]) {
      mesh.removeFromParent();
      mesh.material.dispose();
      mesh.dispose();
    }
    this.geometry.dispose();
  }
}
