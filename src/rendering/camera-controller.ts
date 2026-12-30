import { isWawelSlice } from '../config/stage-one.ts';
import type { GameplayView } from './gameplay-view.ts';
import * as THREE from 'three';
import { landmarkFraming } from './landmark-framing.ts';
import { CameraClearance } from './camera-clearance.ts';

const COMBAT = Object.freeze({
  fov: 58,
  height: 10.4,
  distanceBehindPilot: 11.5,
  pitch: THREE.MathUtils.degToRad(22),
  lookDistance: 30,
  terrainResponse: 12,
  yawResponse: 8,
  landmarkFov: 3,
  landmarkLift: 0.8,
  landmarkRetract: 2.4,
  landmarkYaw: THREE.MathUtils.degToRad(12),
});
const WAWEL_COMBAT = Object.freeze({
  ...COMBAT,
  fov: 52,
  height: 6.6,
  landmarkFov: 1.5,
  landmarkLift: 0.3,
  landmarkRetract: 0.6,
  distanceBehindPilot: 14,
  pitch: THREE.MathUtils.degToRad(9),
});
type Blocked = (x: number, y: number, z: number, radius: number) => boolean;

/** A stable camera rig follows the route reference, never the animated character bounds. */
export class CameraController {
  readonly camera = new THREE.PerspectiveCamera(COMBAT.fov, 1, 0.1, 300);
  private readonly nominalPosition = new THREE.Vector3();
  private readonly nominalTarget = new THREE.Vector3();
  private readonly target = new THREE.Vector3();
  private readonly pilotCenter = new THREE.Vector3();
  private readonly head = new THREE.Vector3();
  private readonly bottom = new THREE.Vector3();
  private readonly clearance = new CameraClearance();
  private previousWorld?: GameplayView['world'];
  private previousDistance = -1;
  private anchorHeight = 0;
  private yaw = 0;
  private correctionReasons: string[] = [];
  private landmarkWeight = 0;

  private readonly wawelFov?: number;
  constructor(wawelFov?: number) {
    this.wawelFov = wawelFov;
  }

  resize(width: number, height: number) {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }
  reset() {
    this.previousWorld = undefined;
    this.clearance.reset();
  }
  preview() {
    this.reset();
    this.camera.fov = 43;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(0, 3.2, 7.8);
    this.camera.lookAt(0, 1.85, 1.3);
    this.camera.updateMatrixWorld();
  }
  intro(progress: number) {
    this.reset();
    this.camera.position.set(
      -16 * (1 - progress),
      23 * (1 - progress) + 16,
      23 * (1 - progress) + 13,
    );
    this.camera.lookAt(
      10 * (1 - progress),
      8 * (1 - progress),
      -32 * (1 - progress) - 8 * progress,
    );
    this.camera.updateMatrixWorld();
  }
  prepare(battle: GameplayView, dt = 0) {
    const { world, routeDistanceMeters: distance } = battle;
    const size = battle.physicalHeight / 1.7;
    const rig = isWawelSlice(battle.sector) ? WAWEL_COMBAT : COMBAT;
    const center = world.at(distance);
    const viewCenter = world.toView(distance, center);
    const foot = world.toView(distance, battle.playerFoot);
    const reset =
      this.previousWorld !== world ||
      distance < this.previousDistance ||
      distance - this.previousDistance > 8;
    this.correctionReasons = [];
    this.previousWorld = world;
    this.previousDistance = distance;
    const cue = landmarkFraming(battle);
    const weight = cue
      ? cue.weight * THREE.MathUtils.smoothstep(-cue.point.z, cue.nearFade[0], cue.nearFade[1])
      : 0;
    this.landmarkWeight = weight;
    const ahead = world.toView(distance, world.at(distance + 14.5));
    const routeYaw = Math.atan2(THREE.MathUtils.clamp(ahead.x * 0.35, -2, 2), COMBAT.lookDistance);
    const cueYaw = Math.sign(cue?.point.x ?? 0) * COMBAT.landmarkYaw * weight;
    const targetYaw = THREE.MathUtils.clamp(
      routeYaw + cueYaw,
      -COMBAT.landmarkYaw,
      COMBAT.landmarkYaw,
    );
    if (reset) {
      this.anchorHeight = center.y;
      this.yaw = targetYaw;
      this.clearance.reset();
      this.correctionReasons.push('rig-reset');
    } else if (dt > 0) {
      this.anchorHeight +=
        (center.y - this.anchorHeight) * (1 - Math.exp(-dt * COMBAT.terrainResponse));
      this.yaw += (targetYaw - this.yaw) * (1 - Math.exp(-dt * COMBAT.yawResponse));
    }
    if (Math.abs(center.y - this.anchorHeight) > 0.001)
      this.correctionReasons.push('terrain-follow');
    if (weight > 0) this.correctionReasons.push('landmark');
    this.updateLens(rig, isWawelSlice(battle.sector), size, weight);
    const anchor = this.anchorHeight - (center.y - viewCenter.y);
    // During the landmark cue, follow the lane more closely to preserve the pilot's screen space.
    const followX = this.lateralFollow(foot.x, rig, battle, cue, weight);
    this.nominalPosition.set(
      followX,
      anchor + rig.height * size + rig.landmarkLift * weight,
      viewCenter.z + rig.distanceBehindPilot * size + rig.landmarkRetract * weight,
    );
    this.nominalTarget.set(
      this.nominalPosition.x + Math.sin(this.yaw) * COMBAT.lookDistance,
      this.nominalPosition.y -
        Math.tan(rig.pitch - THREE.MathUtils.degToRad((cue?.liftPitch ?? 0) * weight)) *
          COMBAT.lookDistance,
      this.nominalPosition.z - Math.cos(this.yaw) * COMBAT.lookDistance,
    );
    this.pilotCenter.set(foot.x, foot.y + battle.physicalHeight * 0.5, foot.z);
    this.applyPose(this.clearance.offset);
  }
  private lateralFollow(
    x: number,
    rig: { distanceBehindPilot: number },
    battle: GameplayView,
    cue: ReturnType<typeof landmarkFraming>,
    weight: number,
  ) {
    const offset = isWawelSlice(battle.sector)
      ? Math.sin(this.yaw) * rig.distanceBehindPilot * (cue?.lateralOffsetScale ?? 0.55) * weight
      : 0;
    return x * (0.6 + 0.4 * weight) - offset;
  }
  private updateLens(
    rig: { fov: number; landmarkFov: number },
    wawel: boolean,
    size: number,
    weight: number,
  ) {
    const fov = (wawel ? (this.wawelFov ?? rig.fov) : rig.fov) + rig.landmarkFov * weight;
    const far = Math.max(wawel ? 420 : 300, size * 90);
    if (this.camera.fov !== fov || this.camera.far !== far) {
      this.camera.fov = fov;
      this.camera.far = far;
      this.camera.updateProjectionMatrix();
    }
  }
  private applyPose(offset: number) {
    this.camera.position.copy(this.nominalPosition);
    this.target.copy(this.nominalTarget);
    if (offset > 0) {
      this.camera.position.y += offset;
      this.camera.position.z -= offset * 0.35;
      this.target.y += offset * 0.18;
    }
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld();
  }
  fit(battle: GameplayView, blocked: Blocked, dt: number) {
    const correction = this.clearance.update(dt, (offset) => {
      this.applyPose(offset);
      return this.clearance.viewBlocked(this.camera.position, this.pilotCenter, blocked);
    });
    this.applyPose(correction.offset);
    if (correction.reason) this.correctionReasons.push(correction.reason);
    return this.referenceProjection(battle).occupancy;
  }
  private referenceProjection(battle: GameplayView) {
    const foot = battle.world.toView(battle.routeDistanceMeters, battle.playerFoot);
    this.head.set(foot.x, foot.y + battle.physicalHeight, foot.z).project(this.camera);
    this.bottom.set(foot.x, foot.y, foot.z).project(this.camera);
    return {
      occupancy: Math.abs(this.head.y - this.bottom.y) / 2,
      pilotY: (1 - (this.head.y + this.bottom.y) / 2) / 2,
      pilotX: (1 + (this.head.x + this.bottom.x) / 2) / 2,
    };
  }
  diagnostics(battle: GameplayView) {
    return {
      ...this.referenceProjection(battle),
      position: this.camera.position.toArray(),
      target: this.target.toArray(),
      fov: this.camera.fov,
      pitch: Math.atan2(
        this.camera.position.y - this.target.y,
        Math.hypot(this.camera.position.x - this.target.x, this.camera.position.z - this.target.z),
      ),
      targetDistance: this.camera.position.distanceTo(this.target),
      landmarkWeight: this.landmarkWeight,
      obstacleOffset: this.clearance.offset,
      corrections: this.correctionReasons.map((reason) => ({ reason })),
    };
  }
}
