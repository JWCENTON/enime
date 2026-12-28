import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
interface Module {
  level: number;
  node: THREE.Object3D;
  home: THREE.Vector3;
  rotation: THREE.Quaternion;
  offset: THREE.Vector3;
}
export class ArmorAssembly {
  private modules: Module[] = [];
  private level = 0;
  private elapsed = 1;
  private weapon: THREE.Group | undefined;
  attach(player: THREE.Object3D, kit: GLTF | undefined) {
    this.modules = [];
    this.level = 0;
    this.elapsed = 1;
    if (!kit) return;
    const source = kit.scene.clone(true);
    source.updateMatrixWorld(true);
    player.updateMatrixWorld(true);
    const inverseRoot = new THREE.Matrix4().copy(player.matrixWorld).invert();
    source.traverse((node) => {
      const match = /^A(\d{2})_([^_]+)_/.exec(node.name);
      if (!match || !(node instanceof THREE.Mesh)) return;
      const bone = player.getObjectByName(match[2]);
      if (!bone) return;
      const part = node.clone();
      const boneLocal = new THREE.Matrix4().multiplyMatrices(inverseRoot, bone.matrixWorld);
      const local = new THREE.Matrix4().copy(boneLocal).invert().multiply(node.matrixWorld);
      local.decompose(part.position, part.quaternion, part.scale);
      bone.add(part);
      part.visible = false;
      this.modules.push({
        level: Number(match[1]),
        node: part,
        home: part.position.clone(),
        rotation: part.quaternion.clone(),
        offset: new THREE.Vector3(
          Math.sin(this.modules.length * 2) * 0.7,
          0.45,
          Math.cos(this.modules.length * 2) * 0.7,
        ),
      });
    });
    const spine = player.getObjectByName('spine');
    if (!spine) return;
    this.weapon = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({
        color: 0x263e50,
        metalness: 0.75,
        roughness: 0.3,
      }),
      glow = new THREE.MeshStandardMaterial({
        color: 0x5beaff,
        emissive: 0x36c6ff,
        emissiveIntensity: 2,
      });
    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.35, 4, 8), metal);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(side * 0.24, 0.03, -0.35);
      this.weapon.add(pod);
      const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8), glow);
      emitter.rotation.x = Math.PI / 2;
      emitter.position.set(side * 0.24, 0.03, -0.58);
      this.weapon.add(emitter);
    }
    player.add(this.weapon);
    this.weapon.position.set(0, 1.05, 0);
    this.weapon.visible = false;
  }
  update(level: number, projectileCount: number, dt: number) {
    const value = Math.max(0, Math.min(10, level));
    if (value !== this.level) {
      this.level = value;
      this.elapsed = 0;
    } else this.elapsed = Math.min(1, this.elapsed + dt / 0.85);
    for (const m of this.modules) {
      m.node.visible = m.level <= value;
      if (!m.node.visible) continue;
      const t = m.level === value ? this.elapsed : 1,
        smooth = t * t * (3 - 2 * t);
      m.node.position.copy(m.home).addScaledVector(m.offset, 1 - smooth);
      m.node.quaternion
        .copy(m.rotation)
        .multiply(
          new THREE.Quaternion().setFromAxisAngle(
            new THREE.Vector3(0, 1, 0),
            (1 - smooth) * Math.PI * 2,
          ),
        );
    }
    if (this.weapon) this.weapon.visible = projectileCount > 1;
  }
  get ready() {
    return this.elapsed >= 1;
  }
  get visibleCount() {
    return this.modules.filter((m) => m.node.visible).length;
  }
}
