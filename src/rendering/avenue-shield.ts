import * as THREE from 'three';
import type { GameplayView } from './gameplay-view.ts';
import { avenueShieldHull } from '../config/projectile-hulls.ts';
import { avenue } from '../config/star-avenue.ts';
export class AvenueShield {
  private readonly shell = new THREE.Mesh(
    new THREE.SphereGeometry(1, 28, 16),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { charge: { value: 1 } },
      vertexShader: `varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec3 n,v;uniform float charge;void main(){
  float rim=pow(1.-clamp(dot(normalize(n),normalize(v)),0.,1.),2.);
  gl_FragColor=vec4(.08,.72,1.,(.07+rim)*(.55+.45*charge));}`,
    }),
  );
  constructor(scene: THREE.Scene) {
    this.shell.visible = false;
    this.shell.scale.set(avenueShieldHull.x, avenueShieldHull.y, avenueShieldHull.z);
    scene.add(this.shell);
  }
  update(b: GameplayView) {
    const t = b.threats.find((v) => v.barrierHp && v.hp > 0);
    this.shell.visible = !!t;
    if (!t) return;
    const p = b.world.toView(b.routeDistanceMeters, t);
    this.shell.position.set(p.x, p.y, p.z);
    const yaw = t.headingYaw ?? 0;
    const a = b.world.vectorToView(b.routeDistanceMeters, {
      x: Math.sin(yaw),
      z: Math.cos(yaw),
      y: 0,
    });
    this.shell.rotation.y = Math.atan2(a.x, a.z);
    this.shell.material.uniforms.charge.value = (t.barrierHp ?? 0) / avenue.shieldHp;
  }
  dispose() {
    this.shell.removeFromParent();
    this.shell.geometry.dispose();
    this.shell.material.dispose();
  }
}
