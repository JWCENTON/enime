import * as THREE from 'three';
import type { GameplayView } from './gameplay-view.ts';

const lowerBody = (track: THREE.KeyframeTrack) =>
  /(?:root|thigh[LR]|shin[LR]|ankle[LR])\./i.test(track.name);
const subset = (clip: THREE.AnimationClip, name: string, lower: boolean) =>
  new THREE.AnimationClip(
    name,
    clip.duration,
    clip.tracks.filter((t) => lowerBody(t) === lower).map((t) => t.clone()),
  );
const leftArmTrack = (track: THREE.KeyframeTrack) =>
  /(?:upperL|lowerL|handL)\.quaternion$/i.test(track.name);
const STRAFE_ANGLE = THREE.MathUtils.degToRad(38);
function firingWalk(clip: THREE.AnimationClip) {
  const pose = subset(clip, 'Firing', false);
  const rotation = new THREE.Quaternion();
  const poseEuler = new THREE.Euler();
  for (const track of pose.tracks) {
    if (!/(upperL|lowerL|handL)\.quaternion$/i.test(track.name)) continue;
    for (let i = 0; i < track.times.length; i++) {
      const phase = (track.times[i] / pose.duration) * Math.PI * 2;
      if (/upperL/i.test(track.name)) poseEuler.set(-0.02 - 0.28 * Math.cos(phase), 0, 0.09);
      else if (/lowerL/i.test(track.name))
        poseEuler.set(-0.45 - 0.12 * Math.cos(phase - 0.55), 0, 0);
      else poseEuler.set(-0.05 + 0.055 * Math.cos(phase - 0.85), 0, 0);
      rotation.setFromEuler(poseEuler).toArray(track.values, i * 4);
    }
  }
  return pose;
}
/** Reorient the original authored stride, retaining its knee and ankle articulation. */
export function directionalRun(clip: THREE.AnimationClip, name: string, yaw: number) {
  const result = subset(clip, name, true);
  const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  const rotation = new THREE.Quaternion();
  for (const track of result.tracks) {
    if (!/thigh[LR]\.quaternion$/i.test(track.name)) continue;
    for (let i = 0; i < track.values.length; i += 4) {
      rotation.fromArray(track.values, i).premultiply(turn).normalize().toArray(track.values, i);
    }
  }
  return result;
}
interface MovementSample {
  x: number;
  z: number;
  lane: number;
  distance: number;
  hp: number;
  level: number;
}
export function gaitWeights(
  forwardSpeed: number,
  lateralSpeed: number,
  previous: number,
  dt: number,
) {
  const direction = Math.atan2(lateralSpeed, Math.max(0, forwardSpeed));
  const target = THREE.MathUtils.clamp(direction / STRAFE_ANGLE, -1, 1);
  const strafe = previous + (target - previous) * (1 - Math.exp(-dt * 12));
  const weight = Math.min(1, Math.hypot(forwardSpeed, lateralSpeed) / 0.8);
  return {
    strafe,
    forward: weight * (1 - Math.abs(strafe)),
    left: weight * Math.max(0, -strafe),
    right: weight * Math.max(0, strafe),
    idle: 1 - weight,
  };
}
/** Independent phase-synchronized lower-body gait and upper-body shooting layers. */
export class CharacterLocomotionController {
  private run?: THREE.AnimationAction;
  private left?: THREE.AnimationAction;
  private right?: THREE.AnimationAction;
  private idle?: THREE.AnimationAction;
  private upper?: THREE.AnimationAction;
  private leftArm?: THREE.AnimationAction;
  private leftIdle?: THREE.AnimationAction;
  private hit?: THREE.AnimationAction;
  private recoil?: THREE.AnimationAction;
  private previousShots = 0;
  private recoilTime = 0;
  private previous?: MovementSample;
  private lean = 0;
  private strafe = 0;
  private root?: THREE.Object3D;
  private readonly rootBase = new THREE.Quaternion();
  private hitTime = 0;
  private sampleElapsed = 0;
  private strideMeters = 0;
  private walking = false;
  private gait = { strafe: 0, forward: 0, left: 0, right: 0, idle: 1 };
  attach(mixer: THREE.AnimationMixer, clips: readonly THREE.AnimationClip[]) {
    const walk = clips.find((c) => c.name === 'WalkFire');
    const run = walk ?? clips.find((c) => c.name === 'Run'),
      idle = clips.find((c) => c.name === 'Idle'),
      shoot = clips.find((c) => c.name === 'Shoot'),
      hit = clips.find((c) => c.name === 'Hit');
    this.run = run ? mixer.clipAction(subset(run, 'RunningFire', true)).play() : undefined;
    // The pilot faces local +Z, while positive route lane is local -X.
    this.left = run
      ? mixer.clipAction(directionalRun(run, 'StrideLeft', STRAFE_ANGLE)).play()
      : undefined;
    this.right = run
      ? mixer.clipAction(directionalRun(run, 'StrideRight', -STRAFE_ANGLE)).play()
      : undefined;
    this.idle = idle ? mixer.clipAction(subset(idle, 'Standing', true)).play() : undefined;
    this.attachUpper(mixer, walk, shoot, idle);
    this.hit = hit ? mixer.clipAction(subset(hit, 'Damage', false)) : undefined;
    this.hit?.setLoop(THREE.LoopOnce, 1);
    this.recoil = walk && shoot ? mixer.clipAction(subset(shoot, 'WalkRecoil', false)) : undefined;
    this.recoil?.setLoop(THREE.LoopOnce, 1);
    this.previousShots = 0;
    this.recoilTime = 0;
    this.walking = !!walk;
    this.strideMeters = 0;
    this.previous = undefined;
    this.root = undefined;
    this.strafe = 0;
    this.lean = 0;
    this.hitTime = 0;
    this.sampleElapsed = 0;
    this.gait = { strafe: 0, forward: 0, left: 0, right: 0, idle: 1 };
    this.applyWeights(0, 0, 0, 1, 1);
    this.leftArm?.setEffectiveWeight(0);
    this.leftIdle?.setEffectiveWeight(1);
  }
  private attachUpper(
    mixer: THREE.AnimationMixer,
    walk?: THREE.AnimationClip,
    shoot?: THREE.AnimationClip,
    idle?: THREE.AnimationClip,
  ) {
    const upperPose = walk ? firingWalk(walk) : shoot ? subset(shoot, 'Firing', false) : undefined;
    if (walk && upperPose && idle) {
      this.upper = mixer
        .clipAction(
          new THREE.AnimationClip(
            'FiringGrip',
            upperPose.duration,
            upperPose.tracks.filter((t) => !leftArmTrack(t)),
          ),
        )
        .play();
      this.leftArm = mixer
        .clipAction(
          new THREE.AnimationClip(
            'LeftArmStride',
            upperPose.duration,
            upperPose.tracks.filter(leftArmTrack),
          ),
        )
        .play();
      this.leftIdle = mixer
        .clipAction(
          new THREE.AnimationClip(
            'LeftArmIdle',
            idle.duration,
            idle.tracks.filter(leftArmTrack).map((t) => t.clone()),
          ),
        )
        .play();
    } else {
      this.upper = upperPose ? mixer.clipAction(upperPose).play() : undefined;
      this.leftArm = this.leftIdle = undefined;
    }
  }
  prepare(battle: GameplayView, dt: number) {
    if (this.root) this.root.quaternion.copy(this.rootBase);
    if (dt <= 0) return;
    const current = {
      ...battle.playerFoot,
      lane: battle.x,
      distance: battle.routeDistanceMeters,
      hp: battle.hp,
      level: battle.level,
    };
    const previous =
      this.previous?.level === current.level &&
      this.previous.distance <= current.distance &&
      current.distance - this.previous.distance < 8
        ? this.previous
        : current;
    this.sampleElapsed += dt;
    const movement = Math.hypot(current.x - previous.x, current.z - previous.z);
    // Rendering can run faster than the fixed-step simulation. Keep the last gait on
    // intervening frames rather than alternating between running and idle.
    if (movement === 0 && current.hp === previous.hp && this.sampleElapsed < 0.05 && this.previous)
      return;
    const sampleTime = this.sampleElapsed;
    this.sampleElapsed = 0;
    this.previous = current;
    const speed = movement / sampleTime;
    const lateral = (current.lane - previous.lane) / sampleTime;
    const forward = (current.distance - previous.distance) / sampleTime;
    this.gait = gaitWeights(forward, lateral, this.strafe, sampleTime);
    this.strafe = this.gait.strafe;
    const rate =
      Math.min(1.7, speed / 2.2) * (1 - Math.min(0.15, battle.progression.armorLevel * 0.015));
    this.applyWeights(this.gait.forward, this.gait.left, this.gait.right, this.gait.idle, rate);
    this.advanceWalkPhase(Math.min(movement, 2.2 * 1.1 * sampleTime));
    if (current.hp < previous.hp && this.hit) {
      this.hit.reset().play();
      this.hitTime = this.hit.getClip().duration;
    }
    this.hitTime = Math.max(0, this.hitTime - sampleTime);
    const impact = Math.min(1, this.hitTime * 5);
    this.hit?.setEffectiveWeight(impact);
    this.updateUpperBody(battle.shotsFired, sampleTime, impact);
    this.lean +=
      (THREE.MathUtils.clamp(-lateral * 0.025, -0.16, 0.16) - this.lean) *
      (1 - Math.exp(-sampleTime * 12));
  }
  private updateUpperBody(shots: number, dt: number, impact: number) {
    if (this.recoil && shots > this.previousShots) {
      this.recoil.reset().play();
      this.recoilTime = this.recoil.getClip().duration;
    }
    this.previousShots = shots;
    this.recoilTime = Math.max(0, this.recoilTime - dt);
    const recoil = Math.min(1, this.recoilTime * 8) * (1 - impact);
    this.recoil?.setEffectiveWeight(recoil);
    this.upper?.setEffectiveWeight(Math.max(0, 1 - impact - recoil));
    this.leftArm?.setEffectiveWeight(1 - this.gait.idle);
    this.leftIdle?.setEffectiveWeight(this.gait.idle);
  }
  private advanceWalkPhase(movement: number) {
    if (this.walking) {
      this.strideMeters = (this.strideMeters + movement) % 1.56;
      for (const action of [this.run, this.left, this.right, this.upper, this.leftArm])
        if (action) {
          action.timeScale = 0;
          action.time = (this.strideMeters / 1.56) * action.getClip().duration;
        }
    }
  }
  private applyWeights(forward: number, left: number, right: number, idle: number, rate: number) {
    for (const [action, weight] of [
      [this.run, forward],
      [this.left, left],
      [this.right, right],
    ] as const) {
      if (action) {
        action.timeScale = rate;
        action.setEffectiveWeight(weight);
      }
    }
    this.idle?.setEffectiveWeight(idle);
  }
  apply(player: THREE.Object3D) {
    this.root ??= player.getObjectByName('root');
    if (this.root) {
      this.rootBase.copy(this.root.quaternion);
      this.root.rotateZ(this.lean);
    }
  }
  get weights() {
    return this.gait;
  }
}
