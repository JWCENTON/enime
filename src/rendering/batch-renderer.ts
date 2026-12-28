import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { WorldSpace } from '../world/world-space.ts';
import type { Vec } from '../steering.ts';

export interface RenderInstance extends Vec {
  scale: number;
  angle?: number;
  bank?: number;
  animationPhase?: number;
}

/** Owns merged GPU geometry; asset materials are borrowed from the asset repository. */
export class BatchRenderer {
  private readonly meshes = new Map<string, THREE.InstancedMesh[]>();
  private readonly hoverFrames = new Map<string, readonly { height: number; bank: number }[]>();
  private readonly dummy = new THREE.Object3D();
  private readonly scene: THREE.Scene;
  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }
  add(name: string, asset: GLTF, capacity: number) {
    this.sampleHover(name, asset);
    asset.scene.updateMatrixWorld(true);
    const groups = new Map<THREE.Material, THREE.BufferGeometry[]>();
    asset.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || Array.isArray(o.material)) return;
      const geometry = o.geometry.clone();
      geometry.applyMatrix4(o.matrixWorld);
      const normalized = geometry.index ? geometry.toNonIndexed() : geometry;
      if (normalized !== geometry) geometry.dispose();
      const group = groups.get(o.material) ?? [];
      group.push(normalized);
      groups.set(o.material, group);
    });
    const meshes: THREE.InstancedMesh[] = [];
    for (const [material, geometries] of groups) {
      const geometry = mergeGeometries(geometries, false);
      geometries.forEach((g) => g.dispose());
      if (!geometry) continue;
      const mesh = new THREE.InstancedMesh(geometry, material, capacity);
      mesh.count = 0;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      meshes.push(mesh);
    }
    this.meshes.set(name, meshes);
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
    const angle = world.route.frame(distance).angle;
    const animation = this.hoverFrames.get(name);
    for (const mesh of this.meshes.get(name) ?? []) {
      mesh.count = Math.min(items.length, mesh.instanceMatrix.count);
      for (let i = 0; i < mesh.count; i++) {
        const item = items[i],
          point = world.toView(distance, item);
        const frame = animation?.[Math.floor((item.animationPhase ?? 0) * 32) % 32];
        this.dummy.position.set(point.x, point.y + (frame?.height ?? 0) * item.scale, point.z);
        this.dummy.scale.setScalar(item.scale);
        this.dummy.rotation.set(
          0,
          (item.angle ?? 0) + angle,
          (item.bank ?? 0) + (frame?.bank ?? 0),
        );
        this.dummy.updateMatrix();
        mesh.setMatrixAt(i, this.dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  dispose() {
    for (const meshes of this.meshes.values())
      for (const mesh of meshes) {
        this.scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.dispose();
      }
    this.meshes.clear();
    this.hoverFrames.clear();
  }
}
