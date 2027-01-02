import * as THREE from 'three';
import type { GameplayView } from './gameplay-view.ts';
import { avenueShieldHull } from '../config/projectile-hulls.ts';
import { avenue } from '../config/star-avenue.ts';
export class AvenueShield {
  private readonly links: THREE.InstancedMesh;
  private readonly linkPose = new THREE.Object3D();
  private readonly direction = new THREE.Vector3();
  private readonly up = new THREE.Vector3(0, 1, 0);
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
    this.links = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.055, 0.055, 1, 8),
      new THREE.MeshBasicMaterial({
        color: 0x62d9ff,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      2,
    );
    this.links.count = 0;
    this.links.frustumCulled = false;
    scene.add(this.links);
  }
  update(b: GameplayView) {
    this.updateLinks(b);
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
  private updateLinks(b: GameplayView) {
    this.links.count = 0;
    const guardian = b.threats.find(
      (t) => t.bossPart === 'guardian' && (t.escortRemaining ?? 0) > 0,
    );
    if (!guardian) return;
    const p = b.world.toView(b.routeDistanceMeters, guardian);
    for (const escort of b.threats) {
      if (escort.escortGuardianId !== guardian.id || escort.hp <= 0 || escort.arrivalRemaining)
        continue;
      const e = b.world.toView(b.routeDistanceMeters, escort);
      this.direction.set(p.x - e.x, p.y - e.y, p.z - e.z);
      const length = this.direction.length();
      if (length < 0.001 || this.links.count === 2) continue;
      this.linkPose.position.set((p.x + e.x) / 2, (p.y + e.y) / 2, (p.z + e.z) / 2);
      this.linkPose.quaternion.setFromUnitVectors(this.up, this.direction.normalize());
      this.linkPose.scale.set(1, length, 1);
      this.linkPose.updateMatrix();
      this.links.setMatrixAt(this.links.count++, this.linkPose.matrix);
    }
    this.links.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    this.shell.removeFromParent();
    this.shell.geometry.dispose();
    this.shell.material.dispose();
    this.links.removeFromParent();
    this.links.dispose();
    this.links.geometry.dispose();
    (this.links.material as THREE.Material).dispose();
  }
}
