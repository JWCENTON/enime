import * as THREE from 'three';
type Blocked = (x: number, y: number, z: number, radius: number) => boolean;
const MAXIMUM_LIFT = 18;
const LIFT_STEP = 0.5;
const RECOVERY_DELAY = 0.25;
const RECOVERY_RATE = 3;
/** Persist safe clearance across frames; only an actual obstruction can force an immediate correction. */
export class CameraClearance {
  private lift = 0;
  private recoveryDelay = 0;
  private readonly point = new THREE.Vector3();
  get offset() {
    return this.lift;
  }
  reset() {
    this.lift = 0;
    this.recoveryDelay = 0;
  }
  update(dt: number, blocked: (lift: number) => boolean) {
    const prior = this.lift;
    if (blocked(prior)) {
      this.recoveryDelay = RECOVERY_DELAY;
      for (let candidate = prior + LIFT_STEP; candidate <= MAXIMUM_LIFT; candidate += LIFT_STEP) {
        if (!blocked(candidate)) {
          this.lift = candidate;
          return { offset: this.lift, reason: 'obstacle-acquire' };
        }
      }
      this.lift = MAXIMUM_LIFT;
      return { offset: this.lift, reason: 'obstacle-limit' };
    }
    this.recoveryDelay = Math.max(0, this.recoveryDelay - dt);
    if (prior > 0 && this.recoveryDelay === 0) {
      const candidate = prior * Math.exp(-dt * RECOVERY_RATE);
      if (!blocked(candidate)) {
        this.lift = candidate < 0.001 ? 0 : candidate;
        return { offset: this.lift, reason: 'obstacle-recover' };
      }
      this.recoveryDelay = RECOVERY_DELAY;
    }
    return { offset: this.lift, reason: prior > 0 ? 'obstacle-hold' : undefined };
  }
  viewBlocked(camera: THREE.Vector3, center: THREE.Vector3, blocked: Blocked) {
    if (blocked(camera.x, camera.y, camera.z, 0.35)) return true;
    for (let i = 1; i < 12; i++) {
      this.point.lerpVectors(camera, center, i / 12);
      if (blocked(this.point.x, this.point.y, this.point.z, 0.12)) return true;
    }
    return false;
  }
}
