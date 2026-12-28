import * as THREE from 'three';
import type { GameplayView } from './gameplay-view.ts';

interface Leg {
  thigh: THREE.Object3D;
  shin: THREE.Object3D;
  ankle: THREE.Object3D;
  base: THREE.Quaternion[];
}

/** A bounded two-bone correction keeps stance feet on the sampled terrain. */
export class FootPlacementController {
  private legs: Leg[] = [];
  private readonly hip = new THREE.Vector3();
  private readonly knee = new THREE.Vector3();
  private readonly foot = new THREE.Vector3();
  private readonly target = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();
  private readonly bend = new THREE.Vector3();
  private readonly desiredKnee = new THREE.Vector3();
  private readonly from = new THREE.Vector3();
  private readonly to = new THREE.Vector3();
  private readonly rotation = new THREE.Quaternion();
  private readonly worldRotation = new THREE.Quaternion();
  private readonly parentRotation = new THREE.Quaternion();
  attach(player: THREE.Object3D) {
    this.legs = [];
    for (const side of ['L', 'R']) {
      const thigh = player.getObjectByName('thigh' + side),
        shin = player.getObjectByName('shin' + side),
        ankle = player.getObjectByName('ankle' + side);
      if (thigh && shin && ankle)
        this.legs.push({
          thigh,
          shin,
          ankle,
          base: [thigh.quaternion.clone(), shin.quaternion.clone(), ankle.quaternion.clone()],
        });
    }
  }
  restore() {
    for (const leg of this.legs) {
      leg.thigh.quaternion.copy(leg.base[0]);
      leg.shin.quaternion.copy(leg.base[1]);
      leg.ankle.quaternion.copy(leg.base[2]);
    }
  }
  update(battle: GameplayView, player: THREE.Object3D, phase: number, standing: boolean) {
    player.updateMatrixWorld(true);
    for (let i = 0; i < this.legs.length; i++) {
      const leg = this.legs[i];
      leg.base[0].copy(leg.thigh.quaternion);
      leg.base[1].copy(leg.shin.quaternion);
      leg.base[2].copy(leg.ankle.quaternion);
      if (standing || Math.sin(phase * Math.PI * 2 + i * Math.PI) <= 0) this.place(leg, battle);
    }
  }
  private place(leg: Leg, battle: GameplayView) {
    leg.thigh.getWorldPosition(this.hip);
    leg.shin.getWorldPosition(this.knee);
    leg.ankle.getWorldPosition(this.foot);
    const worldFoot = battle.world.fromView(battle.routeDistanceMeters, this.foot);
    const ground =
      battle.world.surfaceHeight(worldFoot.x, worldFoot.z) + (0.12 * battle.physicalHeight) / 1.7;
    const height = battle.world.toView(battle.routeDistanceMeters, { ...worldFoot, y: ground }).y;
    this.target.copy(this.foot);
    this.target.y += THREE.MathUtils.clamp(height - this.foot.y, -0.16, 0.16);
    const upper = this.hip.distanceTo(this.knee),
      lower = this.knee.distanceTo(this.foot);
    this.direction.subVectors(this.target, this.hip);
    const distance = THREE.MathUtils.clamp(
      this.direction.length(),
      Math.abs(upper - lower) + 0.001,
      upper + lower - 0.001,
    );
    this.direction.normalize();
    const along = (upper * upper - lower * lower + distance * distance) / (2 * distance);
    this.bend.subVectors(this.knee, this.hip);
    this.bend.addScaledVector(this.direction, -this.bend.dot(this.direction));
    if (this.bend.lengthSq() < 1e-8) return;
    this.bend.normalize();
    this.desiredKnee
      .copy(this.hip)
      .addScaledVector(this.direction, along)
      .addScaledVector(this.bend, Math.sqrt(Math.max(0, upper * upper - along * along)));
    this.target.copy(this.hip).addScaledVector(this.direction, distance);
    this.rotateToward(leg.thigh, this.knee, this.desiredKnee);
    leg.shin.getWorldPosition(this.knee);
    leg.ankle.getWorldPosition(this.foot);
    this.rotateToward(leg.shin, this.foot, this.target);
  }
  private rotateToward(bone: THREE.Object3D, child: THREE.Vector3, target: THREE.Vector3) {
    bone.getWorldPosition(this.from);
    this.to.subVectors(target, this.from).normalize();
    this.from.subVectors(child, this.from).normalize();
    this.rotation.setFromUnitVectors(this.from, this.to);
    bone.getWorldQuaternion(this.worldRotation);
    bone.parent?.getWorldQuaternion(this.parentRotation);
    bone.quaternion.copy(
      this.parentRotation.invert().multiply(this.rotation.multiply(this.worldRotation)),
    );
    bone.updateMatrixWorld(true);
  }
}
