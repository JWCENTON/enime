import * as THREE from 'three';
import type { GameplayView } from './gameplay-view';

/** A depth-tested ellipsoid and soft ground ring follow the physical pilot reference. */
export class PilotShieldPresentation {
  private readonly shell = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { tint: { value: new THREE.Vector3(0.3, 0.85, 1) } },
      vertexShader: `varying vec3 n,p; varying vec2 v; void main(){v=uv;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `uniform vec3 tint; varying vec3 n,p; varying vec2 v;void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(-p))),2.);vec2 q=v*vec2(36.,18.);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float hex=max(f.x*.866+f.y*.5,f.y);float cells=smoothstep(.42,.49,hex);gl_FragColor=vec4(tint,.07+.45*rim+.12*cells);}`,
    }),
  );
  private readonly ring = new THREE.Mesh(
    new THREE.RingGeometry(0.78, 0.87, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0x71dfff,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  constructor(scene: THREE.Scene) {
    scene.add(this.shell, this.ring);
    // Let the lower hemisphere meet the ground ring at a useful radius, so the
    // forward and lateral extremes of a stride remain inside the visible field.
    this.shell.scale.set(1.08, 1.2, 1.28);
  }
  update(battle: GameplayView) {
    const barrier = battle.level === 2 && battle.shield > 0;
    const active = barrier || (battle.level <= 2 && battle.temporaryBoosts.shield);
    const violet = barrier && !battle.temporaryBoosts.shield;
    this.shell.material.uniforms.tint.value.set(violet ? 0.68 : 0.3, violet ? 0.3 : 0.85, 1);
    this.ring.material.color.setHex(barrier ? 0xb272ff : 0x71dfff);
    this.shell.visible = this.ring.visible = active;
    if (!active) return;
    const foot = battle.world.toView(battle.routeDistanceMeters, battle.playerFoot);
    this.shell.position.set(foot.x, foot.y + 1.0, foot.z);
    this.ring.position.set(foot.x, foot.y + 0.035, foot.z);
  }
  dispose() {
    for (const mesh of [this.shell, this.ring]) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
