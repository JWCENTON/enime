import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { WorldSpace } from '../world/world-space.ts';
import type { Vec } from '../steering.ts';
import { guardianLightMaterial, updateGuardianFlash } from './guardian-light-material';

export interface RenderInstance extends Vec {
  scale: number;
  angle?: number;
  bank?: number;
  animationPhase?: number;
  guardianFlash?: boolean;
}

/** Owns merged GPU geometry; asset materials are borrowed from the asset repository. */
export class BatchRenderer {
  private readonly meshes = new Map<string, THREE.InstancedMesh[]>();
  private readonly hoverFrames = new Map<string, readonly { height: number; bank: number }[]>();
  private readonly rotors = new Map<
    string,
    { mesh: THREE.InstancedMesh; pivot: THREE.Vector3 }[]
  >();
  private readonly rotorLocal = new THREE.Matrix4();
  private readonly rotorWorld = new THREE.Matrix4();
  private readonly dummy = new THREE.Object3D();
  private readonly scene: THREE.Scene;
  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }
  add(name: string, asset: GLTF, capacity: number) {
    this.sampleHover(name, asset);
    asset.scene.updateMatrixWorld(true);
    const rotors: { mesh: THREE.InstancedMesh; pivot: THREE.Vector3 }[] = [];
    const groups = new Map<
      string,
      { material: THREE.Material; geometries: THREE.BufferGeometry[] }
    >();
    asset.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || Array.isArray(o.material)) return;
      const geometry = o.geometry.clone();
      geometry.applyMatrix4(o.matrixWorld);
      if (o.name.startsWith('Rotor_')) {
        const pivot = o.getWorldPosition(new THREE.Vector3());
        geometry.translate(-pivot.x, -pivot.y, -pivot.z);
        const mesh = new THREE.InstancedMesh(geometry, o.material, capacity);
        mesh.count = 0;
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.scene.add(mesh);
        rotors.push({ mesh, pivot });
        return;
      }
      const normalized = geometry.index ? geometry.toNonIndexed() : geometry;
      if (normalized !== geometry) geometry.dispose();
      const key = o.material.uuid + Object.keys(normalized.attributes).sort().join(',');
      const group = groups.get(key) ?? {
        material: o.material,
        geometries: [] as THREE.BufferGeometry[],
      };
      group.geometries.push(normalized);
      groups.set(key, group);
    });
    const meshes: THREE.InstancedMesh[] = [];
    for (const { material, geometries } of groups.values()) {
      const geometry = mergeGeometries(geometries, false);
      geometries.forEach((g) => g.dispose());
      if (!geometry) continue;
      const mesh = new THREE.InstancedMesh(
        geometry,
        guardianLightMaterial(name, material, geometry, capacity),
        capacity,
      );
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      meshes.push(mesh);
    }
    this.meshes.set(name, meshes);
    this.rotors.set(name, rotors);
  }
  private sampleHover(name: string, asset: GLTF) {
    const clip = asset.animations.find((a) => a.name === 'Hover');
    if (!clip) return;
    const model = asset.scene.clone(true);
    const root = model.children[0];
    if (!root) return;
    const mixer = new THREE.AnimationMixer(model);
    mixer.clipAction(clip).play();
    const frames = Array.from({ length: 32 }, (_, i) => {
      mixer.setTime((clip.duration * i) / 32);
      return { height: root.position.y, bank: root.rotation.z };
    });
    mixer.stopAllAction();
    mixer.uncacheRoot(model);
    this.hoverFrames.set(name, frames);
  }
  draw(name: string, items: readonly RenderInstance[], world: WorldSpace, distance: number) {
    const meshes = this.meshes.get(name);
    if (!meshes?.length) return;
    const count = Math.min(items.length, meshes[0].instanceMatrix.count);
    const rotors = this.rotors.get(name) ?? [];
    for (const mesh of meshes) mesh.count = count;
    for (const { mesh } of rotors) mesh.count = count;
    if (!count) return;
    const angle = world.route.viewAngle(distance);
    const animation = this.hoverFrames.get(name);
    // Every material batch shares the same world transform for a given instance.
    for (let i = 0; i < count; i++) {
      const item = items[i];
      const frame = animation?.[Math.floor((item.animationPhase ?? 0) * 32) % 32];
      this.updateTransform(item, world.toView(distance, item), angle, frame);
      for (const mesh of meshes) mesh.setMatrixAt(i, this.dummy.matrix);
      for (const { mesh, pivot } of rotors) {
        this.rotorLocal.makeRotationY((item.animationPhase ?? 0) * Math.PI * 30).setPosition(pivot);
        this.rotorWorld.multiplyMatrices(this.dummy.matrix, this.rotorLocal);
        mesh.setMatrixAt(i, this.rotorWorld);
      }
    }
    for (const { mesh } of rotors) {
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, count * 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
    for (const mesh of meshes) {
      updateGuardianFlash(mesh, items, count);
      // Upload only the matrices that will actually be rendered.
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, count * 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  private updateTransform(
    item: RenderInstance,
    point: Vec,
    angle: number,
    frame?: { height: number; bank: number },
  ) {
    this.dummy.position.set(point.x, point.y + (frame?.height ?? 0) * item.scale, point.z);
    this.dummy.scale.setScalar(item.scale);
    this.dummy.rotation.set(0, (item.angle ?? 0) + angle, (item.bank ?? 0) + (frame?.bank ?? 0));
    this.dummy.updateMatrix();
  }
  dispose() {
    for (const meshes of this.meshes.values())
      for (const mesh of meshes) {
        this.scene.remove(mesh);
        if (mesh.geometry.hasAttribute('guardianFlash') && !Array.isArray(mesh.material))
          mesh.material.dispose();
        mesh.geometry.dispose();
        mesh.dispose();
      }
    for (const rotors of this.rotors.values())
      for (const { mesh } of rotors) {
        this.scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.dispose();
      }
    this.rotors.clear();
    this.meshes.clear();
    this.hoverFrames.clear();
  }
}
