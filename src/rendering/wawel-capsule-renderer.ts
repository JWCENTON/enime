import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { GameplayView } from './gameplay-view';
import { usesWalkingPilot } from '../config/pilot-presentation.ts';
import type { Reward } from '../progression';
import type { Barrier } from '../ascension-types';
import glowAtlas from '../../assets/textures/capsule-glow-v0983.json' with { type: 'json' };
import { CapsuleFractures } from './capsule-fractures.ts';

const icons: Partial<Record<Reward, string>> = {
  double: 'aleja-twin',
  rate: 'aleja-rate',
  armor: 'aleja-armor',
  shield: 'aleja-shield',
  damage: 'aleja-power',
  repair: 'aleja-repair',
  health: 'aleja-repair',
  pierce: 'aleja-power',
  explosive: 'aleja-power',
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
  barrier: Readonly<Barrier>;
  opened: boolean;
  retiredAt?: number;
}
/** Modules share the authored origin and borrowed GLB resources. */
export class WawelCapsuleRenderer {
  private readonly bubbleGeometry = new THREE.SphereGeometry(0.92, 24, 16).translate(0, 1.08, 0);
  private readonly bubbleMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x9beaff,
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
    roughness: 0.18,
    metalness: 0.1,
  });
  private readonly glow = new THREE.DataTexture(
    Uint8Array.from(glowAtlas.rgba),
    glowAtlas.size,
    glowAtlas.size,
  );
  private readonly rewardMaterials = new Map<Reward, THREE.MeshStandardMaterial>();
  private readonly glowMaterials = new Map<Reward, THREE.SpriteMaterial>();
  private readonly models = new Map<number, Capsule>();
  private readonly glassMaterials = new Map<THREE.Material, THREE.Material>();
  private readonly fractures: CapsuleFractures;
  private readonly inactiveMaterial = new THREE.MeshBasicMaterial({ color: 0x263542 });
  private lastTime = 0;
  private readonly scene: THREE.Scene;
  private readonly assets: ReadonlyMap<string, GLTF>;
  constructor(scene: THREE.Scene, assets: ReadonlyMap<string, GLTF>) {
    this.scene = scene;
    this.assets = assets;
    this.fractures = new CapsuleFractures(scene);
    this.glow.needsUpdate = true;
    this.glow.magFilter = THREE.LinearFilter;
  }
  private part(name: string) {
    const asset = this.assets.get(name);
    if (!asset) throw Error('Missing capsule part: ' + name);
    return asset.scene.clone(true);
  }
  private illuminate(icon: THREE.Object3D, reward: Reward) {
    const colors: Partial<Record<Reward, number>> = {
      repair: 0x42ff9c,
      health: 0x42ff9c,
      shield: 0x38afff,
      armor: 0x5cf6ef,
      rate: 0xb088ff,
      damage: 0xff7848,
      double: 0xffd564,
      'boost-shield': 0x54f1ed,
      'boost-rate': 0xbe86ff,
    };
    const color = colors[reward] ?? 0xffb84f;
    let material = this.rewardMaterials.get(reward);
    let glow = this.glowMaterials.get(reward);
    if (!material) {
      material = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.65,
        roughness: 0.36,
        metalness: 0.2,
      });
      this.rewardMaterials.set(reward, material);
    }
    if (!glow) {
      glow = new THREE.SpriteMaterial({
        map: this.glow,
        color,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      this.glowMaterials.set(reward, glow);
    }
    const shared = material;
    icon.traverse((node) => {
      if (node instanceof THREE.Mesh) node.material = shared;
    });
    const sprite = new THREE.Sprite(glow);
    sprite.position.y = 1.08;
    sprite.scale.set(1.2, 1.2, 1);
    icon.add(sprite);
  }
  private create(barrier: Readonly<Barrier>, level: number) {
    const group = new THREE.Group(),
      glass = new THREE.Mesh(this.bubbleGeometry, this.bubbleMaterial),
      icon = this.part(
        level === 2 && barrier.reward === 'boost-shield'
          ? 'aleja-shield'
          : (icons[barrier.reward] ?? 'shield'),
      );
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
    this.illuminate(icon, barrier.reward);
    const display = new THREE.Group();
    icon.scale.setScalar(1.38);
    icon.position.y = 1.08 * (1 - 1.38);
    display.add(icon);
    group.add(glass, display, ...cracks);
    this.scene.add(group);
    return { group, glass, cracks, icon: display, barrier, opened: barrier.unlocked };
  }
  update(battle: GameplayView, time: number) {
    if (!usesWalkingPilot(battle.sector)) {
      if (this.models.size) this.clear();
      return;
    }
    if (battle.time < this.lastTime) this.clear();
    this.lastTime = battle.time;
    const active = new Set<number>();
    for (const barrier of battle.barriers) {
      if (!icons[barrier.reward]) continue;
      active.add(barrier.id);
      const model = this.modelFor(barrier, battle.level);
      if (barrier.unlocked && !model.opened) {
        this.fractures.breakAt({ x: barrier.x, y: barrier.y, z: barrier.z }, battle.time);
        model.opened = true;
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
      if (!active.has(id) && !this.retire(model, battle)) {
        model.group.removeFromParent();
        this.models.delete(id);
      }
    this.fractures.update(battle);
  }
  private modelFor(barrier: Readonly<Barrier>, level: number) {
    const prior = this.models.get(barrier.id);
    if (prior?.barrier === barrier) return prior;
    prior?.group.removeFromParent();
    const model = this.create(barrier, level);
    this.models.set(barrier.id, model);
    return model;
  }
  private retire(model: Capsule, battle: GameplayView) {
    const b = model.barrier;
    if (!battle.claimedPairs.has(b.pair) || (model.opened && b.reward === battle.rewardNotice))
      return false;
    if (model.retiredAt === undefined) {
      model.retiredAt = battle.time;
      model.group.traverse((node) => {
        if (node instanceof THREE.Mesh) node.material = this.inactiveMaterial;
        if (node instanceof THREE.Sprite) node.visible = false;
      });
      model.glass.visible = false;
      for (const crack of model.cracks) crack.visible = false;
    }
    const progress = (battle.time - model.retiredAt) / 0.6;
    if (progress >= 1) return false;
    const p = battle.world.toView(battle.routeDistanceMeters, b);
    model.group.position.set(p.x, p.y - 1.08, p.z);
    model.group.rotation.y =
      battle.world.route.viewAngle(battle.routeDistanceMeters) -
      battle.world.route.frame(b.distanceMeters).angle;
    model.group.scale.setScalar(1 - progress);
    return true;
  }
  private clear() {
    for (const model of this.models.values()) model.group.removeFromParent();
    this.models.clear();
    this.fractures.reset();
  }
  dispose() {
    this.fractures.dispose();
    this.bubbleGeometry.dispose();
    this.glow.dispose();
    for (const material of this.rewardMaterials.values()) material.dispose();
    for (const material of this.glowMaterials.values()) material.dispose();
    this.bubbleMaterial.dispose();
    this.inactiveMaterial.dispose();
    for (const model of this.models.values()) model.group.removeFromParent();
    this.models.clear();
    for (const material of this.glassMaterials.values()) material.dispose();
    this.glassMaterials.clear();
  }
}
