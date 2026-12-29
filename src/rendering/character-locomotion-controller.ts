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

/** Keep gait, firing and hit response on independent animation layers. */
export class CharacterLocomotionController {
  private run?: THREE.AnimationAction;
  private idle?: THREE.AnimationAction;
  private upper?: THREE.AnimationAction;
  private hit?: THREE.AnimationAction;
  private previous?: {
    x: number;
    z: number;
    lane: number;
    distance: number;
    hp: number;
    level: number;
  };
  private lean = 0;
  private root?: THREE.Object3D;
  private readonly legs = new Map<THREE.Object3D, THREE.Quaternion>();
  private strafe = 0;
  private readonly rootBase = new THREE.Quaternion();
  private hitTime = 0;
  attach(mixer: THREE.AnimationMixer, clips: readonly THREE.AnimationClip[]) {
    const run = clips.find((c) => c.name === 'Run'),
      idle = clips.find((c) => c.name === 'Idle'),
      shoot = clips.find((c) => c.name === 'Shoot'),
      hit = clips.find((c) => c.name === 'Hit');
    this.run = run ? mixer.clipAction(subset(run, 'RunningFire', true)).play() : undefined;
    this.idle = idle ? mixer.clipAction(subset(idle, 'Standing', true)).play() : undefined;
    this.upper = shoot ? mixer.clipAction(subset(shoot, 'Firing', false)).play() : undefined;
    this.hit = hit ? mixer.clipAction(subset(hit, 'Damage', false)) : undefined;
    this.hit?.setLoop(THREE.LoopOnce, 1);
    this.previous = undefined;
    this.root = undefined;
    this.legs.clear();
    this.strafe = 0;
    this.lean = 0;
    this.hitTime = 0;
  }
  beforeAnimation() {
    for (const [bone, rotation] of this.legs) bone.quaternion.copy(rotation);
    if (this.root) this.root.quaternion.copy(this.rootBase);
  }
  update(battle: GameplayView, player: THREE.Object3D, dt: number) {
    if (dt <= 0) return;

    const current = {
      ...battle.playerFoot,
      lane: battle.x,
      distance: battle.routeDistanceMeters,
      hp: battle.hp,
      level: battle.level,
    };
    const previous =
      this.previous?.level === current.level && this.previous.distance <= current.distance
        ? this.previous
        : current;
    this.previous = current;
    const speed = Math.hypot(current.x - previous.x, current.z - previous.z) / dt;
    const lateral = (current.lane - previous.lane) / dt;
    const weight = Math.min(1, speed / 0.8);
    if (this.run) {
      this.run.timeScale =
        Math.min(1.7, speed / 2.2) * (1 - Math.min(0.15, battle.progression.armorLevel * 0.015));
      this.run.setEffectiveWeight(weight);
    }
    this.idle?.setEffectiveWeight(1 - weight);
    if (current.hp < previous.hp && this.hit) {
      this.hit.reset().play();
      this.hitTime = this.hit.getClip().duration;
    }
    this.hitTime = Math.max(0, this.hitTime - dt);
    const impact = Math.min(1, this.hitTime * 5);
    this.hit?.setEffectiveWeight(impact);
    this.upper?.setEffectiveWeight(1 - impact);
    this.lean +=
      (Math.max(-0.16, Math.min(0.16, -lateral * 0.025)) - this.lean) * (1 - Math.exp(-dt * 12));
    // Body banking is presentation-only; the world-space weapon retains its own direction.
    this.root ??= player.getObjectByName('root');
    if (this.root) {
      this.rootBase.copy(this.root.quaternion);
      this.root.rotateZ(this.lean);
    }
    this.applyStrafe(player, lateral, dt);
  }
  private applyStrafe(player: THREE.Object3D, lateral: number, dt: number) {
    const phase = this.run ? (this.run.time / this.run.getClip().duration) * Math.PI * 2 : 0;
    const lateralWeight = THREE.MathUtils.clamp(-lateral / 3, -1, 1);
    this.strafe += (lateralWeight - this.strafe) * (1 - Math.exp(-dt * 10));
    // Rotate the animated thigh into alternating side steps; restore before the mixer advances.
    for (const [name, offset] of [
      ['thighL', 0],
      ['thighR', Math.PI],
    ] as const) {
      const bone = player.getObjectByName(name);
      if (!bone) continue;
      let base = this.legs.get(bone);
      if (!base) {
        base = new THREE.Quaternion();
        this.legs.set(bone, base);
      }
      base.copy(bone.quaternion);
      bone.rotateZ(this.strafe * (0.18 + 0.32 * Math.sin(phase + offset)));
    }
  }
}
