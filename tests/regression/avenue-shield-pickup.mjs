import assert from 'node:assert/strict';
import { ProjectileCombatSystem } from '../../src/systems/projectile-combat-system.ts';
import { straightWorld } from '../../src/world/world-space.ts';
import { RewardSystem } from '../../src/systems/reward-system.ts';
import { avenue } from '../../src/config/star-avenue.ts';
import { initialProgression } from '../../src/progression.ts';
const world = straightWorld(100);
for (const fps of [15, 30, 60, 120]) {
  const guardian = {
    id: 1,
    kind: 'heavy',
    bossPart: 'guardian',
    x: 0,
    y: 2,
    z: -10,
    hp: 170,
    max: 170,
    barrierHp: avenue.shieldHp,
    headingYaw: 0,
  };
  const scout = { id: 2, kind: 'scout', x: 2.5, y: 2, z: -10, hp: 10 };
  const rear = { id: 3, kind: 'scout', x: 0, y: 2, z: -15, hp: 10 };
  const threats = [guardian, scout, rear];
  const frame = {
    player: { x: 0, y: 1, z: 0 },
    world,
    previous: new Map(),
    threats,
    barriers: [],
    level: 2,
    avenue: true,
    nearby: () => threats,
    effect: () => {},
  };
  const system = new ProjectileCombatSystem();
  function fire(x, power, properties = {}) {
    let shots = [
      { x, y: 1, z: 0, vx: 0, vy: 0, vz: -30, power, remainingRange: 25, ...properties },
    ];
    for (let n = 0; n < fps * 2 && shots.length; n++) shots = system.advance(shots, 1 / fps, frame);
  }
  // Move the scout close enough for splash but outside the shield envelope.
  scout.x = 2.3;
  fire(2.4, 10, { explosive: true, electric: true });
  assert.equal(guardian.hp, 170);
  assert.equal(guardian.barrierHp, 100);
  assert.equal(scout.hp, 0);
  fire(0, 90, { penetration: 2 });
  assert.equal(guardian.barrierHp, 10);
  fire(0, 25, { penetration: 2, explosive: true });
  assert.equal(guardian.barrierHp, 0);
  assert.equal(guardian.hp, 170, 'no overkill damage through shield');
  assert.equal(rear.hp, 10, 'shield stops piercing, including the breaking shot');
  fire(0, 10);
  assert.equal(guardian.hp, 170);
  assert.equal(guardian.escortRemaining, 2);
  scout.hp = 10;
  fire(2.4, 10, { explosive: true, electric: true });
  assert.equal(guardian.hp, 170, 'escort lock also prevents adjacent splash and arc');
  guardian.escortRemaining = 1;
  fire(0, 10, { explosive: true, penetration: 2 });
  assert.equal(guardian.hp, 170);
  guardian.escortRemaining = 0;
  fire(0, 10);
  assert.equal(guardian.hp, 160);
}
for (const aligned of [true, false]) {
  const rewards = new RewardSystem();
  const progression = initialProgression();
  const capsule = {
    id: 1,
    pair: 1,
    reward: 'double',
    lane: -2.4,
    distanceMeters: 30,
    hp: 0,
    max: 30,
    unlocked: true,
  };
  const other = { ...capsule, id: 2, reward: 'shield', lane: 2.4 };
  const collect = (b) => rewards.collect(b, progression, 2, { hp: 100, shield: 0 });
  let barriers = rewards.nearby([capsule, other], aligned ? -2.4 : 0, 30, collect);
  barriers = rewards.nearby(barriers, -2.4, 33, collect);
  assert.equal(progression.projectileCount, aligned ? 2 : 1);
  assert.equal(rewards.claimedPairs.size, aligned ? 1 : 0);
  assert.equal(barriers.length, 0);
}
console.log(
  'PASS: shield splash, piercing/overkill, direct hull damage at 15/30/60/120 FPS; aligned pickup and skipped open capsule',
);
import { createThreat } from '../../src/ai/threat-factory.ts';
for (const damage of [10, 10.5]) {
  for (const [kind, archetype, expectedHp, hits] of [
    ['scout', 'scout', 10, 1],
    ['scout', 'flanker', 15, 2],
    ['heavy', 'heavy', 50, 5],
  ]) {
    for (const lane of [-3.7, 0, 3.7]) {
      const player = world.at(0, lane, 1);
      const threat = createThreat(
        kind,
        -27,
        lane,
        1.9,
        {
          world,
          routeDistance: 0,
          player,
          forward: world.forward(0),
          level: 2,
          avenue: true,
          healthScale: 3,
          population: 0,
          id: () => 1,
        },
        archetype,
      );
      assert.equal(threat.hp, expectedHp);
      Object.assign(threat, world.at(20, lane, 2));
      const system = new ProjectileCombatSystem();
      const frame = {
        player,
        world,
        previous: new Map(),
        threats: [threat],
        barriers: [],
        level: 2,
        avenue: true,
        nearby: () => [threat],
        effect: () => {},
      };
      for (let i = 0; i < hits; i++) {
        assert.ok(threat.hp > 0);
        const bolts = system.advance(
          [{ ...player, vx: 0, vy: 0, vz: -30, power: damage, remainingRange: 40 }],
          1,
          frame,
        );
        assert.equal(bolts.length, 0);
      }
      assert.ok(threat.hp <= 0);
    }
  }
}
console.log(
  'PASS: 10/10.5 damage needs 1/2/5 direct shots on scout/Wing/Bastion from all three lanes',
);
