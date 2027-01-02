import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
interface Module {
  level: number;
  avenueOnly?: boolean;
  node: THREE.Object3D;
  home: THREE.Vector3;
  avenueHome: THREE.Vector3;
  scale: THREE.Vector3;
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
        avenueHome: this.avenueHome(node, boneLocal, part.position),
        scale: part.scale.clone(),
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
    this.attachAvenueV(source, spine, inverseRoot);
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
  private avenueHome(node: THREE.Object3D, bone: THREE.Matrix4, home: THREE.Vector3) {
    if (!node.name.includes('backplate')) return home.clone();
    const inverse = bone.clone().invert();
    const shift = new THREE.Vector3(0, 0.18, -0.025).applyMatrix4(inverse);
    shift.sub(new THREE.Vector3().applyMatrix4(inverse));
    return home.clone().add(shift);
  }
  private attachAvenueV(source: THREE.Object3D, spine: THREE.Object3D, inverseRoot: THREE.Matrix4) {
    const back = source.getObjectByName('A01_spine_backplate');
    const shoulder = source.getObjectByName('A02_upperL_pauldron');
    if (!(back instanceof THREE.Mesh) || !(shoulder instanceof THREE.Mesh)) return;
    const inverseBone = new THREE.Matrix4()
      .multiplyMatrices(inverseRoot, spine.matrixWorld)
      .invert();
    for (const side of [-1, 1]) {
      const plate = new THREE.Mesh(back.geometry, shoulder.material);
      plate.name = `Aleja_Back_V_${side}`;
      const pose = new THREE.Matrix4().compose(
        new THREE.Vector3(side * 0.095, 1.37, -0.37),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -side * 0.49),
        new THREE.Vector3(0.26, 0.48, 0.4),
      );
      inverseBone.clone().multiply(pose).decompose(plate.position, plate.quaternion, plate.scale);
      spine.add(plate);
      plate.visible = false;
      this.modules.push({
        level: 2,
        avenueOnly: true,
        node: plate,
        home: plate.position.clone(),
        avenueHome: plate.position.clone(),
        scale: plate.scale.clone(),
        rotation: plate.quaternion.clone(),
        offset: new THREE.Vector3(side * 0.4, 0.3, -0.25),
      });
    }
  }
  update(level: number, projectileCount: number, dt: number, avenue = false) {
    const value = Math.max(0, Math.min(10, level));
    if (value !== this.level) {
      this.level = value;
      this.elapsed = 0;
    } else this.elapsed = Math.min(1, this.elapsed + dt / 0.85);
    for (const m of this.modules) {
      m.node.visible = m.level <= value && (!m.avenueOnly || avenue);
      if (!m.node.visible) continue;
      const t = m.level === value ? this.elapsed : 1,
        smooth = t * t * (3 - 2 * t);
      m.node.position.copy(avenue ? m.avenueHome : m.home).addScaledVector(m.offset, 1 - smooth);
      m.node.scale.copy(m.scale).multiplyScalar(avenue && m.level === 2 ? 0.84 : 1);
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
