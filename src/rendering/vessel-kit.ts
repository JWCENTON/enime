import * as THREE from 'three';
import { StaticModuleBatches, type ModulePlacement } from './static-module-batches';

/** Shared watercraft variants and inexpensive water-contact silhouette. */
export class VesselKit {
  private readonly foam: THREE.InstancedMesh;
  constructor(modules: StaticModuleBatches, placements: ModulePlacement[]) {
    modules.batch(
      'campaign-vessels',
      'WaterTram',
      placements.filter((_, i) => i % 2 === 0),
    );
    modules.batch(
      'campaign-vessels',
      'MooredBarge',
      placements.filter((_, i) => i % 2 !== 0),
    );
    this.foam = new THREE.InstancedMesh(
      new THREE.RingGeometry(0.88, 1, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0xb8d6db,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      placements.length,
    );
    const dummy = new THREE.Object3D();
    placements.forEach((p, i) => {
      dummy.position.set(p.x, 0.283, p.z);
      dummy.rotation.y = p.yaw;
      dummy.scale.set(3.42 * p.scale.x, 1, 1.1 * p.scale.z);
      dummy.updateMatrix();
      this.foam.setMatrixAt(i, dummy.matrix);
    });
    this.foam.computeBoundingSphere();
    modules.group.add(this.foam);
  }
  dispose() {
    this.foam.removeFromParent();
    this.foam.dispose();
    this.foam.geometry.dispose();
    (this.foam.material as THREE.Material).dispose();
  }
}
