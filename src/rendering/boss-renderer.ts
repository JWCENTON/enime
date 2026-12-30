import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { GameplayView } from './gameplay-view.ts';
import type { Vec } from '../steering.ts';

const weakPoints: Record<string, string> = {
  watcher: 'Sensor',
  relay: 'Antenna',
  gatekeeper: 'Engine',
};
/** Own independent boss model visibility. Physical weak points determine their render positions. */
export class BossRenderer {
  private model?: THREE.Object3D;
  private name = '';
  private center?: Vec;
  private readonly point = new THREE.Vector3();
  constructor(
    private readonly scene: THREE.Scene,
    private readonly assets: Map<string, GLTF>,
  ) {}
  update(battle: GameplayView, time: number) {
    const parts = battle.threats.filter((t) => t.bossPart && t.bossPart !== 'guardian');
    if (!parts.length) {
      this.model?.removeFromParent();
      this.model = undefined;
      this.center = undefined;
      this.name = '';
      return;
    }
    if (this.name !== battle.bossName || !this.model) {
      this.model?.removeFromParent();
      this.model = this.assets.get(battle.bossName)?.scene.clone(true);
      if (!this.model) return;
      this.name = battle.bossName;
      this.center = undefined;
      this.scene.add(this.model);
    }
    const core = parts.find((t) => t.bossPart === 'core');
    if (!this.center || core || parts.length > 1)
      this.center = {
        x: parts.reduce((s, t) => s + t.x, 0) / parts.length,
        y: parts.reduce((s, t) => s + t.y, 0) / parts.length,
        z: parts.reduce((s, t) => s + t.z, 0) / parts.length,
      };
    const p = battle.world.toView(battle.routeDistanceMeters, this.center);
    this.model.position.set(p.x, p.y, p.z);
    this.model.scale.setScalar(1.55);
    this.model.rotation.z = Math.sin(time * 0.002) * 0.07;
    this.model.updateMatrixWorld(true);
    this.updateComponents(this.model, battle, parts, time, !!core);
  }
  private updateComponents(
    model: THREE.Object3D,
    battle: GameplayView,
    parts: GameplayView['threats'],
    time: number,
    core: boolean,
  ) {
    const coreMesh = model.getObjectByName('Core');
    if (coreMesh) {
      coreMesh.visible = !!core;
      if (core) coreMesh.scale.setScalar(1 + 0.1 * Math.sin(time * 0.008));
    }
    const prefix = weakPoints[this.name];
    for (const [suffix, meshName] of [
      ['L', prefix],
      ['R', prefix + '.001'],
    ]) {
      const mesh =
        model.getObjectByName(meshName) ?? model.getObjectByName(meshName.replace('.', '_'));
      const part = parts.find((t) => t.bossPart?.endsWith(suffix));
      if (!mesh) continue;
      mesh.visible = !!part;
      if (part) {
        const v = battle.world.toView(battle.routeDistanceMeters, part);
        this.point.set(v.x, v.y, v.z);
        mesh.position.copy(model.worldToLocal(this.point));
        mesh.scale.setScalar(1 + 0.06 * Math.sin(time * 0.01));
      }
    }
  }
}
