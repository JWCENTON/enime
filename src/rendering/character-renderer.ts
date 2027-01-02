import { isStarAvenue } from '../config/star-avenue';
import { usesWalkingPilot } from '../config/pilot-presentation';
import { RouteOrientationController } from './route-orientation-controller';
import type { GameplayView } from './gameplay-view.ts';
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

import { AvenuePlates } from './avenue-plates';
import { ArmorAssembly } from '../armor-assembly';
import { WeaponAssemblySystem } from '../weapon-assembly';
import { pilotModel } from '../pilot-model';
import { CharacterLocomotionController } from './character-locomotion-controller';

export class CharacterRenderer {
  private readonly scene: THREE.Scene;
  private readonly assets: Map<string, GLTF>;
  private readonly plates = new AvenuePlates();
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
  private select(name: string) {
    if (this.modelName === name && this.player) return;
    const asset = this.assets.get(name);
    if (!asset) return;
    if (this.player) {
      this.scene.remove(this.player);
      this.mixer?.stopAllAction();
      this.mixer?.uncacheRoot(this.player);
      // SkeletonUtils creates independent bone textures for each animated clone.
      // Shared asset geometry and materials remain owned by AssetManager.
      const skeletons = new Set<THREE.Skeleton>();
      this.player.traverse((node) => {
        if (node instanceof THREE.SkinnedMesh) skeletons.add(node.skeleton);
      });
      for (const skeleton of skeletons) skeleton.dispose();
    }
    this.orientation.reset();
    this.player = clone(asset.scene);
    this.scene.add(this.player);
    this.mixer = new THREE.AnimationMixer(this.player);
    this.activeClip = asset.animations.some((c) => c.name === 'WalkFire')
      ? 'WalkFire'
      : 'RunningFire';
    this.locomotion.attach(this.mixer, asset.animations);
    this.modelName = name;
    this.weapon.attach(this.player, name.startsWith('nova') ? 'nova' : 'kai');
    this.armor.attach(
      this.player,
      this.assets.get(name.startsWith('nova') ? 'nova-armor-kit' : 'kai-armor-kit'),
    );
  }
  update(battle: GameplayView, previewArmor: number, dt: number, paused: boolean) {
    this.select(
      usesWalkingPilot(battle.sector)
        ? battle.pilot + '-walk'
        : battle.sector
          ? battle.pilot
          : pilotModel(battle.pilot, battle.stage),
    );
    if (!this.player) return;
    const foot = battle.world.toView(battle.routeDistanceMeters, battle.playerFoot);
    this.player.position.set(foot.x, foot.y, foot.z);
    this.player.rotation.y = this.orientation.update(battle, paused ? 0 : dt);
    this.player.scale.setScalar(battle.physicalHeight / 1.7);
    this.locomotion.prepare(battle, paused ? 0 : dt);
    this.mixer?.update(paused ? 0 : dt);
    this.locomotion.apply(this.player);
    const fitted = this.plates.update(
      this.player,
      this.assets.get('aleja-' + battle.pilot + '-plates'),
      isStarAvenue(battle.sector) && battle.progression.armorLevel > 0,
      paused ? 0 : dt,
    );
    this.armor.update(
      fitted
        ? 0
        : Math.max(
            previewArmor,
            battle.progression.armorLevel,
            battle.stage === 2 || (isStarAvenue(battle.sector) && battle.progression.armorLevel > 0)
              ? 2
              : 0,
          ),
      1,
      dt,
      isStarAvenue(battle.sector),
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
    return this.armor.visibleCount + this.plates.visibleCount;
  }
  get ready() {
    return this.armor.ready && this.plates.ready;
  }
  get clip() {
    return this.activeClip;
  }
}
