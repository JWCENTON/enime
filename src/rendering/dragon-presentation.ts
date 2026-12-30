import * as THREE from 'three';
import { dragonPresentation as d } from '../config/dragon-presentation';
/** A fixed world-aligned image for the approved approach angle, with a dimensional fallback behind it. */
export class DragonPresentation {
  readonly group = new THREE.Group();
  private readonly plane: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  constructor(
    private readonly idle: THREE.Texture,
    private readonly fire: THREE.Texture,
    private readonly fallback: THREE.Object3D | undefined,
    height: number,
  ) {
    const geometry = new THREE.PlaneGeometry(d.width, d.height);
    geometry.translate(d.width / 2 - d.base[0] * d.scale, d.base[1] * d.scale - d.height / 2, 0);
    this.plane = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        map: idle,
        transparent: true,
        alphaTest: 0.02,
        depthWrite: false,
        depthTest: true,
        toneMapped: false,
        side: THREE.FrontSide,
      }),
    );
    this.plane.rotation.y = d.yaw;
    this.group.position.set(d.position.x, height, d.position.z);
    this.group.add(this.plane);
    if (fallback) {
      const size = new THREE.Box3().setFromObject(fallback).getSize(new THREE.Vector3());
      fallback.scale.multiplyScalar(d.height / Math.max(1, size.y));
      fallback.rotation.y = d.yaw + Math.PI;
      this.group.add(fallback);
      fallback.visible = false;
    }
  }
  update(player: { x: number; z: number }, burning: boolean) {
    const front =
      (player.x - d.position.x) * Math.sin(d.yaw) + (player.z - d.position.z) * Math.cos(d.yaw);
    const show = front > 0.6;
    this.plane.visible = show;
    if (this.fallback) this.fallback.visible = !show;
    this.plane.material.map = burning ? this.fire : this.idle;
  }
}
