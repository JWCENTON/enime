import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { PilotShieldPresentation } from '../../src/rendering/pilot-shield-presentation.ts';
import { missionAssets } from '../../src/application/mission-assets.ts';
const scene = new THREE.Scene();
const shield = new PilotShieldPresentation(scene);
const [shell, ring] = scene.children;
const cases = [
  { level: 1, barrier: 0, boost: true, visible: true, tint: [0.3, 0.85, 1], ring: 0x71dfff },
  { level: 2, barrier: 30, boost: false, visible: true, tint: [0.68, 0.3, 1], ring: 0xb272ff },
  { level: 2, barrier: 15, boost: true, visible: true, tint: [0.3, 0.85, 1], ring: 0xb272ff },
  { level: 2, barrier: 0, boost: false, visible: false, tint: [0.3, 0.85, 1], ring: 0x71dfff },
];
for (const c of cases) {
  shield.update({
    level: c.level,
    shield: c.barrier,
    temporaryBoosts: { shield: c.boost },
    world: { toView: () => ({ x: 0, y: 0, z: 0 }) },
    playerFoot: { x: 0, y: 0, z: 0 },
    routeDistanceMeters: 0,
  });
  assert.equal(shell.visible, c.visible);
  assert.equal(ring.visible, c.visible);
  assert.deepEqual(shell.material.uniforms.tint.value.toArray(), c.tint);
  assert.equal(ring.material.color.getHex(), c.ring);
}
shield.dispose();
assert.equal(scene.children.length, 0);
const names = fs
  .readdirSync('assets/models')
  .filter((x) => x.startsWith('aleja-') && x.endsWith('.glb'));
const urls = Object.fromEntries(names.map((x) => [`../../assets/models/${x}`, x]));
assert.equal(Object.keys(missionAssets(urls, 1, 'kai')).length, 0);
for (const pilot of ['kai', 'nova']) {
  const selected = Object.values(missionAssets(urls, 2, pilot));
  assert(selected.includes(`aleja-${pilot}-plates.glb`));
  assert(!selected.includes(`aleja-${pilot === 'kai' ? 'nova' : 'kai'}-plates.glb`));
  assert(selected.includes('aleja-trees.glb'));
  for (const name of ['pistol', 'reinforced-pistol', 'dual-pistol', 'triple-pistol']) {
    assert(selected.includes(`aleja-${pilot === 'nova' ? 'nova-' : ''}weapon-${name}.glb`));
    assert(!selected.includes(`aleja-${pilot === 'nova' ? '' : 'nova-'}weapon-${name}.glb`));
  }
}
const glb = fs.readFileSync('assets/models/aleja-trees.glb');
const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
for (const name of ['Lipa', 'Klon', 'Topola', 'Kasztan'])
  for (const suffix of ['', 'Low'])
    assert(json.nodes.some((n) => n.name === name + suffix && n.mesh !== undefined));
console.log(
  'PASS: blue/violet/both/depleted shell, actual selected pilot manifest, Stage 1 isolation and eight tree modules',
);
