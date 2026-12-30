import * as THREE from 'three';
import atlas from '../../assets/environment/golden-hour/atlas.json';
import textureUrl from '../../assets/environment/golden-hour/fx06.png?url';
import { PilotShieldPresentation } from './pilot-shield-presentation';
import type { GameplayView } from './gameplay-view';
type Frame = keyof typeof atlas.frames | 'eye';

/** Bounded atlas quads, driven exclusively by simulation state. */
export class GoldenCombatEffects {
  private readonly texture = new THREE.TextureLoader().load(textureUrl);
  private readonly sprites = new Map<Frame, THREE.InstancedMesh>();
  private readonly pose = new THREE.Object3D();
  private readonly shield: PilotShieldPresentation;
  constructor(private readonly scene: THREE.Scene) {
    this.shield = new PilotShieldPresentation(scene);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    for (const frame of ['block', 'gain', 'spark', 'eye', 'fall'] as const) this.add(frame);
  }
  private add(frame: Frame) {
    const [x, y, w, h] = atlas.frames[frame === 'eye' ? 'spark' : frame];
    const geometry = new THREE.PlaneGeometry(1, 1);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (x + uv.getX(i) * w) / atlas.width, 1 - (y + h - uv.getY(i) * h) / atlas.height);
    const mesh = new THREE.InstancedMesh(
      geometry,
      new THREE.MeshBasicMaterial({
        map: this.texture,
        color: frame === 'eye' ? 0xff2828 : 0xffffff,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      32,
    );
    mesh.count = 0;
    mesh.frustumCulled = false;
    this.sprites.set(frame, mesh);
    this.scene.add(mesh);
  }
  update(battle: GameplayView, camera: THREE.Camera) {
    for (const mesh of this.sprites.values()) mesh.count = 0;
    this.shield.update(battle);
    if (battle.level !== 1 || battle.completed) return;
    const put = (frame: Frame, point: { x: number; y: number; z: number }, size: number) => {
      const mesh = this.sprites.get(frame);
      if (!mesh || mesh.count >= 32) return;
      const p = battle.world.toView(battle.routeDistanceMeters, point);
      this.pose.position.set(p.x, p.y, p.z);
      this.pose.quaternion.copy(camera.quaternion);
      this.pose.scale.set(size, size, 1);
      this.pose.updateMatrix();
      mesh.setMatrixAt(mesh.count++, this.pose.matrix);
    };

    for (const burst of battle.bursts) {
      if (burst.kind === 'shield-block') put('block', burst, 2.4);
      if (burst.kind === 'guardian-eye' && burst.age < 0.1) put('eye', burst, 0.44);
      if (burst.kind === 'guardian-armor' && burst.age < 0.08) put('spark', burst, 0.32);
      if (burst.kind === 'reward') put('gain', battle.playerCenter, 1.8);
    }
    for (const t of battle.threats)
      if (t.arrivalRemaining) put('fall', { ...t, y: t.y + (12 * t.arrivalRemaining) / 0.75 }, 0.7);
    for (const mesh of this.sprites.values()) mesh.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    this.shield.dispose();
    for (const mesh of this.sprites.values()) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      mesh.dispose();
    }
    this.texture.dispose();
  }
}
