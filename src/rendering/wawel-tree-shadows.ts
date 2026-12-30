import * as THREE from 'three';
import type { WorldSpace } from '../world/world-space';
import canopy from '../../assets/environment/golden-hour/canopy-mask.png?url';

interface TreeShadow {
  x: number;
  z: number;
  height: number;
}
/** Baked soft foliage silhouettes projected onto the measured ground. */
export function treeShadows(world: WorldSpace, trees: readonly TreeShadow[]) {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  const grid = 5;
  for (const tree of trees) {
    const base = pos.length / 3,
      radius = tree.height * 0.38;
    for (let i = 0; i < grid; i++)
      for (let j = 0; j < grid; j++) {
        const u = j / (grid - 1),
          v = i / (grid - 1);
        const x = tree.x + tree.height * 0.32 + (u - 0.5) * radius * 2.7;
        const z = tree.z - tree.height * 0.3 + (v - 0.5) * radius * 2;
        pos.push(x, world.surfaceHeight(x, z) + 0.065, z);
        uv.push(u, v);
        if (i < grid - 1 && j < grid - 1) {
          const a = base + i * grid + j;
          idx.push(a, a + grid, a + 1, a + 1, a + grid, a + grid + 1);
        }
      }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mask = new THREE.TextureLoader().load(canopy);
  const material = new THREE.ShaderMaterial({
    uniforms: { mask: { value: mask } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'uniform sampler2D mask;varying vec2 v;void main(){float alpha=texture2D(mask,v).r;gl_FragColor=vec4(.04,.07,.07,.38*alpha);}',
  });
  material.userData.ownedTextures = [mask];
  return new THREE.Mesh(geo, material);
}
