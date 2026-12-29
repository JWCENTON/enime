import { isWawelSlice } from '../config/stage-one';
import { RouteOrientationController } from './route-orientation-controller';
import type { GameplayView } from './gameplay-view.ts';
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

import { ArmorAssembly } from '../armor-assembly';
import { WeaponAssemblySystem } from '../weapon-assembly';
import { pilotModel } from '../pilot-model';
import { CharacterLocomotionController } from './character-locomotion-controller';

export class CharacterRenderer {
  private readonly scene: THREE.Scene;
  private readonly assets: Map<string, GLTF>;
  private readonly armor = new ArmorAssembly();
  private readonly weapon = new WeaponAssemblySystem();
  private mixer?: THREE.AnimationMixer;
  private modelName = '';
  private priorShots = 0;
  private readonly locomotion = new CharacterLocomotionController();
  private readonly orientation = new RouteOrientationController();
  private activeClip = '';
  player?: THREE.Object3D;
  constructor(scene: THREE.Scene, assets: Map<string, GLTF>) {
    this.scene = scene;
    this.assets = assets;
  }
  private select(name: string, clip: string) {
    if (this.modelName === name && this.player) return;
    const asset = this.assets.get(name);
    if (!asset) return;
    if (this.player) {
      this.scene.remove(this.player);
      this.mixer?.stopAllAction();
      this.mixer?.uncacheRoot(this.player);
    }
    this.orientation.reset();
    this.player = clone(asset.scene);
    this.scene.add(this.player);
    this.mixer = new THREE.AnimationMixer(this.player);
    this.activeClip = clip;
    if (clip === 'RunningFire') this.locomotion.attach(this.mixer, asset.animations);
    else {
      const animation = asset.animations.find((a) => a.name === clip) ?? asset.animations[0];
      if (animation) this.mixer.clipAction(animation).play();
    }
    this.modelName = name;
    this.weapon.attach(this.player);
    this.armor.attach(
      this.player,
      this.assets.get(name.startsWith('nova') ? 'nova-armor-kit' : 'kai-armor-kit'),
    );
  }
  preview(pilot: string, angle: number, dt: number) {
    this.select(pilot + '-v097-preview', 'Idle');
    if (!this.player) return;
    this.player.position.set(0, 0, 1.3);
    this.player.scale.setScalar(1.95);
    this.player.rotation.y = angle;
    this.mixer?.update(dt);
  }
  update(battle: GameplayView, previewArmor: number, dt: number, paused: boolean) {
    this.select(
      isWawelSlice(battle.sector)
        ? battle.pilot + '-v097'
        : battle.sector
          ? battle.pilot
          : pilotModel(battle.pilot, battle.stage),
      'RunningFire',
    );
    if (!this.player) return;
    const foot = battle.world.toView(battle.routeDistanceMeters, battle.playerFoot);
    this.player.position.set(foot.x, foot.y, foot.z);
    this.player.rotation.y = this.orientation.update(battle, paused ? 0 : dt);
    this.player.scale.setScalar(battle.physicalHeight / 1.7);
    this.locomotion.prepare(battle, paused ? 0 : dt);
    this.mixer?.update(paused ? 0 : dt);
    this.locomotion.apply(this.player);
    this.armor.update(
      Math.max(previewArmor, battle.progression.armorLevel, battle.stage === 2 ? 2 : 0),
      1,
      dt,
    );
    this.weapon.update(
      battle.progression,
      battle.level,
      this.assets,
      dt,
      battle.shotsFired > this.priorShots,
    );
    const direction = battle.world.vectorToView(battle.routeDistanceMeters, battle.aim.direction);
    this.weapon.aim(direction, this.player.rotation.y);
    this.priorShots = battle.shotsFired;
    this.player.updateMatrixWorld(true);
  }
  get gait() {
    return this.locomotion.weights;
  }
  get model() {
    return this.modelName;
  }
  get weaponName() {
    return this.weapon.current;
  }
  get armorParts() {
    return this.armor.visibleCount;
  }
  get ready() {
    return this.armor.ready;
  }
  get clip() {
    return this.activeClip;
  }
}
