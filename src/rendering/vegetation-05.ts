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
  cropBottom?: number;
  secondary?: boolean;
}
type Entry = {
  atlas: number;
  rect: number[];
  pivot: number[];
  meters: number;
  mode: string;
};

interface AtlasMaterialResource {
  material: THREE.MeshBasicMaterial;
  users: number;
}
const atlasMaterials = new WeakMap<THREE.Texture, AtlasMaterialResource>();
function acquireAtlasMaterial(map: THREE.Texture, index: number) {
  const existing = atlasMaterials.get(map);
  if (existing) {
    existing.users++;
    return existing.material;
  }
  const material = new THREE.MeshBasicMaterial({
    map,
    vertexColors: true,
    side: THREE.DoubleSide,
    alphaTest: 0.39,
    depthWrite: true,
    toneMapped: false,
  });
  if (index === 0)
    material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'attribute float secondary; varying float crownSecondary; varying float crownDistance; varying float crownFacing;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\ncrownSecondary=secondary;crownDistance=length(mvPosition.xyz);crownFacing=abs(dot(normalize(normalMatrix*normal),normalize(-mvPosition.xyz)));',
        );
      shader.fragmentShader =
        'varying float crownSecondary; varying float crownDistance; varying float crownFacing;\n' +
        shader.fragmentShader.replace(
          '#include <alphatest_fragment>',
          '#include <alphatest_fragment>\nfloat fade=max(1.-smoothstep(.055,.20,crownFacing),1.-smoothstep(2.5,4.,crownDistance));if(crownSecondary>.5)fade=max(fade,smoothstep(36.,52.,crownDistance));if(fade>fract(dot(floor(gl_FragCoord.xy),vec2(.754877,.56984))))discard;',
        );
    };
  atlasMaterials.set(map, { material, users: 1 });
  return material;
}
function releaseAtlasMaterial(material: THREE.MeshBasicMaterial) {
  const map = material.map;
  if (!map) return;
  const resource = atlasMaterials.get(map);
  if (resource && --resource.users === 0) {
    material.dispose();
    atlasMaterials.delete(map);
  }
}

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
        secondary: number[] = [],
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
        const bottom = p.cropBottom ?? 0;
        for (const [a, row] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          const b = bottom + row * (1 - bottom);
          const x = ((a - ax) * scale * w) / h,
            y = (b - ay) * scale;
          const z = e.mode === 'floor' ? -y : 0;
          positions.push(
            p.x + c * x + s * z,
            p.y + (e.mode === 'floor' ? 0 : y),
            p.z - s * x + c * z,
          );
          colors.push(color.r, color.g, color.b);
          secondary.push(p.secondary ? 1 : 0);
          uv.push((u + 0.5 + a * (w - 1)) / width, 1 - (v + 0.5 + (1 - b) * (h - 1)) / height);
        }
        indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
      if (!indices.length) return;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geometry.setAttribute('secondary', new THREE.Float32BufferAttribute(secondary, 1));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry, acquireAtlasMaterial(map, index));
      mesh.name = index ? 'Campaign.Understory' : 'Campaign.TreeAtlas';
      this.batches.push(mesh);
      this.add(mesh);
    });
  }
  override dispose() {
    for (const batch of this.batches) {
      batch.removeFromParent();
      batch.geometry.dispose();
      releaseAtlasMaterial(batch.material);
    }
    this.batches.length = 0;
    this.removeFromParent();
  }
}
