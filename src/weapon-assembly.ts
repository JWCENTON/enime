import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { ProgressionView } from './progression';
import { weaponModel, weaponMount } from './config/weapons';
export { weaponModel };
export class WeaponAssemblySystem {
  private player?: THREE.Object3D;
  private model?: THREE.Object3D;
  private name = '';
  private sockets: THREE.Object3D[] = [];
  private recoil = 0;
  private pilot: 'kai' | 'nova' = 'kai';
  private flash = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.07, 1),
    new THREE.MeshBasicMaterial({ color: 0xbfffff }),
  );
  private readonly flashes = [this.flash, this.flash.clone(), this.flash.clone()];
  attach(player: THREE.Object3D, pilot: 'kai' | 'nova' = 'kai') {
    this.pilot = pilot;
    this.player = player;
    this.model = undefined;
    this.name = '';
    this.sockets = [];
  }
  update(p: ProgressionView, level: number, assets: Map<string, GLTF>, dt: number, fire: boolean) {
    if (!this.player) return;
    this.select(p, level, assets);
    if (fire) this.recoil = 0.07;
    this.recoil = Math.max(0, this.recoil - dt * 0.3);
    if (this.model && this.model.parent === this.player)
      this.model.position.z = weaponMount.forward - this.recoil;
    this.updateFlashes(level);
  }
  private select(p: ProgressionView, level: number, assets: Map<string, GLTF>) {
    if (!this.player) return;
    const model = weaponModel(p, level);
    const nova = 'aleja-nova-' + model;
    const variant = this.pilot === 'nova' && assets.has(nova) ? nova : 'aleja-' + model;
    const name = level === 2 && assets.has(variant) ? variant : model;
    if (name === this.name) return;
    const asset = assets.get(name);
    if (!asset) return;
    if (this.model) this.model.removeFromParent();
    this.model = asset.scene.clone(true);
    this.model.position.set(0, weaponMount.height, weaponMount.forward);
    const grip = this.player.getObjectByName('Grip_R');
    if (grip) {
      this.model.rotation.x = Math.PI / 2;
      const local = this.model.getObjectByName('Grip')?.position.clone() ?? new THREE.Vector3();
      this.model.position.copy(local.applyQuaternion(this.model.quaternion).negate());
      grip.add(this.model);
    } else this.player.add(this.model);
    this.sockets = [];
    this.model.traverse((o) => {
      if (o.name.startsWith('muzzle-')) this.sockets.push(o);
    });
    this.sockets.sort((a, b) => a.name.localeCompare(b.name));
    this.name = name;
  }
  private updateFlashes(level: number) {
    this.flash.material.color.setHex(level === 2 && this.pilot === 'nova' ? 0xd28aff : 0xbfffff);
    const count = level === 2 ? this.sockets.length : 1;
    for (let i = 0; i < this.flashes.length; i++) {
      const flash = this.flashes[i],
        socket = this.sockets[i];
      flash.visible = !!socket && i < count && this.recoil > 0.045;
      if (socket && i < count && flash.parent !== socket) socket.add(flash);
      flash.scale.setScalar(level === 2 && count > 1 ? 0.42 : 1);
    }
  }
  aim(direction: { x: number; y: number; z: number }, rootYaw = Math.PI) {
    if (!this.model || this.model.parent !== this.player) return;
    const yaw = Math.atan2(
      Math.sin(Math.atan2(direction.x, direction.z) - rootYaw),
      Math.cos(Math.atan2(direction.x, direction.z) - rootYaw),
    );
    const pitch = -Math.atan2(direction.y, Math.hypot(direction.x, direction.z));
    this.model.rotation.set(pitch, yaw, 0, 'YXZ');
    const torso = this.player?.getObjectByName('spine');
    if (torso) torso.rotation.y = yaw * 0.45;
  }
  offsets() {
    if (!this.player) return [];
    this.player.updateMatrixWorld(true);
    const root = new THREE.Vector3();
    this.player.getWorldPosition(root);
    return this.sockets.map((s) => {
      const p = s.getWorldPosition(new THREE.Vector3()).sub(root);
      return { x: p.x, y: p.y, z: p.z };
    });
  }
  get current() {
    return this.name;
  }
}
