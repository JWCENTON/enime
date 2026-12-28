import * as THREE from 'three';
import type { GameplayView } from './gameplay-view.ts';

const variants = {
  flanker: { geometry: () => new THREE.ConeGeometry(0.25, 0.9, 4), color: 0x4af0dd, offset: 0.52 },
  kamikaze: { geometry: () => new THREE.OctahedronGeometry(0.3), color: 0xff743d, offset: 0.35 },
  hunter: { geometry: () => new THREE.ConeGeometry(0.19, 0.7, 5), color: 0xffd25a, offset: 0.42 },
  shield: {
    geometry: () => new THREE.TorusGeometry(1.05, 0.065, 6, 24),
    color: 0x56bfff,
    offset: 0,
  },
  sniper: {
    geometry: () => new THREE.CylinderGeometry(0.09, 0.15, 1.15, 8),
    color: 0xb478ff,
    offset: 0.25,
  },
  carrier: {
    geometry: () => new THREE.CapsuleGeometry(0.23, 0.65, 3, 8),
    color: 0x8ddf79,
    offset: 0.8,
  },
  elite: { geometry: () => new THREE.IcosahedronGeometry(0.4), color: 0xffad48, offset: 0.75 },
} as const;
type Variant = keyof typeof variants;
/** Shared instanced mechanical modules give each specialized hull a readable silhouette. */
export class DroneModules {
  private readonly meshes = new Map<Variant, THREE.InstancedMesh>();
  private readonly transform = new THREE.Object3D();
  constructor(scene: THREE.Scene) {
    for (const key of Object.keys(variants) as Variant[]) {
      const spec = variants[key];
      const mesh = new THREE.InstancedMesh(
        spec.geometry(),
        new THREE.MeshStandardMaterial({
          color: spec.color,
          emissive: spec.color,
          emissiveIntensity: 0.3,
          metalness: 0.7,
          roughness: 0.35,
        }),
        840,
      );
      mesh.count = 0;
      mesh.frustumCulled = false;
      scene.add(mesh);
      this.meshes.set(key, mesh);
    }
  }
  update(battle: GameplayView, time: number, detailed: ReadonlySet<number>) {
    for (const mesh of this.meshes.values()) mesh.count = 0;
    for (const t of battle.threats) {
      const key = t.archetype as Variant | undefined;
      if (!key || !this.meshes.has(key) || t.bossPart || detailed.has(t.id)) continue;
      const mesh = this.meshes.get(key)!;
      const spec = variants[key];
      const p = battle.world.toView(battle.routeDistanceMeters, t);
      const heading = battle.world.vectorToView(battle.routeDistanceMeters, {
        x: t.vx,
        y: t.vy,
        z: t.vz,
      });
      const yaw = Math.atan2(heading.x, heading.z);
      for (const sign of spec.offset ? [-1, 1] : [0]) {
        this.transform.position.set(
          p.x + Math.cos(yaw) * spec.offset * sign,
          p.y + 0.12,
          p.z - Math.sin(yaw) * spec.offset * sign,
        );
        this.transform.rotation.set(
          key === 'shield' ? 0 : Math.PI / 2,
          yaw,
          key === 'elite' ? time * 0.002 : 0,
        );
        this.transform.scale.setScalar(
          t.state === 'ATTACK_TELEGRAPH' ? 1 + 0.12 * Math.sin(time * 0.018) : 1,
        );
        this.transform.updateMatrix();
        mesh.setMatrixAt(mesh.count++, this.transform.matrix);
      }
    }
    for (const mesh of this.meshes.values()) mesh.instanceMatrix.needsUpdate = true;
  }
}
