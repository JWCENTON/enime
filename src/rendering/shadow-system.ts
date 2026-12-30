import * as THREE from 'three';
import type { WorldSpace } from '../world/world-space.ts';
import type { Vec } from '../steering.ts';
import { projectContactShadow } from '../world/contact-shadow';

interface ShadowCaster extends Vec {
  radius: number;
}
const GRID = 4;
const VERTICES = GRID * GRID;
const INDICES = (GRID - 1) * (GRID - 1) * 6;

/** One dynamic batch; each patch vertex samples the actual local surface. */
export class ShadowSystem {
  private readonly geometry = new THREE.BufferGeometry();
  private readonly position: THREE.BufferAttribute;
  private readonly opacity: THREE.BufferAttribute;
  private readonly mesh: THREE.Mesh;
  private readonly capacity: number;

  constructor(scene: THREE.Scene, capacity = 421) {
    this.capacity = capacity;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const context = canvas.getContext('2d')!,
      gradient = context.createRadialGradient(32, 32, 1, 32, 32, 32);
    gradient.addColorStop(0, '#000000b0');
    gradient.addColorStop(1, '#00000000');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
    this.position = new THREE.BufferAttribute(
      new Float32Array(capacity * VERTICES * 3),
      3,
    ).setUsage(THREE.DynamicDrawUsage);
    this.opacity = new THREE.BufferAttribute(new Float32Array(capacity * VERTICES), 1).setUsage(
      THREE.DynamicDrawUsage,
    );
    const uv = new Float32Array(capacity * VERTICES * 2),
      indices = new Uint16Array(capacity * INDICES);
    for (let n = 0; n < capacity; n++) {
      for (let i = 0; i < GRID; i++)
        for (let j = 0; j < GRID; j++) {
          const v = n * VERTICES + i * GRID + j;
          uv[v * 2] = j / (GRID - 1);
          uv[v * 2 + 1] = i / (GRID - 1);
        }
      let cursor = n * INDICES;
      for (let i = 0; i < GRID - 1; i++)
        for (let j = 0; j < GRID - 1; j++) {
          const a = n * VERTICES + i * GRID + j;
          indices.set([a, a + GRID, a + 1, a + 1, a + GRID, a + GRID + 1], cursor);
          cursor += 6;
        }
    }
    this.geometry.setAttribute('position', this.position);
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.geometry.setAttribute('shadowOpacity', this.opacity);
    this.geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    this.geometry.setDrawRange(0, 0);
    const material = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      side: THREE.DoubleSide,
    });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float shadowOpacity;varying float vShadowOpacity;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvShadowOpacity=shadowOpacity;',
        );
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vShadowOpacity;')
        .replace(
          '#include <map_fragment>',
          '#include <map_fragment>\ndiffuseColor.a*=vShadowOpacity;',
        );
    };
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  update(world: WorldSpace, distance: number, casters: readonly ShadowCaster[]) {
    const player = world.at(distance);
    const point = { x: 0, y: 0, z: 0 };
    let count = 0;
    for (const caster of casters) {
      if (count >= this.capacity) break;
      const range = Math.hypot(caster.x - player.x, caster.z - player.z);
      if (range > 55) continue;
      const sample = projectContactShadow(world, caster, caster.radius);
      const alpha = Math.max(0, 1 - range / 55) * sample.opacity;
      for (let i = 0; i < GRID; i++)
        for (let j = 0; j < GRID; j++) {
          const x = sample.x + (j / (GRID - 1) - 0.5) * sample.radius;
          const z = sample.z + (i / (GRID - 1) - 0.5) * sample.radius * 0.8;
          const y = world.surfaceHeight(x, z) + 0.045;
          const p = world.toViewInto(distance, x, y, z, point),
            index = count * VERTICES + i * GRID + j;
          this.position.setXYZ(index, p.x, p.y, p.z);
          this.opacity.setX(index, alpha);
        }
      count++;
    }
    this.geometry.setDrawRange(0, count * INDICES);
    this.position.clearUpdateRanges();
    this.position.addUpdateRange(0, count * VERTICES * 3);
    this.position.needsUpdate = true;
    this.opacity.clearUpdateRanges();
    this.opacity.addUpdateRange(0, count * VERTICES);
    this.opacity.needsUpdate = true;
  }
}
