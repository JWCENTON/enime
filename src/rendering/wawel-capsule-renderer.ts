import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { GameplayView } from './gameplay-view';
import { isWawelSlice } from '../config/stage-one';
import type { Reward } from '../progression';

const icons: Partial<Record<Reward, string>> = {
  'boost-shield': 'shield',
  'boost-rate': 'burst',
  'boost-double': 'double',
};
export const crackStage = (hp: number, max: number) =>
  hp <= 0 || hp >= max ? 0 : Math.min(3, Math.ceil(4 * (1 - hp / max)));
interface Capsule {
  group: THREE.Group;
  glass: THREE.Object3D;
  cracks: THREE.Object3D[];
  icon: THREE.Object3D;
}
/** Modules share the authored origin and borrowed GLB resources. */
export class WawelCapsuleRenderer {
  private readonly models = new Map<number, Capsule>();
  private readonly glassMaterials = new Map<THREE.Material, THREE.Material>();
  constructor(
    private readonly scene: THREE.Scene,
    private readonly assets: ReadonlyMap<string, GLTF>,
  ) {}
  private part(name: string) {
    const asset = this.assets.get(name);
    if (!asset) throw Error('Missing capsule part: ' + name);
    return asset.scene.clone(true);
  }
  private create(reward: Reward) {
    const group = new THREE.Group(),
      shell = this.part('shell'),
      glass = this.part('glass'),
      icon = this.part(icons[reward] ?? 'shield');
    const cracks = [1, 2, 3].map((n) => this.part('crack-' + n));
    glass.traverse((node) => {
      if (node instanceof THREE.Mesh && !Array.isArray(node.material)) {
        const source = node.material as THREE.Material;
        let material = this.glassMaterials.get(source);
        if (!material) {
          material = source.clone();
          material.transparent = true;
          material.depthWrite = false;
          material.depthTest = true;
          material.side = THREE.FrontSide;
          this.glassMaterials.set(source, material);
        }
        node.material = material;
      }
    });
    group.add(shell, glass, icon, ...cracks);
    this.scene.add(group);
    return { group, glass, cracks, icon };
  }
  update(battle: GameplayView, time: number) {
    const active = new Set<number>();
    if (isWawelSlice(battle.sector))
      for (const barrier of battle.barriers) {
        if (!icons[barrier.reward]) continue;
        active.add(barrier.id);
        let model = this.models.get(barrier.id);
        if (!model) {
          model = this.create(barrier.reward);
          this.models.set(barrier.id, model);
        }
        const p = battle.world.toView(battle.routeDistanceMeters, barrier);
        model.group.position.set(p.x, p.y - 1.08, p.z);
        model.group.rotation.y =
          battle.world.route.viewAngle(battle.routeDistanceMeters) -
          battle.world.route.frame(barrier.distanceMeters).angle;
        const stage = crackStage(barrier.hp, barrier.max);
        model.glass.visible = !barrier.unlocked && barrier.hp > 0;
        model.cracks.forEach(
          (crack, index) => (crack.visible = model.glass.visible && stage === index + 1),
        );
        model.icon.position.y = barrier.unlocked ? 0.12 + Math.sin(time * 0.003) * 0.07 : 0;
        model.icon.rotation.y = barrier.unlocked ? time * 0.0015 : 0;
      }
    for (const [id, model] of this.models)
      if (!active.has(id)) {
        model.group.removeFromParent();
        this.models.delete(id);
      }
  }
  dispose() {
    for (const model of this.models.values()) model.group.removeFromParent();
    this.models.clear();
    for (const material of this.glassMaterials.values()) material.dispose();
    this.glassMaterials.clear();
  }
}
