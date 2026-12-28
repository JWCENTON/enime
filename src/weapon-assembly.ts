import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { Progression } from './progression';
export function weaponModel(p: Progression, level: number) {
  if (p.projectileCount >= 3) return 'weapon-triple-pistol';
  if (p.projectileCount === 2) return 'weapon-dual-pistol';
  if (level >= 50 && p.weaponLevel >= 15) return 'weapon-plasma';
  if (level >= 35 && p.weaponLevel >= 12) return 'weapon-minigun';
  if (level >= 25 && p.weaponLevel >= 9) return 'weapon-railgun';
  if (level >= 15 && p.weaponLevel >= 7) return 'weapon-assault';
  if (level >= 8 && p.weaponLevel >= 5) return 'weapon-smg';
  return p.weaponLevel > 1 ? 'weapon-reinforced-pistol' : 'weapon-pistol';
}
export class WeaponAssemblySystem {
  private player?: THREE.Object3D;
  private model?: THREE.Object3D;
  private name = '';
  private sockets: THREE.Object3D[] = [];
  private recoil = 0;
  private flash = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.07, 1),
    new THREE.MeshBasicMaterial({ color: 0xbfffff }),
  );
  attach(player: THREE.Object3D) {
    this.player = player;
    this.model = undefined;
    this.name = '';
    this.sockets = [];
  }
  update(p: Progression, level: number, assets: Map<string, GLTF>, dt: number, fire: boolean) {
    if (!this.player) return;
    const name = weaponModel(p, level);
    if (name !== this.name) {
      const asset = assets.get(name);
      if (!asset) return;
      if (this.model) this.player.remove(this.model);
      this.model = asset.scene.clone(true);
      this.model.position.set(0, 0.98, 0.3);
      this.player.add(this.model);
      this.sockets = [];
      this.model.traverse((o) => {
        if (o.name.startsWith('muzzle-')) this.sockets.push(o);
      });
      this.sockets.sort((a, b) => a.name.localeCompare(b.name));
      this.name = name;
    }
    if (fire) this.recoil = 0.07;
    this.recoil = Math.max(0, this.recoil - dt * 0.3);
    if (this.model) this.model.position.z = 0.3 - this.recoil;
    if (this.sockets[0]) {
      this.sockets[0].add(this.flash);
      this.flash.visible = this.recoil > 0.045;
    }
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
