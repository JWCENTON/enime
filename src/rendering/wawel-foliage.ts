import * as THREE from 'three';

/** A deterministic leafy crown with overlapping individual leaf silhouettes. */
function foliageGeometry(leaves: number) {
  const positions: number[] = [];
  const colors: number[] = [];
  let seed = 193;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const color = new THREE.Color();
  for (let i = 0; i < leaves; i++) {
    const theta = random() * Math.PI * 2;
    const height = 2 * random() - 1;
    const radial = Math.sqrt(1 - height * height) * (0.25 + 0.75 * Math.cbrt(random()));
    const center = new THREE.Vector3(
      Math.cos(theta) * radial * 0.5,
      height * 0.49,
      Math.sin(theta) * radial * 0.5,
    );
    const tangent = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5)
      .normalize()
      .multiplyScalar((0.055 + random() * 0.065) * Math.sqrt(720 / leaves));
    const up = new THREE.Vector3()
      .crossVectors(tangent, new THREE.Vector3(0, 1, 0))
      .normalize()
      .multiplyScalar((0.035 + random() * 0.03) * Math.sqrt(720 / leaves));
    const tips = [
      center.clone().sub(tangent),
      center.clone().add(up),
      center.clone().add(tangent),
      center.clone().sub(up),
    ];
    color.setHSL(0.22 + random() * 0.075, 0.45 + random() * 0.25, 0.27 + random() * 0.22);
    for (const index of [0, 1, 2, 0, 2, 3]) {
      positions.push(...tips[index].toArray());
      colors.push(color.r, color.g, color.b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export interface FoliagePlacement {
  matrix: THREE.Matrix4;
  color: THREE.Color;
  detail: boolean;
}
/** Cell-local bounds let Three.js cull off-camera crowns instead of drawing the entire district. */
export function buildFoliage(placements: readonly FoliagePlacement[]) {
  const cells = new Map<string, FoliagePlacement[]>();
  const position = new THREE.Vector3();
  for (const item of placements) {
    position.setFromMatrixPosition(item.matrix);
    const key = Math.floor(position.x / 26) + ':' + Math.floor(position.z / 26) + ':' + item.detail;
    const batch = cells.get(key) ?? [];
    batch.push(item);
    cells.set(key, batch);
  }
  const group = new THREE.Group(),
    hi = foliageGeometry(480),
    lo = foliageGeometry(120);
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.92,
  });
  for (const batch of cells.values()) {
    const mesh = new THREE.InstancedMesh(batch[0].detail ? hi : lo, material, batch.length);
    batch.forEach((v, i) => {
      mesh.setMatrixAt(i, v.matrix);
      mesh.setColorAt(i, v.color);
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return group;
}
