import { iskraCombatActive, iskraArrivalSeconds } from '../config/iskra';
import { usesWalkingPilot } from '../config/pilot-presentation';
import { isWawelSlice } from '../config/stage-one';
import { isStarAvenue } from '../config/star-avenue';
import type { GameplayView } from './gameplay-view.ts';
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { BossRenderer } from './boss-renderer';
import { projectileHull, avenueProjectileHull } from '../config/projectile-hulls';
import type { Threat } from '../ascension.ts';
import { RewardOverlay } from '../reward-display';
import { RewardModelCache } from './reward-model-cache';
import { BatchRenderer, type RenderInstance } from './batch-renderer';
import { ShadowSystem } from './shadow-system';
import { droneRenderNames, droneRenderName } from './drone-render-config';
import { WawelCapsuleRenderer } from './wawel-capsule-renderer';
import { CapsuleDamageRenderer } from './capsule-damage-renderer';

type Label = { sprite: THREE.Sprite; canvas: HTMLCanvasElement; hp: number };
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
  private viewportWidth = 1;
  private viewportHeight = 1;
  private readonly visiblePoint = { x: 0, y: 0, z: 0 };
  private readonly batches: BatchRenderer;
  private readonly shadowSystem: ShadowSystem;
  private readonly wawelCapsules: WawelCapsuleRenderer;
  private readonly capsuleDamage: CapsuleDamageRenderer;
  private readonly boss: BossRenderer;
  private readonly rewardOverlay: RewardOverlay;
  private readonly rewards = new Map<number, THREE.Group>();
  private readonly rewardCache: RewardModelCache;
  private readonly spareLabels: Label[] = [];
  private readonly labels = new Map<number, Label>();
  private readonly droneLod = new Map<number, number>();
  private readonly projection = new THREE.Vector3();
  private readonly bounds = new THREE.Vector3();
  private readonly dummy = new THREE.Object3D();
  private readonly hitboxes: THREE.InstancedMesh;
  private readonly warnings: THREE.InstancedMesh;
  private readonly approachPoints: THREE.InstancedMesh;
  private screenCount = 0;
  private readonly threatGroups = new Map<string, RenderInstance[]>();
  private readonly activeThreatIds = new Set<number>();
  private readonly shadowTargets: { x: number; y: number; z: number; radius: number }[] = [];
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
    this.rewardCache = new RewardModelCache(assets);
    this.batches = batches;
    this.shadowSystem = new ShadowSystem(scene);
    this.capsuleDamage = new CapsuleDamageRenderer(scene);
    this.wawelCapsules = new WawelCapsuleRenderer(scene, assets);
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
    this.approachPoints = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 6, 4),
      new THREE.MeshBasicMaterial({ color: 0xffaa55 }),
      420,
    );
    this.approachPoints.count = 0;
    this.approachPoints.frustumCulled = false;
    scene.add(this.approachPoints);
  }
  resize(width: number, height: number) {
    this.viewportWidth = width;
    this.viewportHeight = height;
  }

  private combatActive(battle: GameplayView, t: Threat) {
    if (isStarAvenue(battle.sector) && t.arrivalRemaining) return false;
    return (
      !isWawelSlice(battle.sector) ||
      t.kind === 'missile' ||
      iskraCombatActive(t, battle.world.surfaceHeight(t.x, t.z))
    );
  }
  clearOverlays() {
    this.rewardOverlay.update([], false);
  }
  visible(battle: GameplayView, t: Threat, camera: THREE.Camera) {
    if (!this.combatActive(battle, t)) return false;
    const p = battle.world.toViewInto(battle.routeDistanceMeters, t.x, t.y, t.z, this.visiblePoint);
    this.projection.set(p.x, p.y, p.z).project(camera);
    if (!(
      this.projection.z < 1 &&
      this.projection.z > -1 &&
      Math.abs(this.projection.x) < 0.92 &&
      this.projection.y > -0.9 &&
      this.projection.y < (isWawelSlice(battle.sector) ? 0.63 : 0.9)
    ))
      return false;
    this.bounds
      .set(p.x + (isWawelSlice(battle.sector) ? t.radius : 0.35), p.y, p.z)
      .project(camera);
    return (Math.abs(this.bounds.x - this.projection.x) * this.viewportWidth) / 2 > 5;
  }
  update(
    battle: GameplayView,
    camera: THREE.Camera,
    time: number,
    lodOverride: number,
    diagnostics: boolean,
    overview: boolean,
    overlays = true,
  ) {
    this.updateDebug(battle, diagnostics);
    this.shadowTargets.length = 0;
    this.shadowTargets.push({ ...battle.playerFoot, radius: (battle.physicalHeight / 1.7) * 0.95 });
    for (const t of battle.threats)
      if (this.combatActive(battle, t))
        this.shadowTargets.push({ x: t.x, y: t.y, z: t.z, radius: t.radius * 2.5 });
    this.shadowSystem.update(battle.world, battle.routeDistanceMeters, this.shadowTargets);
    const lod = this.updateThreats(battle, camera, time, lodOverride, overview);
    this.updateRewards(battle, camera, time, overview || !overlays);
    this.capsuleDamage.update(battle);
    this.wawelCapsules.update(battle, time);
    this.updateLabels(battle, camera);
    this.updateWarnings(battle, camera);
    return lod;
  }
  private updateWarnings(battle: GameplayView, camera: THREE.Camera) {
    let count = 0;
    for (const t of battle.threats) {
      if (t.state !== 'ATTACK_TELEGRAPH' || !this.combatActive(battle, t)) continue;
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
            hull: isStarAvenue(battle.sector)
              ? avenueProjectileHull(t)
              : projectileHull(t.kind, t.archetype),
            angle: t.headingYaw ?? Math.atan2(t.vx, t.vz),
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
  private droneDetail(id: number, pixels: number, override: number) {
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
      angle: t.headingYaw ?? Math.atan2(t.vx, t.vz),
      bank: t.laser || t.bossPart ? 0 : -t.vx * 0.12,
      animationPhase: (time * 0.001 + t.id * 0.137) % 1,
      guardianFlash: t.bossPart === 'guardian' && (t.guardianFlashUntil ?? 0) > t.age,
    };
  }
  private projectedInside(margin: number) {
    return (
      this.projection.z >= -1 &&
      this.projection.z <= 1 &&
      Math.abs(this.projection.x) <= margin &&
      Math.abs(this.projection.y) <= margin
    );
  }
  private measureThreat(
    kind: string,
    p: { x: number; y: number; z: number },
    camera: THREE.Camera,
  ) {
    const extent = kind === 'heavy' ? 1.5 : kind === 'missile' ? 1 : 0.8;
    this.bounds.set(p.x + extent, p.y, p.z).project(camera);
    const pixels = (Math.abs(this.bounds.x - this.projection.x) * this.viewportWidth) / 2;
    if (this.projectedInside(1) && pixels > 1) this.screenCount++;
    return pixels;
  }
  private updateThreats(
    battle: GameplayView,
    camera: THREE.Camera,
    time: number,
    override: number,
    overview: boolean,
  ) {
    this.screenCount = 0;
    const groups = this.threatGroups;
    for (const instances of groups.values()) instances.length = 0;
    const active = this.activeThreatIds;
    active.clear();
    const scoutCounts = [0, 0, 0];
    let approachCount = 0;
    for (const t of battle.threats) {
      active.add(t.id);
      const p = battle.world.toView(battle.routeDistanceMeters, t);
      this.projection.set(p.x, p.y, p.z).project(camera);
      if (!overview && !this.projectedInside(1.4)) continue;
      if (!this.combatActive(battle, t)) {
        this.dummy.position.set(p.x, p.y + this.arrivalHeight(t), p.z);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1, 4, 1);
        this.dummy.updateMatrix();
        this.approachPoints.setMatrixAt(approachCount++, this.dummy.matrix);
        if (this.projectedInside(1)) this.screenCount++;
        continue;
      }
      const pixels = this.measureThreat(t.kind, p, camera);
      if (t.bossPart && t.bossPart !== 'guardian') continue;
      const detail = this.droneDetail(t.id, pixels, override);
      if (t.kind === 'scout') scoutCounts[detail]++;
      const aleja = isStarAvenue(battle.sector);
      const name = droneRenderName(t, detail, isWawelSlice(battle.sector), aleja);
      const instances = groups.get(name) ?? [];
      instances.push(
        this.instance(
          t,
          this.threatAnimationTime(t, aleja, time),
          this.threatScale(t, isWawelSlice(battle.sector)),
        ),
      );
      groups.set(name, instances);
    }
    for (const id of this.droneLod.keys()) if (!active.has(id)) this.droneLod.delete(id);
    for (const name of droneRenderNames)
      this.batches.draw(name, groups.get(name) ?? [], battle.world, battle.routeDistanceMeters);
    this.approachPoints.count = approachCount;
    this.approachPoints.instanceMatrix.needsUpdate = true;
    this.boss.update(battle, time);
    return scoutCounts;
  }
  private threatAnimationTime(t: Threat, aleja: boolean, time: number) {
    return aleja ? t.age * 1000 : time;
  }
  private arrivalHeight(t: Threat) {
    return (12 * (t.arrivalRemaining ?? 0)) / iskraArrivalSeconds;
  }
  private threatScale(t: Threat, wawel: boolean) {
    if (t.kind === 'scout') return 0.72;
    if (t.kind === 'missile') return 1.5;
    return wawel ? 1.1 : 1.55;
  }
  private updateCapsules(battle: GameplayView) {
    this.batches.draw(
      'choice-capsule',
      (usesWalkingPilot(battle.sector) ? [] : battle.barriers)
        .filter((t) => !t.unlocked)
        .map((t) => ({ x: t.x, y: t.y - 1.08, z: t.z, scale: 1 })),
      battle.world,
      battle.routeDistanceMeters,
    );
  }
  private rewardCardVisible(
    battle: GameplayView,
    gap: number,
    pair: number,
    nearest: number | undefined,
  ) {
    return gap < 29 && gap > -2 && !this.landmarkOcclusion(battle) && pair === nearest;
  }
  private landmarkOcclusion(battle: GameplayView) {
    return battle.environmentEvents.some((event) => event.phase !== 'COMPLETE');
  }
  private updateRewards(
    battle: GameplayView,
    camera: THREE.Camera,
    time: number,
    overview: boolean,
  ) {
    this.updateCapsules(battle);
    const active = new Set<number>(),
      cards = [];
    const nearest = battle.barriers.find(
      (t) =>
        t.distanceMeters >= battle.routeDistanceMeters - 2 &&
        t.distanceMeters < battle.routeDistanceMeters + 29,
    )?.pair;
    for (const t of battle.barriers) {
      if (!usesWalkingPilot(battle.sector)) active.add(t.id);
      const p = battle.world.toView(battle.routeDistanceMeters, t);
      if (!usesWalkingPilot(battle.sector)) {
        let model = this.rewards.get(t.id);
        if (!model) {
          model = this.rewardCache.acquire(t.reward);
          this.rewards.set(t.id, model);
          this.scene.add(model);
        }
        model.position.set(p.x, p.y + 0.12 + Math.sin(time * 0.003 + t.id) * 0.09, p.z);
        model.rotation.y = isWawelSlice(battle.sector)
          ? Math.sin(time * 0.002) * 0.45
          : time * 0.0015;
        model.scale.setScalar(t.unlocked ? 1.6 : 1.35);
      }
      const gap = t.distanceMeters - battle.routeDistanceMeters;
      this.projection.set(p.x, p.y + 1.15, p.z).project(camera);
      if (this.rewardCardVisible(battle, gap, t.pair, nearest))
        cards.push(this.rewardCard(battle, t, gap));
    }
    for (const [id, model] of this.rewards)
      if (!active.has(id)) {
        this.scene.remove(model);
        this.rewards.delete(id);
      }
    this.rewardOverlay.update(cards, !overview && !battle.ended && !battle.completed, battle.level);
  }
  private rewardCard(battle: GameplayView, t: GameplayView['barriers'][number], gap: number) {
    const labelY = isWawelSlice(battle.sector)
      ? THREE.MathUtils.clamp(
          (1 - this.projection.y) * this.viewportHeight * 0.5,
          this.viewportHeight * 0.33,
          this.viewportHeight * 0.35,
        )
      : this.viewportHeight * 0.36;
    const pickupPrompt = isStarAvenue(battle.sector) && t.unlocked;
    return {
      id: t.id,
      reward: t.reward,
      hp: t.hp,
      max: t.max,
      unlocked: t.unlocked,
      pickupPrompt,
      x: pickupPrompt
        ? (1 + this.projection.x) * this.viewportWidth * 0.5
        : this.viewportWidth * (t.lane < 0 ? 0.25 : 0.75),
      y: pickupPrompt
        ? Math.max(labelY + 68, (1 - this.projection.y) * this.viewportHeight * 0.5 - 12)
        : labelY,
      depth: gap,
    };
  }
  dispose() {
    this.wawelCapsules.dispose();
    this.approachPoints.removeFromParent();
    this.approachPoints.geometry.dispose();
    (this.approachPoints.material as THREE.Material).dispose();
    for (const model of this.rewards.values()) model.removeFromParent();
    this.rewards.clear();
    this.rewardCache.dispose();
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
  private updateLabels(battle: GameplayView, camera: THREE.Camera) {
    const active = new Set<number>();
    for (const t of battle.threats) {
      if (t.kind === 'scout' || t.bossPart === 'guardian' || !this.visible(battle, t, camera))
        continue;
      active.add(t.id);
      let label = this.labels.get(t.id);
      if (!label) {
        label = this.spareLabels.pop() ?? this.makeLabel();
        label.hp = -1;
        this.scene.add(label.sprite);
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
        if (this.spareLabels.length < 48) this.spareLabels.push(label);
        else {
          label.sprite.material.map?.dispose();
          label.sprite.material.dispose();
        }
        this.labels.delete(id);
      }
  }
}
