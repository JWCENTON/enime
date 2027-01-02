import { AvenueShield } from './avenue-shield.ts';
import { StarAvenueRenderer } from './star-avenue-renderer.ts';
import { GuardianFinale } from './guardian-finale';
import { LaserRenderer } from './laser-renderer';
import type { GameplayView } from './gameplay-view.ts';
import * as THREE from 'three';
import { EnvironmentalEffectsRenderer } from './environmental-effects-renderer.ts';

import { projectileVelocity } from '../physics/projectile-system.ts';
import { add, scale } from '../physics/vector.ts';
import { projectileGeometry, projectileLift } from './projectile-presentation.ts';

export class EffectsRenderer {
  private readonly shield: AvenueShield;
  private readonly lasers: LaserRenderer;
  private readonly environmental: EnvironmentalEffectsRenderer;
  private readonly avenue: StarAvenueRenderer;
  private lifted = 0;
  private maxLift = 0;
  get projectilePresentation() {
    return {
      lifted: this.lifted,
      maxLift: this.maxLift,
      finale: { pending: this.finale.pending, burst: this.finale.burst },
    };
  }
  private readonly dummy = new THREE.Object3D();
  private readonly forward = new THREE.Vector3(0, 0, 1);
  private readonly direction = new THREE.Vector3();
  private readonly boltColor = new THREE.Color();
  private readonly bolt: THREE.InstancedMesh;
  private readonly trail: THREE.InstancedMesh;
  private readonly fire: THREE.InstancedMesh;
  private readonly flash: THREE.InstancedMesh;
  private readonly smoke: THREE.InstancedMesh;
  private readonly spark: THREE.InstancedMesh;
  private readonly shock: THREE.InstancedMesh;
  private readonly debugLines: THREE.LineSegments;
  private readonly debugPositions = new Float32Array(514 * 6);
  constructor(scene: THREE.Scene) {
    this.environmental = new EnvironmentalEffectsRenderer(scene);
    this.shield = new AvenueShield(scene);
    this.avenue = new StarAvenueRenderer(scene);
    this.lasers = new LaserRenderer(scene);
    const cube = new THREE.BoxGeometry(1, 1, 1),
      sphere = new THREE.IcosahedronGeometry(0.5, 1);
    const create = (
      geometry: THREE.BufferGeometry,
      color: number,
      capacity: number,
      opacity = 1,
    ) => {
      const mesh = new THREE.InstancedMesh(
        geometry,
        new THREE.MeshBasicMaterial({
          color,
          transparent: opacity < 1,
          opacity,
          depthWrite: opacity === 1,
        }),
        capacity,
      );
      mesh.count = 0;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    };
    this.bolt = create(cube, 0xffffff, 512);
    this.trail = create(cube, 0xffffff, 512, 0.36);
    this.fire = create(sphere, 0xff9a34, 256);
    this.flash = create(sphere, 0xfff3b0, 256);
    this.smoke = create(sphere, 0x606b74, 512, 0.32);
    this.spark = create(cube, 0xff9a4a, 1024);
    this.shock = create(new THREE.TorusGeometry(0.5, 0.025, 5, 16), 0xffce71, 256, 0.65);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.debugPositions, 3));
    geometry.setDrawRange(0, 0);
    this.debugLines = new THREE.LineSegments(
      geometry,
      new THREE.LineBasicMaterial({ color: 0xffff00 }),
    );
    this.debugLines.frustumCulled = false;
    scene.add(this.debugLines);
  }
  private readonly finale = new GuardianFinale();
  get finalePending() {
    return this.finale.pending;
  }
  get finaleFinished() {
    return this.finale.active && !this.finale.pending;
  }
  update(battle: GameplayView, diagnostics: boolean, dt = 0) {
    this.finale.advance(battle, dt);
    this.updateProjectiles(battle, diagnostics, this.finale.active ? 0 : battle.bolts.length);
    this.updateExplosions(battle);
    this.environmental.update(battle);
    this.avenue.update(battle);
    this.shield.update(battle);
    this.lasers.update(battle, !!this.finale.eyeFlash);
  }
  dispose() {
    this.environmental.dispose();
    this.avenue.dispose();
    this.shield.dispose();
    this.lasers.dispose();
  }
  private updateProjectiles(battle: GameplayView, diagnostics: boolean, count: number) {
    const project = (point: { x: number; y: number; z: number }) =>
      battle.world.toView(battle.routeDistanceMeters, point);
    this.bolt.count = this.trail.count = Math.min(512, count);
    this.lifted = this.maxLift = 0;
    const multi = battle.level === 2 && battle.progression.projectileCount > 1;
    const bodyWidth = multi ? 0.043 : 0.075,
      trailWidth = multi ? 0.052 : 0.12;
    const surface = (x: number, z: number) => battle.world.surfaceHeight(x, z);
    for (let i = 0; i < this.bolt.count; i++) {
      const b = battle.bolts[i],
        p = project(b),
        velocity = projectileVelocity(b),
        v = battle.world.vectorToView(battle.routeDistanceMeters, velocity);
      const lift = projectileLift(b, velocity, surface);
      if (lift > 0) this.lifted++;
      this.maxLift = Math.max(this.maxLift, lift);
      this.dummy.position.set(p.x, p.y + lift, p.z);
      this.direction.set(v.x, v.y, v.z).normalize();
      this.dummy.quaternion.setFromUnitVectors(this.forward, this.direction);
      this.dummy.scale.set(bodyWidth, bodyWidth, projectileGeometry.bodyLength);
      this.dummy.updateMatrix();
      this.bolt.setMatrixAt(i, this.dummy.matrix);
      this.boltColor.setHex(this.projectileColor(b, battle));
      this.bolt.setColorAt(i, this.boltColor);
      this.trail.setColorAt(i, this.boltColor);
      const tail = project(add(b, scale(velocity, -projectileGeometry.trailDelay)));
      this.dummy.position.set(tail.x, tail.y + lift, tail.z);
      this.dummy.scale.set(trailWidth, trailWidth, projectileGeometry.trailLength);
      this.dummy.updateMatrix();
      this.trail.setMatrixAt(i, this.dummy.matrix);
      if (diagnostics)
        this.debugPositions.set(
          [p.x, p.y, p.z, p.x + v.x * 0.2, p.y + v.y * 0.2, p.z + v.z * 0.2],
          i * 6,
        );
    }
    this.bolt.instanceMatrix.needsUpdate = true;
    if (this.bolt.instanceColor) this.bolt.instanceColor.needsUpdate = true;
    if (this.trail.instanceColor) this.trail.instanceColor.needsUpdate = true;
    this.trail.instanceMatrix.needsUpdate = true;
    let lineCount = this.bolt.count;
    if (diagnostics) {
      const origin = project(battle.playerCenter),
        end = project(add(battle.playerCenter, scale(battle.aim.direction, 5)));
      this.debugPositions.set([origin.x, origin.y, origin.z, end.x, end.y, end.z], lineCount++ * 6);
      const target = [...battle.threats, ...battle.barriers].find(
        (t) => t.id === battle.aim.selectedTarget,
      );
      if (target) {
        const point = project(target);
        this.debugPositions.set(
          [origin.x, origin.y, origin.z, point.x, point.y, point.z],
          lineCount++ * 6,
        );
      }
    }
    this.debugLines.geometry.setDrawRange(0, diagnostics ? lineCount * 2 : 0);
    this.debugLines.geometry.attributes.position.needsUpdate = true;
  }
  private projectileColor(b: GameplayView['bolts'][number], battle: GameplayView) {
    if (b.electric) return 0xcd9cff;
    if (b.explosive) return 0xffc46a;
    if ((b.penetration ?? 0) > 0) return 0x93d8ff;
    return battle.pilot === 'nova' && battle.level <= 2 ? 0xc49fff : 0xb8ffff;
  }
  private updateExplosions(battle: GameplayView) {
    const burst = this.finale.burst;
    const ordinary = this.finale.active
      ? burst
        ? [burst]
        : []
      : battle.bursts.filter((b) => !b.kind || b.kind === 'reward');
    const explosions = ordinary.filter((b) => b.size).slice(0, 256);
    this.fire.count = this.flash.count = this.shock.count = explosions.length;
    this.smoke.count = explosions.length * 2;
    explosions.forEach((b, i) => {
      const p = battle.world.toView(battle.routeDistanceMeters, b),
        k = b.age / 0.65,
        s = b.size ?? 1;
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.setScalar(s * Math.sin(Math.PI * Math.min(0.99, k)));
      this.dummy.updateMatrix();
      this.fire.setMatrixAt(i, this.dummy.matrix);
      const eye = this.finale.eyeFlash;
      if (eye) {
        const point = battle.world.toView(battle.routeDistanceMeters, eye);
        this.dummy.position.set(point.x, point.y, point.z);
      }
      this.dummy.scale.setScalar(s * Math.max(0.03, 1 - k) * 0.65);
      this.dummy.updateMatrix();
      this.flash.setMatrixAt(i, this.dummy.matrix);
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.x = Math.PI / 2;
      this.dummy.scale.setScalar(s * (0.5 + 2 * k));
      this.dummy.updateMatrix();
      this.shock.setMatrixAt(i, this.dummy.matrix);
      for (let j = 0; j < 2; j++) {
        this.dummy.position.set(
          p.x + Math.sin(i + j) * b.age,
          p.y + b.age * 1.6,
          p.z + Math.cos(i + j) * b.age,
        );
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.setScalar(s * (0.3 + b.age));
        this.dummy.updateMatrix();
        this.smoke.setMatrixAt(i * 2 + j, this.dummy.matrix);
      }
    });
    this.spark.count = Math.min(1024, ordinary.length * 5);
    for (let i = 0; i < this.spark.count; i++) {
      const b = ordinary[Math.floor(i / 5)],
        p = battle.world.toView(battle.routeDistanceMeters, b),
        a = i * 2.4;
      this.dummy.position.set(
        p.x + Math.sin(a) * b.age * 3,
        p.y + b.age,
        p.z + Math.cos(a) * b.age * 3,
      );
      this.dummy.scale.setScalar(0.12 * Math.max(0.05, 1 - b.age / 0.65));
      this.dummy.updateMatrix();
      this.spark.setMatrixAt(i, this.dummy.matrix);
    }
    for (const mesh of [this.fire, this.flash, this.shock, this.smoke, this.spark])
      mesh.instanceMatrix.needsUpdate = true;
  }
}
