import * as THREE from 'three';
import type { GameplayView } from './gameplay-view.ts';

const CAPACITY = 144;
/** Bounded, reusable particle stream. Simulation time controls the telegraph and fire. */
export class EnvironmentalEffectsRenderer {
  private readonly positions = new Float32Array(CAPACITY * 3);
  private readonly sizes = new Float32Array(CAPACITY);
  private readonly colors = new Float32Array(CAPACITY * 3);
  private readonly geometry = new THREE.BufferGeometry();
  private readonly material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float size; attribute vec3 tint; varying vec3 hue;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);hue=tint;
      gl_PointSize=clamp(size*680./max(1.,-p.z),2.,95.);
      gl_Position=projectionMatrix*p;}
    `,
    fragmentShader: `
      varying vec3 hue;void main(){float r=length(gl_PointCoord-.5)*2.;
      float a=pow(max(0.,1.-r),1.6);gl_FragColor=vec4(hue,a);}
    `,
  });
  private readonly particles = new THREE.Points(this.geometry, this.material);
  constructor(scene: THREE.Scene) {
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('size', new THREE.BufferAttribute(this.sizes, 1));
    this.geometry.setAttribute('tint', new THREE.BufferAttribute(this.colors, 3));
    this.geometry.setDrawRange(0, 0);
    this.particles.frustumCulled = false;
    scene.add(this.particles);
  }
  update(battle: GameplayView) {
    let count = 0;
    for (const event of battle.environmentEvents) {
      if (event.phase === 'COMPLETE') continue;
      const origin = battle.world.toView(battle.routeDistanceMeters, event.origin);
      const target = battle.world.toView(battle.routeDistanceMeters, event.target);
      const flame = event.phase === 'ACTIVE';
      const n = flame ? 120 : 8;
      for (let i = 0; i < n && count < CAPACITY; i++, count++) {
        const t = flame ? (i * 0.071 + event.elapsed * 1.65) % 1 : 0;
        const spread = flame ? 0.035 + t * t * 0.9 : 0.035;
        const phase = i * 2.399 + event.elapsed * 12;
        const x = origin.x + (target.x - origin.x) * t + Math.sin(phase) * spread;
        const y = origin.y + (target.y - origin.y) * t + Math.cos(phase) * spread;
        const z = origin.z + (target.z - origin.z) * t + Math.sin(phase * 0.7) * spread;
        this.positions.set([x, y, z], count * 3);
        this.colors.set(t < 0.25 ? [1, 0.86, 0.27] : [1, 0.26 + 0.36 * (1 - t), 0.045], count * 3);
        this.sizes[count] = flame ? 0.1 + t * 0.65 : 0.12 + Math.sin(event.elapsed * 18) * 0.04;
      }
    }
    this.geometry.setDrawRange(0, count);
    for (const key of ['position', 'size', 'tint'])
      this.geometry.attributes[key].needsUpdate = true;
  }
  dispose() {
    this.particles.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
  }
}
