import type { GameplayView } from './gameplay-view.ts';
import * as THREE from 'three';
import { landmarkFraming } from './landmark-framing';

export class CameraController {
  readonly camera = new THREE.PerspectiveCamera(54, 1, 0.1, 180);
  private readonly target = new THREE.Vector3();
  private readonly bounds = new THREE.Box3();
  private readonly sightPoint = new THREE.Vector3();
  private readonly playerCenter = new THREE.Vector3();
  private readonly corner = new THREE.Vector3();
  private frameCounter = 0;
  private readonly localBounds = new THREE.Box3();
  private previousModel?: THREE.Object3D;
  resize(width: number, height: number) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
  preview() {
    this.camera.position.set(0, 3.8, 8.5);
    this.camera.lookAt(0, 1.8, 0);
    this.camera.updateMatrixWorld();
  }
  intro(progress: number) {
    this.camera.position.set(
      -80 * (1 - progress),
      85 * (1 - progress) + 16,
      45 * (1 - progress) + 13,
    );
    this.camera.lookAt(
      -48 * (1 - progress),
      8 * (1 - progress),
      -95 * (1 - progress) - 8 * progress,
    );
    this.camera.updateMatrixWorld();
  }
  prepare(battle: GameplayView) {
    const camera = this.camera,
      size = battle.physicalHeight / 1.7,
      factor = Math.max(1, 0.48 / camera.aspect);
    const cue = landmarkFraming(battle);
    const far = Math.max(300, size * 90),
      fov = Math.min(80, 58 + Math.log2(size) * 2 + (cue?.weight ?? 0) * 18);
    if (camera.far !== far || camera.fov !== fov) {
      camera.far = far;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const foot = battle.world.toView(battle.routeDistanceMeters, battle.playerFoot);
    const ahead = battle.world.toView(
      battle.routeDistanceMeters,
      battle.world.at(battle.routeDistanceMeters + 14.5),
    );
    camera.position.set(
      battle.x * 0.6,
      10 * factor + foot.y + size * 0.7,
      10 * factor + size * 1.7,
    );
    this.target.set(
      Math.max(-2, Math.min(2, ahead.x * 0.35)) + battle.x * 0.6,
      foot.y,
      Math.min(-8, ahead.z * 0.85 - 6),
    );
    if (cue) {
      this.camera.position.x += cue.point.x * 0.42 * cue.weight;
      this.camera.position.y += 9 * cue.weight;
      this.camera.position.z += 16 * cue.weight;
      this.target.x += cue.point.x * 0.4 * cue.weight;
      this.target.z += (Math.min(0, cue.point.z) - this.target.z) * 0.4 * cue.weight;
    }
    this.look();
  }
  private look() {
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld();
  }
  fit(
    battle: GameplayView,
    player: THREE.Object3D | undefined,
    blocked: (x: number, y: number, z: number, r: number) => boolean,
  ) {
    if (!player) return 0;
    if (this.previousModel !== player || this.frameCounter++ % 6 === 0) {
      this.previousModel = player;
      this.localBounds.setFromObject(player);
      this.localBounds.translate(player.position.clone().negate());
    }
    this.bounds.copy(this.localBounds).translate(player.position);
    let occupancy = 0;
    const maximum = battle.progression.armorLevel ? 0.14 : 0.12;
    const minimum = landmarkFraming(battle) ? 0 : 0.09;
    for (let n = 0; n < 5; n++) {
      occupancy = this.measure();
      if (occupancy <= maximum && occupancy >= minimum) break;
      const factor = occupancy > maximum ? 1.18 : 0.88;
      this.camera.position.y = this.target.y + (this.camera.position.y - this.target.y) * factor;
      this.camera.position.z *= factor;
      this.look();
    }
    this.bounds.getCenter(this.playerCenter);
    // A clear camera location is insufficient if a wall crosses the view of the pilot.
    for (let n = 0; n < 12 && this.viewBlocked(blocked); n++) {
      this.camera.position.y += 1.5;
      this.camera.position.z *= 0.94;
      this.look();
    }
    return this.measure();
  }
  private viewBlocked(blocked: (x: number, y: number, z: number, r: number) => boolean) {
    const camera = this.camera.position;
    if (blocked(camera.x, camera.y, camera.z, 0.35)) return true;
    for (let i = 1; i < 12; i++) {
      this.sightPoint.lerpVectors(camera, this.playerCenter, i / 12);
      if (blocked(this.sightPoint.x, this.sightPoint.y, this.sightPoint.z, 0.12)) return true;
    }
    return false;
  }
  private measure() {
    let low = 1,
      high = -1;
    for (const x of [this.bounds.min.x, this.bounds.max.x])
      for (const y of [this.bounds.min.y, this.bounds.max.y])
        for (const z of [this.bounds.min.z, this.bounds.max.z]) {
          this.corner.set(x, y, z).project(this.camera);
          low = Math.min(low, this.corner.y);
          high = Math.max(high, this.corner.y);
        }
    return (high - low) / 2;
  }
}
