import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WawelCapsuleRenderer } from '../../src/rendering/wawel-capsule-renderer.ts';
const scene = new THREE.Scene();
const geometry = new THREE.BoxGeometry(1, 1, 1);
const material = new THREE.MeshBasicMaterial({ color: 0xffffff });
const assets = new Map(
  ['shell', 'glass', 'shield', 'burst', 'double', 'crack-1', 'crack-2', 'crack-3'].map((name) => {
    const part = new THREE.Group();
    part.add(new THREE.Mesh(geometry, material));
    return [name, { scene: part }];
  }),
);
const renderer = new WawelCapsuleRenderer(scene, assets);
const claimed = new Set();
const left = {
  id: 1,
  pair: 1,
  reward: 'boost-rate',
  x: -2,
  y: 1,
  z: 10,
  distanceMeters: 10,
  lane: -2,
  hp: 40,
  max: 40,
  unlocked: false,
};
const right = { ...left, id: 2, reward: 'boost-shield', x: 2, lane: 2 };
const battle = {
  sector: { routeId: 'krk-01' },
  time: 0,
  routeDistanceMeters: 0,
  barriers: [left, right],
  claimedPairs: claimed,
  rewardNotice: '',
  world: {
    toView: (_, point) => point,
    route: { viewAngle: () => 0, frame: () => ({ angle: 0 }) },
  },
};
renderer.update(battle, 0);
const debris = scene.children.find((node) => node instanceof THREE.InstancedMesh);
assert.equal(debris.count, 0);
left.hp = 0;
left.unlocked = true;
battle.time = 1;
renderer.update(battle, 1000);
assert.equal(debris.count, 8);
battle.time = 1.1;
claimed.add(1);
battle.rewardNotice = left.reward;
battle.barriers = [];
renderer.update(battle, 1100);
const inactive = scene.children.find((node) => node instanceof THREE.Group);
assert(inactive);
assert.equal(inactive.children[0].children[0].material.color.getHex(), 0x263542);
battle.time = 1.8;
renderer.update(battle, 1800);
assert.equal(debris.count, 0);
assert.equal(scene.children.filter((node) => node instanceof THREE.Group).length, 0);
renderer.dispose();
geometry.dispose();
material.dispose();
assert.equal(scene.children.length, 0);
console.log(
  'PASS: shared fracture pool and one selected capsule, counterpart dims and retires, owned resource disposal',
);
