import * as THREE from 'three';
import { avenue } from '../config/star-avenue.ts';
import type { GameplayView } from './gameplay-view.ts';

function star() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.28 : 0.65;
    const x = Math.sin(a) * r,
      y = Math.cos(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}
function marker() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  for (const [x, y] of [
    [-0.48, 0.5],
    [-0.16, 0.5],
    [-0.16, 0.94],
    [0.16, 0.94],
    [0.16, 0.5],
    [0.48, 0.5],
  ])
    s.lineTo(x, y);
  s.closePath();
  return new THREE.ShapeGeometry(s);
}
function paint(color: number) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false, side: THREE.DoubleSide });
}
function layer(geometry: THREE.BufferGeometry, color: number) {
  const mesh = new THREE.InstancedMesh(geometry, paint(color), avenue.plates.length);
  mesh.frustumCulled = false;
  return mesh;
}
export class StarAvenueRenderer {
  private readonly root = new THREE.Group();
  private readonly base = layer(new THREE.PlaneGeometry(1.46, 1.46), 0x926443);
  private readonly tile = layer(new THREE.PlaneGeometry(1.38, 1.38), 0x182a3a);
  private readonly stars = layer(star(), 0xffffff);
  private readonly layers = [this.base, this.tile, this.stars];
  private readonly transform = new THREE.Object3D();
  private readonly tint = new THREE.Color();
  private readonly pitches: number[] = [];
  private surfaceWorld?: GameplayView['world'];
  private readonly arrow = new THREE.Group();
  private readonly core = new THREE.Mesh(marker(), paint(0xdbffff));
  private readonly rim = new THREE.Mesh(this.core.geometry, paint(0x15cedc));
  private readonly glow = new THREE.Mesh(this.core.geometry, paint(0x29edff));
  private readonly ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48), paint(0x59fcff));
  constructor(scene: THREE.Scene) {
    this.root.visible = false;
    this.arrow.name = 'star-pointer';
    this.arrow.rotation.x = -0.35;
    this.rim.scale.setScalar(1.18);
    this.rim.position.set(0, -0.08, -0.012);
    this.glow.scale.setScalar(1.48);
    this.glow.position.set(0, -0.22, -0.024);
    for (const m of [this.glow, this.ring]) {
      m.material.transparent = true;
      m.material.depthWrite = false;
      m.material.blending = THREE.AdditiveBlending;
    }
    this.arrow.add(this.core, this.rim, this.glow);
    this.ring.rotation.x = -Math.PI / 2;
    this.root.add(...this.layers, this.arrow, this.ring);
    scene.add(this.root);
  }
  private prepareSurface(world: GameplayView['world']) {
    if (this.surfaceWorld === world) return;
    this.surfaceWorld = world;
    this.pitches.length = 0;
    for (const plate of avenue.plates) {
      const ahead = world.at(plate.distance + 0.73, plate.lane);
      const behind = world.at(plate.distance - 0.73, plate.lane);
      this.pitches.push(Math.atan2(ahead.y - behind.y, 1.46));
    }
  }
  update(b: GameplayView) {
    const state = b.stars,
      d = b.routeDistanceMeters;
    this.root.visible =
      !!state &&
      d >= avenue.plates[0].distance - 55 &&
      d <= avenue.plates[avenue.plates.length - 1].distance + 15;
    if (!state || !this.root.visible) return;
    this.prepareSurface(b.world);
    const beat = 0.5 + 0.5 * Math.sin(b.time * 5);
    this.arrow.visible = false;
    this.ring.visible = false;
    for (const [i, p] of avenue.plates.entries()) {
      const v = b.world.toView(d, b.world.at(p.distance, p.lane, 0.085));
      const f = b.world.vectorToView(d, b.world.forward(p.distance));
      const o = this.transform;
      o.rotation.set(-Math.PI / 2 + this.pitches[i], Math.atan2(-f.x, -f.z), 0, 'YXZ');
      this.layers.forEach((mesh, k) => {
        o.position.set(v.x, v.y + 0.007 * k, v.z);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      const target =
        i === state.next && p.distance - d <= avenue.preview && p.distance - d >= -avenue.radius;
      this.stars.setColorAt(
        i,
        this.tint.setHex(state.collected(i) ? 0x52ffbf : target ? 0xffdc64 : 0xbb9053),
      );
      if (!target) continue;
      this.arrow.visible = true;
      this.arrow.position.set(v.x, v.y + 0.28 + 0.12 * beat, v.z);
      this.arrow.scale.setScalar(0.68 + Math.max(0, p.distance - d) * 0.035);
      this.glow.material.opacity = 0.2 + 0.42 * beat;
      this.ring.visible = true;
      this.ring.rotation.copy(o.rotation);
      this.ring.position.set(v.x, v.y + 0.03, v.z);
      this.ring.scale.setScalar(0.77 + 0.06 * beat);
      this.ring.material.opacity = 0.54 + 0.42 * beat;
    }
    for (const mesh of this.layers) mesh.instanceMatrix.needsUpdate = true;
    if (this.stars.instanceColor) this.stars.instanceColor.needsUpdate = true;
    if (state.remaining > avenue.seconds - 0.7) {
      const t = (avenue.seconds - state.remaining) / 0.7;
      const v = b.world.toView(d, b.playerFoot);
      this.ring.visible = true;
      this.ring.rotation.set(-Math.PI / 2, 0, 0);
      this.ring.position.set(v.x, v.y + 0.12, v.z);
      this.ring.scale.setScalar(1 + 7 * t);
      this.ring.material.opacity = 1 - t;
    }
  }
  dispose() {
    this.root.removeFromParent();
    for (const mesh of this.layers) mesh.dispose();
    for (const mesh of [...this.layers, this.core, this.ring]) mesh.geometry.dispose();
    for (const mesh of [...this.layers, this.core, this.rim, this.glow, this.ring])
      mesh.material.dispose();
  }
}
