import * as THREE from 'three';
import type { GameplayView } from './gameplay-view';

/** A depth-tested ellipsoid and soft ground ring follow the physical pilot reference. */
export class PilotShieldPresentation {
  private readonly bubble = new THREE.SphereGeometry(1, 24, 16);
  private readonly front = new THREE.SphereGeometry(
    1,
    24,
    16,
    Math.PI / 4,
    Math.PI / 2,
    0.42,
    Math.PI - 0.84,
  );
  private readonly shell = new THREE.Mesh(
    this.bubble,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { tint: { value: new THREE.Vector3(0.3, 0.85, 1) }, frontal: { value: 0 } },
      vertexShader: `varying vec3 n,p; varying vec2 v; void main(){v=uv;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `uniform vec3 tint;uniform float frontal; varying vec3 n,p; varying vec2 v;void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(-p))),2.);vec2 q=v*vec2(36.,18.);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float hex=max(f.x*.866+f.y*.5,f.y);float cells=smoothstep(.42,.49,hex);float edge=1.-smoothstep(.0,.055,min(min(v.x,1.-v.x),min(v.y,1.-v.y)));gl_FragColor=vec4(tint,.07+.45*rim+.12*cells+frontal*.6*edge);}`,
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
    // The persistent Aleja magnetic shield is a directional panel ahead of the pilot.
    // The Wawel one-hit bubble retains its original geometry and material orientation.
    const geometry = barrier ? this.front : this.bubble;
    if (this.shell.geometry !== geometry) {
      this.shell.geometry = geometry;
      this.shell.material.side = barrier ? THREE.DoubleSide : THREE.FrontSide;
      this.shell.material.needsUpdate = true;
    }
    this.shell.material.uniforms.frontal.value = barrier ? 1 : 0;
    if (barrier) {
      const d = battle.routeDistanceMeters;
      const forward = battle.world.vectorToView(d, battle.world.forward(d));
      this.shell.scale.set(1.55, 1.08, 0.65);
      this.shell.rotation.y = Math.atan2(forward.x, forward.z);
      this.shell.position.set(foot.x + forward.x * 0.86, foot.y + 1.03, foot.z + forward.z * 0.86);
    } else {
      this.shell.scale.set(1.08, 1.2, 1.28);
      this.shell.rotation.y = 0;
      this.shell.position.set(foot.x, foot.y + 1.0, foot.z);
    }
    this.ring.position.set(foot.x, foot.y + 0.035, foot.z);
  }
  dispose() {
    this.bubble.dispose();
    this.front.dispose();
    for (const mesh of [this.shell, this.ring]) {
      mesh.removeFromParent();
      mesh.material.dispose();
    }
    this.ring.geometry.dispose();
  }
}
