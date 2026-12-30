import * as THREE from 'three';
import type { Vec } from '../steering';
import type { GameplayView } from './gameplay-view';

const duration = 0.42;
const fragmentsPerBreak = 8;
interface Fracture {
  position: Vec;
  started: number;
}

/** An owned instanced debris pool. Lifetime follows simulation time, including pause. */
export class CapsuleFractures {
  private readonly mesh = new THREE.InstancedMesh(
    new THREE.TetrahedronGeometry(1),
    new THREE.MeshBasicMaterial({
      color: 0xc3f7ff,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
    32,
  );
  private readonly transform = new THREE.Object3D();
  private fractures: Fracture[] = [];
  constructor(scene: THREE.Scene) {
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }
  breakAt(position: Vec, time: number) {
    if (this.fractures.length < 4) this.fractures.push({ position, started: time });
  }
  update(battle: GameplayView) {
    this.mesh.count = 0;
    if (!this.fractures.length) return;
    this.fractures = this.fractures.filter(
      (f) => battle.time >= f.started && battle.time - f.started < duration,
    );
    for (const fracture of this.fractures) {
      const age = battle.time - fracture.started;
      const point = battle.world.toView(battle.routeDistanceMeters, fracture.position);
      for (let i = 0; i < fragmentsPerBreak; i++) {
        const angle = (i * Math.PI * 2) / fragmentsPerBreak;
        this.transform.position.set(
          point.x + Math.cos(angle) * (0.4 + age * 1.6),
          point.y + age * 0.9 - age * age * 4,
          point.z + Math.sin(angle) * (0.4 + age * 1.6),
        );
        this.transform.rotation.set(age * 9 + i, angle, age * 5);
        this.transform.scale.setScalar(0.13 * (1 - age / duration));
        this.transform.updateMatrix();
        this.mesh.setMatrixAt(this.mesh.count++, this.transform.matrix);
      }
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  reset() {
    this.fractures.length = 0;
    this.mesh.count = 0;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}
