import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type PropKind = 'lamp' | 'bench' | 'waste_basket' | 'bicycle_parking';
interface Placement {
  kind: PropKind;
  x: number;
  y: number;
  z: number;
  angle: number;
}
export function buildStreetProps(points: Placement[], historic = false) {
  const group = new THREE.Group(),
    metal = new THREE.MeshStandardMaterial({ color: 0x34434a, metalness: 0.65, roughness: 0.48 }),
    wood = new THREE.MeshStandardMaterial({ color: 0x76513a, roughness: 0.87 }),
    glass = new THREE.MeshStandardMaterial({
      color: 0xffe6bc,
      emissive: 0x8c5c24,
      emissiveIntensity: 0.3,
      roughness: 0.3,
    });
  type Part = { geometry: THREE.BufferGeometry; material: THREE.Material };
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    material: THREE.Material,
  ): Part => ({ geometry: new THREE.BoxGeometry(w, h, d).translate(x, y, z), material });
  const cylinder = (
    x: number,
    y: number,
    z: number,
    top: number,
    bottom: number,
    h: number,
    material: THREE.Material,
  ): Part => ({
    geometry: new THREE.CylinderGeometry(top, bottom, h, 8).translate(x, y, z),
    material,
  });
  const definitions: Record<PropKind, Part[]> = {
    lamp: [
      cylinder(0, 0.15, 0, 0.12, 0.17, 0.3, metal),
      cylinder(0, 1.58, 0, 0.045, 0.08, 2.7, metal),
      cylinder(0, 3.01, 0, 0.15, 0.11, 0.14, metal),
      cylinder(0, 3.19, 0, 0.14, 0.12, 0.27, glass),
      cylinder(0, 3.37, 0, 0.025, 0.18, 0.13, metal),
    ],
    bench: [
      box(0, 0.47, 0, 1.5, 0.085, 0.44, wood),
      box(0, 0.79, 0.19, 1.5, 0.26, 0.065, wood),
      ...[-0.56, 0.56].flatMap((x) => [
        box(x, 0.24, 0, 0.09, 0.46, 0.38, metal),
        box(x, 0.65, 0.19, 0.075, 0.48, 0.075, metal),
      ]),
    ],
    waste_basket: [
      cylinder(0, 0.3, 0, 0.17, 0.14, 0.6, metal),
      cylinder(0, 0.62, 0, 0.2, 0.2, 0.07, metal),
      cylinder(0, 0.65, 0, 0.13, 0.13, 0.025, wood),
    ],
    bicycle_parking: [
      box(-0.3, 0.42, 0, 0.055, 0.84, 0.055, metal),
      box(0.3, 0.42, 0, 0.055, 0.84, 0.055, metal),
      box(0, 0.84, 0, 0.65, 0.055, 0.055, metal),
    ],
  };
  if (historic) {
    definitions.bench = [
      ...[-0.16, -0.05, 0.06, 0.17].map((z) => box(0, 0.47, z, 1.5, 0.065, 0.09, wood)),
      ...[0.66, 0.77, 0.88].map((y) => box(0, y, 0.19, 1.5, 0.085, 0.055, wood)),
      ...[-0.58, 0.58].flatMap((x) => [
        box(x, 0.23, 0, 0.07, 0.45, 0.34, metal),
        box(x, 0.67, 0.19, 0.055, 0.47, 0.055, metal),
        box(x, 0.69, 0, 0.06, 0.05, 0.38, metal),
      ]),
    ];
    definitions.lamp.push(
      ...[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => box(x * 0.105, 3.2, z * 0.105, 0.025, 0.32, 0.025, metal)),
      ),
      cylinder(0, 0.39, 0, 0.12, 0.12, 0.08, metal),
      cylinder(0, 2.88, 0, 0.08, 0.08, 0.09, metal),
    );
  }
  const dummy = new THREE.Object3D();
  for (const kind of Object.keys(definitions) as PropKind[]) {
    const instances = points.filter((p) => p.kind === kind);
    if (!instances.length) continue;
    const materials = new Map<THREE.Material, THREE.BufferGeometry[]>();
    for (const part of definitions[kind]) {
      const list = materials.get(part.material) ?? [];
      list.push(part.geometry.index ? part.geometry.toNonIndexed() : part.geometry);
      materials.set(part.material, list);
    }
    for (const [material, geometries] of materials) {
      const geometry = mergeGeometries(geometries);
      if (!geometry) continue;
      const mesh = new THREE.InstancedMesh(geometry, material, instances.length);
      instances.forEach((v, i) => {
        dummy.position.set(v.x, v.y, v.z);
        dummy.rotation.y = v.angle;
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
  }
  return group;
}
