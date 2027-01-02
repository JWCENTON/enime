import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { PilotShieldPresentation } from '../../src/rendering/pilot-shield-presentation.ts';
import { missionAssets } from '../../src/application/mission-assets.ts';
const scene = new THREE.Scene();
const shield = new PilotShieldPresentation(scene);
const [shell, ring, panel] = scene.children;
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
    world: {
      toView: () => ({ x: 0, y: 0, z: 0 }),
      forward: () => ({ x: 0, y: 0, z: -1 }),
      vectorToView: (_, v) => v,
    },
    playerFoot: { x: 0, y: 0, z: 0 },
    routeDistanceMeters: 0,
  });
  assert.equal(shell.visible, c.boost);
  assert.equal(panel.visible, c.barrier > 0);
  assert.equal(ring.visible, c.visible);
  assert.deepEqual(shell.material.uniforms.tint.value.toArray(), [0.3, 0.85, 1]);
  assert.deepEqual(panel.material.uniforms.tint.value.toArray(), [0.68, 0.3, 1]);
  assert.equal(ring.material.color.getHex(), c.ring);
  if (c.barrier) {
    assert.equal(panel.material.uniforms.frontal.value, 1);
    panel.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(panel);
    assert(bounds.max.z < -0.85, 'Magnetic shield must be entirely ahead of the pilot');
  }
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
  assert(!selected.includes('aleja-trees.glb'));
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
import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import { geographicWorld } from '../../src/world/geography.ts';
const base = scenarioSimulation('kai', 42, 'HARD', undefined, geographicWorld);
const pulse = scenarioSimulation('kai', 42, 'HARD', { ...base.save(), level: 2 }, geographicWorld);
const access = scenario(pulse);
access.setEncounterSource(() => {});
access.configureScenario({ threats: [], bolts: [], distance: 90 });
const frozen = [-2.5, 0, 2.5].map((lane) => {
  const t = access.spawnThreat('scout', -20, lane, 1.8, 'scout');
  assert.ok(t);
  t.pulseSuspended = true;
  t.arrivalRemaining = undefined;
  return t;
});
const before = {
  hp: pulse.hp,
  kills: pulse.kills,
  shotDown: pulse.resolutions.SHOT_DOWN,
  bursts: pulse.bursts.length,
};
pulse.step(1 / 60, 0);
assert.equal(pulse.hp, before.hp);
assert.equal(pulse.kills - before.kills, 3);
assert.equal(pulse.resolutions.SHOT_DOWN - before.shotDown, 3);
assert.equal(pulse.bursts.length - before.bursts, 3);
assert(frozen.every((t) => t.resolution === 'SHOT_DOWN'));
pulse.step(1 / 60, 0);
assert.equal(pulse.kills - before.kills, 3);
assert.equal(pulse.resolutions.SHOT_DOWN - before.shotDown, 3);
console.log(
  'PASS: three suspended threats release into exactly three one-time deaths, explosions and eliminations; no player damage',
);
const dualSave = base.save();
dualSave.progression.shieldLevel = 30;
dualSave.shield = 30;
const dual = scenarioSimulation('kai', 42, 'HARD', dualSave, geographicWorld);
const dualAccess = scenario(dual);
dualAccess.setEncounterSource(() => {});
dualAccess.configureScenario({ distance: 40, threats: [], bolts: [], shield: 30 });
const boost = dual.barriers.find((t) => t.reward === 'boost-shield');
assert.ok(dualAccess.collectReward({ ...boost, hp: 0, unlocked: true }));
for (let n = 0; n < 2; n++) {
  dualAccess.configureScenario({ threats: [], bolts: [] });
  const t = dualAccess.spawnThreat('scout', -12, 0, 1.5, 'scout');
  t.hp = t.max = 10000;
  t.arrivalRemaining = undefined;
  Object.assign(t, dual.world.offset(dual.routeDistanceMeters, 0, 1.5, 10));
  const priorBoost = dual.temporaryBoosts.shield,
    priorShield = dual.shield;
  for (
    let i = 0;
    i < 600 && dual.temporaryBoosts.shield === priorBoost && dual.shield === priorShield;
    i++
  )
    dual.step(1 / 60, 0);
  assert.equal(dual.temporaryBoosts.shield, false);
  if (n === 0) assert.equal(dual.shield, 30);
  else assert.ok(dual.shield < 30);
  assert.equal(dual.hp, 100);
}
console.log(
  'PASS: first real laser consumes only one-hit protection; next laser consumes barrier without health loss',
);
