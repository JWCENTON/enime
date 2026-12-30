import * as THREE from 'three';

/** A deterministic leafy crown with overlapping individual leaf silhouettes. */
function foliageGeometry(leaves: number) {
  const positions: number[] = [];
  const colors: number[] = [];
  const uv: number[] = [];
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
      .multiplyScalar((0.065 + random() * 0.055) * Math.sqrt(720 / leaves));
    const up = new THREE.Vector3()
      .crossVectors(tangent, new THREE.Vector3(0, 1, 0))
      .normalize()
      .multiplyScalar((0.045 + random() * 0.04) * Math.sqrt(720 / leaves));
    const tips = [
      center.clone().sub(tangent),
      center.clone().add(up),
      center.clone().add(tangent),
      center.clone().sub(up),
    ];
    color.setHSL(0.22 + random() * 0.075, 0.45 + random() * 0.25, 0.38 + random() * 0.19);
    for (const index of [0, 1, 2, 0, 2, 3]) {
      positions.push(...tips[index].toArray());
      uv.push(
        ...[
          [0, 0.5],
          [0.5, 1],
          [1, 0.5],
          [0.5, 0],
        ][index],
      );
      colors.push(color.r, color.g, color.b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function leafAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot generate foliage atlas');
  for (let i = 0; i < 33; i++) {
    const angle = i * 2.399,
      radius = 8 + Math.sqrt(i / 33) * 37;
    ctx.save();
    ctx.translate(64 + Math.cos(angle) * radius, 64 + Math.sin(angle) * radius);
    ctx.rotate(angle);
    ctx.fillStyle = i % 3 === 0 ? '#dce7a4' : i % 3 === 1 ? '#9fbd62' : '#719447';
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d3d9a1';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.stroke();
    ctx.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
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
    hi = foliageGeometry(400),
    lo = foliageGeometry(100);
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: leafAtlas(),
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.92,
    emissive: new THREE.Color(0x344c20),
    emissiveIntensity: 0.28,
  });
  applyCameraFoliageFade(material);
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

/** Fade very near branches/crowns without changing geographic positions. */
export function applyCameraFoliageFade(material: THREE.MeshStandardMaterial) {
  material.alphaToCoverage = true;
  material.alphaTest = Math.max(0.02, material.alphaTest);
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <alphatest_fragment>',
      'diffuseColor.a *= smoothstep(7.0, 10.0, length(vViewPosition));\n#include <alphatest_fragment>',
    );
  };
}
