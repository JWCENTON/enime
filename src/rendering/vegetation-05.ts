import * as THREE from 'three';

export interface Plant05 {
  id: string;
  x: number;
  y: number;
  z: number;
  /** Local Y rotation in radians. Plane faces +Z at zero. */
  yaw: number;
  height?: number;
  tint?: number;
}
type Entry = {
  atlas: number;
  rect: number[];
  pivot: number[];
  meters: number;
  mode: string;
};

/** Static, route-oriented quads. The caller owns both textures. */
export class Vegetation05 extends THREE.Group {
  private readonly batches: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  constructor(
    catalog: Readonly<Record<string, Entry>>,
    maps: readonly [THREE.Texture, THREE.Texture],
    plants: readonly Plant05[],
  ) {
    super();
    for (const p of plants) {
      if (
        !Object.hasOwn(catalog, p.id) ||
        ![p.x, p.y, p.z, p.yaw, p.height ?? 1].every(Number.isFinite) ||
        (p.height ?? 1) <= 0
      )
        throw new Error('Invalid plant ' + p.id);
    }
    maps.forEach((map, index) => {
      const positions: number[] = [],
        colors: number[] = [],
        uv: number[] = [],
        indices: number[] = [];
      const width = index === 0 ? 2048 : 1024,
        height = index === 0 ? 1536 : 1024;
      for (const p of plants) {
        const e = catalog[p.id];
        if (e.atlas !== index) continue;
        const [u, v, w, h] = e.rect,
          [ax, ay] = e.pivot;
        const scale = p.height ?? e.meters;
        const base = positions.length / 3,
          color = new THREE.Color(p.tint ?? 0xffffff);
        const c = Math.cos(p.yaw),
          s = Math.sin(p.yaw);
        for (const [a, b] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          const x = ((a - ax) * scale * w) / h,
            y = (b - ay) * scale;
          const z = e.mode === 'floor' ? -y : 0;
          positions.push(
            p.x + c * x + s * z,
            p.y + (e.mode === 'floor' ? 0 : y),
            p.z - s * x + c * z,
          );
          colors.push(color.r, color.g, color.b);
          uv.push((u + 0.5 + a * (w - 1)) / width, 1 - (v + 0.5 + (1 - b) * (h - 1)) / height);
        }
        indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
      if (!indices.length) return;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geometry.setIndex(indices);
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(
        geometry,
        new THREE.MeshBasicMaterial({
          map,
          vertexColors: true,
          side: THREE.DoubleSide,
          alphaTest: 0.39,
          depthWrite: true,
          toneMapped: false,
        }),
      );
      mesh.name = index ? 'Aleja05.Understory' : 'Aleja05.Trees';
      this.batches.push(mesh);
      this.add(mesh);
    });
  }
  override dispose() {
    for (const batch of this.batches) {
      batch.removeFromParent();
      batch.geometry.dispose();
      batch.material.dispose();
    }
    this.batches.length = 0;
    this.removeFromParent();
  }
}
