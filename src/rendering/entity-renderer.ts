import type { GameplayView } from './gameplay-view.ts';
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { BossRenderer } from './boss-renderer';
import { projectileHull } from '../config/projectile-hulls';
import type { Threat } from '../ascension.ts';
import { rewardModel, RewardOverlay } from '../reward-display';
import { BatchRenderer, type RenderInstance } from './batch-renderer';
import { ShadowSystem } from './shadow-system';
import { DroneModules } from './drone-modules';
import { CapsuleDamageRenderer } from './capsule-damage-renderer';

type Label = { sprite: THREE.Sprite; canvas: HTMLCanvasElement; hp: number };
const scoutNames = ['scout-drone', 'scout-drone-lod1', 'scout-drone-lod2'];
const specializedNames = [
  'flanker',
  'kamikaze',
  'hunter',
  'shield',
  'sniper',
  'carrier',
  'elite',
] as const;
const threatNames = {
  scout: 'ZWIADOWCA',
  flanker: 'OSKRZYDLAJĄCY',
  kamikaze: 'KAMIKAZE',
  heavy: 'CIĘŻKI',
  hunter: 'ŁOWCA',
  shield: 'OSŁONA',
  sniper: 'SNAJPER',
  carrier: 'NOSICIEL',
  elite: 'ELITARNY',
};

/** Character-independent entity presentation and resource lifetime. */
export class EntityRenderer {
  private readonly scene: THREE.Scene;
  private readonly game: HTMLElement;
  private readonly batches: BatchRenderer;
  private readonly shadowSystem: ShadowSystem;
  private readonly modules: DroneModules;
  private readonly capsuleDamage: CapsuleDamageRenderer;
  private readonly boss: BossRenderer;
  private readonly rewardOverlay: RewardOverlay;
  private readonly rewards = new Map<number, THREE.Group>();
  private readonly labels = new Map<number, Label>();
  private readonly droneLod = new Map<number, number>();
  private readonly projection = new THREE.Vector3();
  private readonly bounds = new THREE.Vector3();
  private readonly dummy = new THREE.Object3D();
  private readonly hitboxes: THREE.InstancedMesh;
  private readonly warnings: THREE.InstancedMesh;
  private screenCount = 0;
  get screenVisibleCount() {
    return this.screenCount;
  }

  constructor(
    scene: THREE.Scene,
    game: HTMLElement,
    batches: BatchRenderer,
    assets: Map<string, GLTF>,
  ) {
    this.scene = scene;
    this.game = game;
    this.batches = batches;
    this.shadowSystem = new ShadowSystem(scene);
    this.modules = new DroneModules(scene);
    this.capsuleDamage = new CapsuleDamageRenderer(scene);
    this.boss = new BossRenderer(scene, assets);
    this.rewardOverlay = new RewardOverlay(game);
    this.hitboxes = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0x7aff8d, wireframe: true }),
      450,
    );
    this.hitboxes.count = 0;
    this.hitboxes.frustumCulled = false;
    scene.add(this.hitboxes);
    this.warnings = new THREE.InstancedMesh(
      new THREE.RingGeometry(0.8, 1, 24),
      new THREE.MeshBasicMaterial({
        color: 0xff653e,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      420,
    );
    this.warnings.count = 0;
    this.warnings.frustumCulled = false;
    scene.add(this.warnings);
  }
  visible(battle: GameplayView, t: Threat, camera: THREE.Camera) {
    const p = battle.world.toView(battle.routeDistanceMeters, t);
    this.projection.set(p.x, p.y, p.z).project(camera);
    this.bounds.set(p.x + 0.35, p.y, p.z).project(camera);
    return (
      this.projection.z < 1 &&
      this.projection.z > -1 &&
      Math.abs(this.projection.x) < 0.92 &&
      Math.abs(this.projection.y) < 0.9 &&
      (Math.abs(this.bounds.x - this.projection.x) * this.game.clientWidth) / 2 > 5
    );
  }
  update(
    battle: GameplayView,
    camera: THREE.Camera,
    time: number,
    lodOverride: number,
    diagnostics: boolean,
    overview: boolean,
  ) {
    this.updateDebug(battle, diagnostics);
    this.shadowSystem.update(battle.world, battle.routeDistanceMeters, [
      { ...battle.playerFoot, radius: (battle.physicalHeight / 1.7) * 0.95 },
      ...battle.threats.map((t) => ({ ...t, radius: t.radius * 2.5 })),
    ]);
    const lod = this.updateThreats(battle, camera, time, lodOverride, overview);
    this.updateRewards(battle, time, overview);
    this.capsuleDamage.update(battle);
    this.updateLabels(battle);
    this.updateWarnings(battle, camera);
    return lod;
  }
  private updateWarnings(battle: GameplayView, camera: THREE.Camera) {
    let count = 0;
    for (const t of battle.threats) {
      if (t.state !== 'ATTACK_TELEGRAPH') continue;
      const p = battle.world.toView(battle.routeDistanceMeters, t),
        pulse = 1 + 0.2 * Math.sin(t.age * 18);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.quaternion.copy(camera.quaternion);
      this.dummy.scale.setScalar(t.radius * 1.6 * pulse);
      this.dummy.updateMatrix();
      this.warnings.setMatrixAt(count++, this.dummy.matrix);
    }
    this.warnings.count = count;
    this.warnings.instanceMatrix.needsUpdate = true;
  }
  private updateDebug(battle: GameplayView, enabled: boolean) {
    const targets = enabled
      ? [
          ...battle.threats.map((t) => ({
            ...t,
            hull: projectileHull(t.kind, t.archetype),
            angle: Math.atan2(t.vx, t.vz),
          })),
          ...battle.barriers.map((t) => ({ ...t, hull: { x: 0.92, y: 1.13, z: 0.92 }, angle: 0 })),
        ]
      : [];
    this.hitboxes.count = Math.min(targets.length, this.hitboxes.instanceMatrix.count);
    for (let i = 0; i < this.hitboxes.count; i++) {
      const t = targets[i],
        p = battle.world.toView(battle.routeDistanceMeters, t);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(
        0,
        t.angle + battle.world.route.viewAngle(battle.routeDistanceMeters),
        0,
      );
      this.dummy.scale.set(t.hull.x, t.hull.y, t.hull.z);
      this.dummy.updateMatrix();
      this.hitboxes.setMatrixAt(i, this.dummy.matrix);
    }
    this.hitboxes.instanceMatrix.needsUpdate = true;
  }
  private scoutDetail(id: number, pixels: number, override: number) {
    const prior = this.droneLod.get(id) ?? 1;
    const lod =
      override >= 0
        ? override
        : prior === 0
          ? pixels < 38
            ? 1
            : 0
          : prior === 2
            ? pixels > 25
              ? 1
              : 2
            : pixels > 45
              ? 0
              : pixels < 20
                ? 2
                : 1;
    this.droneLod.set(id, lod);
    return lod;
  }
  private instance(t: Threat, time: number, scale: number): RenderInstance {
    return {
      x: t.x,
      y: t.y + 0.06 * Math.sin(time * 0.006 + t.id),
      z: t.z,
      scale,
      angle: Math.atan2(t.vx, t.vz),
      bank: -t.vx * 0.12,
      animationPhase: (time * 0.001 + t.id * 0.137) % 1,
    };
  }
  private updateThreats(
    battle: GameplayView,
    camera: THREE.Camera,
    time: number,
    override: number,
    overview: boolean,
  ) {
    this.screenCount = 0;
    const groups: RenderInstance[][] = [[], [], []],
      active = new Set<number>();
    const detailed = new Set<number>();
    const scoutCounts = [0, 0, 0];
    const variants = new Map<string, RenderInstance[]>();
    const specialized = (t: Threat, scale: number) => {
      if (
        !t.archetype ||
        t.archetype === 'scout' ||
        t.archetype === 'heavy' ||
        (t.bossPart && t.bossPart !== 'guardian')
      )
        return false;
      const name = 'drone-' + t.archetype;
      const items = variants.get(name) ?? [];
      items.push(this.instance(t, time, scale));
      variants.set(name, items);
      detailed.add(t.id);
      return true;
    };
    const draw = (name: string, items: RenderInstance[]) =>
      this.batches.draw(name, items, battle.world, battle.routeDistanceMeters);
    for (const t of battle.threats) {
      if (t.kind !== 'scout') {
        if (this.visible(battle, t, camera)) this.screenCount++;
        if (t.kind === 'heavy') specialized(t, 1.55);
        continue;
      }
      active.add(t.id);
      const p = battle.world.toView(battle.routeDistanceMeters, t);
      this.projection.set(p.x, p.y, p.z).project(camera);
      if (
        !overview &&
        (this.projection.z < -1 ||
          this.projection.z > 1 ||
          Math.abs(this.projection.x) > 1.4 ||
          Math.abs(this.projection.y) > 1.4)
      )
        continue;
      this.bounds.set(p.x + 0.8, p.y, p.z).project(camera);
      const pixels = (Math.abs(this.bounds.x - this.projection.x) * this.game.clientWidth) / 2;
      if (
        this.projection.z >= -1 &&
        this.projection.z <= 1 &&
        Math.abs(this.projection.x) <= 1 &&
        Math.abs(this.projection.y) <= 1 &&
        pixels > 1
      )
        this.screenCount++;
      const detail = this.scoutDetail(t.id, pixels, override);
      scoutCounts[detail]++;
      if (detail === 2 || !specialized(t, 0.72)) groups[detail].push(this.instance(t, time, 0.72));
    }
    for (const id of this.droneLod.keys()) if (!active.has(id)) this.droneLod.delete(id);
    scoutNames.forEach((name, i) => draw(name, groups[i]));
    for (const kind of ['heavy', 'missile'] as const)
      draw(
        kind === 'heavy' ? 'heavy-drone' : 'missile',
        battle.threats
          .filter(
            (t) =>
              t.kind === kind && (!t.bossPart || t.bossPart === 'guardian') && !detailed.has(t.id),
          )
          .map((t) => this.instance(t, time, kind === 'missile' ? 1.5 : 1.55)),
      );
    for (const name of specializedNames) draw('drone-' + name, variants.get('drone-' + name) ?? []);
    this.modules.update(battle, time, detailed);
    this.boss.update(battle, time);
    return scoutCounts;
  }
  private updateRewards(battle: GameplayView, time: number, overview: boolean) {
    this.batches.draw(
      'choice-capsule',
      battle.barriers
        .filter((t) => !t.unlocked)
        .map((t) => ({ x: t.x, y: t.y - 1.08, z: t.z, scale: 1 })),
      battle.world,
      battle.routeDistanceMeters,
    );
    const active = new Set<number>(),
      cards = [];
    for (const t of battle.barriers) {
      active.add(t.id);
      let model = this.rewards.get(t.id);
      if (!model) {
        model = rewardModel(t.reward);
        this.rewards.set(t.id, model);
        this.scene.add(model);
      }
      const p = battle.world.toView(battle.routeDistanceMeters, t);
      model.position.set(p.x, p.y + 0.12, p.z);
      model.rotation.y = time * 0.0015;
      model.scale.setScalar(t.unlocked ? 1.6 : 1.35);
      const gap = t.distanceMeters - battle.routeDistanceMeters;
      if (gap < 29 && gap > -2)
        cards.push({
          id: t.id,
          reward: t.reward,
          hp: t.hp,
          max: t.max,
          unlocked: t.unlocked,
          x: this.game.clientWidth * (t.lane < 0 ? 0.25 : 0.75),
          y: this.game.clientHeight * 0.36,
          depth: gap,
        });
    }
    for (const [id, model] of this.rewards)
      if (!active.has(id)) {
        this.scene.remove(model);
        model.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.geometry.dispose();
            (o.material as THREE.Material).dispose();
          }
        });
        this.rewards.delete(id);
      }
    this.rewardOverlay.update(cards, !overview && !battle.ended && !battle.completed);
  }
  private makeLabel(): Label {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthTest: false }),
    );
    sprite.scale.set(1.7, 0.64, 1);
    this.scene.add(sprite);
    return { sprite, canvas, hp: -1 };
  }
  private updateLabels(battle: GameplayView) {
    const active = new Set<number>();
    for (const t of battle.threats) {
      if (t.kind === 'scout') continue;
      active.add(t.id);
      let label = this.labels.get(t.id);
      if (!label) {
        label = this.makeLabel();
        this.labels.set(t.id, label);
      }
      const p = battle.world.toView(battle.routeDistanceMeters, { x: t.x, y: t.y + 1, z: t.z });
      label.sprite.position.set(p.x, p.y, p.z);
      if (label.hp === t.hp) continue;
      label.hp = t.hp;
      const c = label.canvas.getContext('2d')!;
      c.clearRect(0, 0, 256, 96);
      c.fillStyle = '#102536d9';
      c.fillRect(12, 5, 232, 86);
      c.textAlign = 'center';
      c.fillStyle = '#fff';
      c.font = 'bold 24px sans-serif';
      c.fillText(
        t.bossPart
          ? t.bossPart.toUpperCase()
          : t.kind === 'missile'
            ? 'RAKIETA'
            : threatNames[t.archetype ?? 'heavy'],
        128,
        30,
      );
      c.font = 'bold 36px sans-serif';
      c.fillText(String(Math.ceil(t.hp)), 128, 68);
      c.fillStyle = '#5cece7';
      c.fillRect(20, 79, 216 * Math.max(0, t.hp / t.max), 6);
      label.sprite.material.map!.needsUpdate = true;
    }
    for (const [id, label] of this.labels)
      if (!active.has(id)) {
        this.scene.remove(label.sprite);
        label.sprite.material.map?.dispose();
        label.sprite.material.dispose();
        this.labels.delete(id);
      }
  }
}
