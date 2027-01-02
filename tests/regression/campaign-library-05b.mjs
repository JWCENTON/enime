import assert from 'node:assert/strict';
import * as THREE from 'three';
import { StarAvenue, avenue } from '../../src/systems/star-avenue.ts';
import { PlayerVitality } from '../../src/systems/player-vitality.ts';
import { CampaignVegetation } from '../../src/rendering/campaign-vegetation.ts';
import { alejaWallModules } from '../../src/world/aleja-wall-layout.ts';
import { createAlejaWorld } from '../../src/world/aleja-geography.ts';

for (let mask = 0; mask < 32; mask++) {
  const stars = new StarAvenue();
  let collected = 0;
  for (const [i, p] of avenue.plates.entries()) {
    const hit = Boolean(mask & (1 << i));
    const lane = hit ? p.lane : p.lane > 0 ? -3.7 : 3.7;
    const before = stars.remaining;
    stars.advance(1.5, p.distance - 1, lane, p.distance + 1, lane);
    if (hit) collected++;
    assert.equal(stars.count, collected);
    assert.equal(stars.collected(i), hit);
    const expected =
      hit && collected === 3
        ? 6
        : Math.max(0, before - 1.5) + (hit && collected > 3 && before > 1.5 ? 1 : 0);
    assert.equal(stars.remaining, expected);
    stars.advance(0, p.distance, lane, p.distance, lane);
    assert.equal(stars.remaining, expected);
  }
  assert.equal(stars.next, -1);
  stars.advance(10, 125, 0, 130, 0);
  assert.equal(stars.remaining, 0);
}
const stars = new StarAvenue();
for (const p of avenue.plates.slice(0, 3))
  stars.advance(0.1, p.distance - 1, p.lane, p.distance + 1, p.lane);
const fourth = avenue.plates[3];
stars.advance(6.5, fourth.distance - 1, fourth.lane, fourth.distance + 1, fourth.lane);
assert.equal(stars.count, 4);
assert.equal(stars.remaining, 0.5);
const fifth = avenue.plates[4];
stars.advance(1.1, fifth.distance - 0.1, fifth.lane, fifth.distance + 0.1, fifth.lane);
assert.equal(stars.remaining, 0);

for (const front of [true, false]) {
  const vital = new PlayerVitality();
  vital.restore(100, 30);
  let bubble = true;
  const block = () => {
    const held = bubble;
    bubble = false;
    return held;
  };
  assert.equal(vital.takeAvenueDamage(0, 10, front, block).health, 0);
  assert.equal(bubble, front);
  assert.equal(vital.shield, front ? 20 : 30);
  vital.takeAvenueDamage(0, 40, true, block);
  assert.equal(vital.shield, 0);
  assert.equal(bubble, false);
  assert.equal(vital.hp, front ? 100 : 90);
}
const maps = [new THREE.Texture(), new THREE.Texture()];
const plant = { id: 'lipa', x: 0, y: 0, z: 0, yaw: 0, height: 6 };
const first = new CampaignVegetation(maps, [plant]);
const second = new CampaignVegetation(maps, [plant]);
const a = first.group.getObjectByName('Campaign.TreeTrunks');
const b = second.group.getObjectByName('Campaign.TreeTrunks');
assert.ok(a && b);
assert.equal(a.geometry, b.geometry);
assert.equal(a.material, b.material);
const crownA = first.group.getObjectByName('Campaign.TreeAtlas');
const crownB = second.group.getObjectByName('Campaign.TreeAtlas');
assert.equal(crownA.material, crownB.material);
let crownDisposed = 0;
crownA.material.addEventListener('dispose', () => crownDisposed++);
let disposed = 0;
a.geometry.addEventListener('dispose', () => disposed++);
first.dispose();
assert.equal(disposed, 0);
assert.equal(crownDisposed, 0);
second.dispose();
assert.equal(disposed, 1);
assert.equal(crownDisposed, 1);
const walls = alejaWallModules(createAlejaWorld());
for (let i = 1; i < walls.length; i++) assert.deepEqual(walls[i - 1].end, walls[i].start);
console.log(
  'PASS: all 32 star subsets, timing boundaries, shield priority, shared vegetation resource lifetime, continuous walls',
);
import { PlayerEquipment } from '../../src/systems/player-equipment.ts';
import { RewardSystem } from '../../src/systems/reward-system.ts';
import { initialProgression } from '../../src/progression.ts';
import { createPlayerImpactResolver } from '../../src/systems/player-vitality.ts';
import { campaignRegistry } from '../../src/campaign/campaign-registry.ts';
for (const order of [
  ['shield', 'boost-shield'],
  ['boost-shield', 'shield'],
]) {
  const vitality = new PlayerVitality();
  const equipment = new PlayerEquipment(initialProgression());
  const rewardSystem = new RewardSystem();
  for (const [i, reward] of order.entries()) {
    const result = rewardSystem.collect(
      { id: i, pair: i, reward, hp: 0, max: 30, unlocked: true },
      equipment.value,
      2,
      { hp: vitality.hp, shield: vitality.shield },
    );
    assert.ok(result);
    vitality.restore(result.hp, result.shield);
    equipment.boosts.collect(reward);
  }
  assert.equal(vitality.shield, 30);
  assert.equal(equipment.boosts.status.shield, true);
  const take = createPlayerImpactResolver(vitality, equipment, {
    sector: campaignRegistry.sector(2),
    playerCenter: { x: 0, y: 1, z: 0 },
    forward: { x: 0, y: 0, z: -1 },
    effect: () => {},
  });
  take(10, { x: 0, y: 1, z: -5 });
  assert.equal(vitality.shield, 20);
  assert.equal(equipment.boosts.status.shield, true);
  take(10, { x: 5, y: 1, z: 0 });
  assert.equal(vitality.shield, 20);
  assert.equal(equipment.boosts.status.shield, false);
  assert.equal(vitality.hp, 100);
  take(10, { x: 5, y: 1, z: 0 });
  assert.equal(vitality.hp, 90);
  assert.equal(vitality.shield, 20);
}
console.log(
  'PASS: both shield pickup orders via actual RewardSystem and front/side damage resolver',
);
