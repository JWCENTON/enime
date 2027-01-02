import { guardianLights, lightPosition } from '../config/guardian-lights';
import * as THREE from 'three';
import type { GameplayView } from './gameplay-view';
import beamUrl from '../../assets/textures/stage1-v0982/beam.webp?url';
import flareUrl from '../../assets/textures/stage1-v0982/flare.webp?url';
import { iskraAnchor } from '../config/iskra';

/** Shared, depth-tested presentation of the authoritative locked laser segment. */
export class LaserRenderer {
  private readonly viewer = new THREE.Vector3(0, 0.7, 0.7);
  private readonly widthAxis = new THREE.Vector3();
  private readonly normal = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();
  private readonly segmentStart = new THREE.Vector3();
  private readonly endpoint = new THREE.Vector3();
  private readonly from = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();
  private readonly transform = new THREE.Object3D();
  private readonly geometry = new THREE.PlaneGeometry(1, 1);
  private readonly loader = new THREE.TextureLoader();
  private readonly beam = this.loader.load(beamUrl);
  private readonly flare = this.loader.load(flareUrl);
  private readonly warning = this.batch(0xffbb60, 0.8, this.beam, 192);
  private readonly pulse = this.batch(0xff5b24, 0.9, this.beam, 32);
  private readonly core = this.batch(0xfffde0, 1, this.beam, 32);
  private readonly glows = this.batch(0xff933b, 0.9, this.flare, 64);
  private readonly hitLights = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xff0710, toneMapped: false }),
    guardianLights.length,
  );
  constructor(scene: THREE.Scene) {
    this.hitLights.count = 0;
    this.hitLights.frustumCulled = false;
    scene.add(this.hitLights);
    scene.add(this.warning, this.pulse, this.core, this.glows);
  }
  private batch(color: number, opacity: number, map: THREE.Texture, count: number) {
    const material = new THREE.MeshBasicMaterial({
      color,
      map,
      opacity,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.InstancedMesh(this.geometry, material, count);
    mesh.count = 0;
    mesh.frustumCulled = false;
    return mesh;
  }
  private segment(
    mesh: THREE.InstancedMesh,
    start: THREE.Vector3,
    direction: THREE.Vector3,
    length: number,
    thickness: number,
  ) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    this.transform.position.copy(start).addScaledVector(direction, length / 2);
    this.widthAxis.crossVectors(this.viewer, direction).normalize();
    if (this.widthAxis.lengthSq() < 0.001) this.widthAxis.set(1, 0, 0);
    this.normal.crossVectors(direction, this.widthAxis).normalize();
    this.basis.makeBasis(direction, this.widthAxis, this.normal);
    this.transform.quaternion.setFromRotationMatrix(this.basis);
    this.transform.scale.set(length, thickness, 1);
    this.transform.updateMatrix();
    mesh.setMatrixAt(mesh.count++, this.transform.matrix);
  }
  private glow(point: THREE.Vector3, size: number) {
    if (this.glows.count >= this.glows.instanceMatrix.count) return;
    this.transform.position.copy(point);
    this.transform.rotation.set(0, 0, 0);
    this.transform.scale.set(size, size, 1);
    this.transform.updateMatrix();
    this.glows.setMatrixAt(this.glows.count++, this.transform.matrix);
  }
  private flashLights(
    battle: GameplayView,
    origin: { x: number; y: number; z: number },
    yaw: number,
    hover = 0,
  ) {
    if (this.hitLights.count) return;
    for (const light of guardianLights) {
      const center = lightPosition(origin, yaw, light);
      const point = battle.world.toView(battle.routeDistanceMeters, center);
      this.transform.position.set(point.x, point.y + hover, point.z);
      this.transform.rotation.set(
        0,
        yaw + battle.world.route.viewAngle(battle.routeDistanceMeters),
        0,
      );
      if (light.id === 'eye') this.transform.scale.setScalar(light.radius * 1.12);
      else this.transform.scale.set(light.radius * 1.16, 0.062, 0.073);
      this.transform.updateMatrix();
      this.hitLights.setMatrixAt(this.hitLights.count++, this.transform.matrix);
    }
    this.hitLights.instanceMatrix.needsUpdate = true;
  }
  private positionGlow(battle: GameplayView, threat: GameplayView['threats'][number]) {
    if (battle.level !== 1 || threat.arrivalRemaining) return;
    if (threat.bossPart === 'guardian' && (threat.guardianFlashUntil ?? 0) > threat.age) {
      return;
    }
    const eye = iskraAnchor(threat, threat.headingYaw ?? 0, threat.kind === 'heavy', 'Eye');
    const p = battle.world.toView(battle.routeDistanceMeters, eye);
    this.glow(
      this.endpoint.set(p.x, p.y, p.z),
      threat.laser?.phase === 'WARNING' ? 0.26 + 0.1 * Math.sin(threat.age * 18) : 0.15,
    );
  }
  update(battle: GameplayView, finishingHit = false) {
    this.hitLights.count = 0;
    for (const mesh of [this.warning, this.pulse, this.core, this.glows]) mesh.count = 0;
    if (battle.completed && battle.guardianDefeat) {
      this.finalFlash(battle, finishingHit);
      return;
    }
    for (const threat of battle.threats) {
      const laser = threat.laser;
      if (threat.hp <= 0 || threat.resolution) continue;
      this.positionGlow(battle, threat);
      if (!laser) continue;
      const a = battle.world.toView(battle.routeDistanceMeters, laser.origin),
        b = battle.world.toView(battle.routeDistanceMeters, laser.target);
      this.from.set(a.x, a.y, a.z);
      this.direction.set(b.x - a.x, b.y - a.y, b.z - a.z);
      const length = this.direction.length();
      if (length < 0.01) continue;
      this.direction.normalize();
      if (laser.phase === 'WARNING') {
        const offset = ((threat.age * 3) % 1) * 0.45;
        for (let d = offset; d < length && this.warning.count < 192; d += 0.85) {
          const start = this.segmentStart.copy(this.from).addScaledVector(this.direction, d);
          this.segment(this.warning, start, this.direction, Math.min(0.42, length - d), 0.065);
        }
        this.glow(this.from, 0.25 + 0.32 * (1 - Math.min(1, laser.until - threat.age)));
      } else {
        const fade = laser.phase === 'FADE' ? Math.max(0, (laser.until - threat.age) / 0.16) : 1;
        this.segment(this.pulse, this.from, this.direction, length, 0.58 * fade);
        this.segment(this.core, this.from, this.direction, length, 0.12 * fade);
        this.glow(this.from, 0.8 * fade);
        this.glow(this.endpoint.set(b.x, b.y, b.z), 0.5 * fade);
      }
    }
    this.scenicSalvo(battle);
    for (const mesh of [this.warning, this.pulse, this.core, this.glows])
      mesh.instanceMatrix.needsUpdate = true;
  }
  private finalFlash(battle: GameplayView, finishingHit: boolean) {
    const dead = battle.guardianDefeat;
    if (dead && finishingHit && battle.level === 1)
      this.flashLights(battle, dead, Math.atan2(dead.eye.x - dead.x, dead.eye.z - dead.z));
  }
  private scenicSalvo(battle: GameplayView) {
    const event = battle.environmentEvents.find(
      (e) => e.phase === 'TELEGRAPH' && e.elapsed < (e.salvoSeconds ?? 0),
    );
    if (!event) return;
    const b = battle.world.toView(battle.routeDistanceMeters, event.origin);
    for (const drone of battle.threats) {
      if (!drone.environmentFlight || drone.hp <= 0) continue;
      const yaw = Math.atan2(event.origin.x - drone.x, event.origin.z - drone.z);
      const origin = iskraAnchor(drone, yaw, false, 'Laser_C');
      const a = battle.world.toView(battle.routeDistanceMeters, origin);
      this.from.set(a.x, a.y, a.z);
      this.direction.set(b.x - a.x, b.y - a.y, b.z - a.z);
      const length = this.direction.length();
      if (length < 0.01) continue;
      this.direction.normalize();
      this.segment(this.pulse, this.from, this.direction, length, 0.28);
      this.segment(this.core, this.from, this.direction, length, 0.065);
      this.glow(this.from, 0.4);
    }
  }
  dispose() {
    this.hitLights.removeFromParent();
    this.hitLights.material.dispose();
    this.hitLights.geometry.dispose();
    this.hitLights.dispose();
    for (const mesh of [this.warning, this.pulse, this.core, this.glows]) {
      mesh.removeFromParent();
      mesh.material.dispose();
      mesh.dispose();
    }
    this.geometry.dispose();
    this.beam.dispose();
    this.flare.dispose();
  }
}
