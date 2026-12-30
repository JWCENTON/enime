import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import assert from 'node:assert/strict';
import { CampaignRegistry, campaignRegistry } from '../../src/campaign/campaign-registry.ts';
import { RewardRegistry, initialProgression, canReward } from '../../src/progression.ts';
const added = { ...campaignRegistry.sector(15), level: 16, routeId: 'test-only' };
const registry = new CampaignRegistry([
  ...campaignRegistry.chapters,
  {
    id: 'fixture',
    name: 'Fixture',
    sectors: [added],
    difficulty: {
      scale: () => ({ damage: 2, health: 3 }),
      initialAttackSlots: 2,
      progressionAttackSlots: 4,
    },
  },
]);
assert.equal(registry.lastLevel, 16);
assert.equal(registry.sector(16), added);
assert(registry.isChapterEnd(15));
assert(registry.isChapterEnd(16));
const rewards = new RewardRegistry({
  fixture: {
    category: 'technology',
    reserve: false,
    available: (p) => p.technologyLevel === 0,
    apply: (p) => {
      p.technologyLevel++;
    },
  },
});
const p = initialProgression();
assert(rewards.apply(p, 'fixture', 1));
assert(!rewards.apply(p, 'fixture', 1));
assert(canReward(p, 'rate', 1));
console.log('PASS: independent registry extension fixtures');

import { CampaignEncounterSystem } from '../../src/campaign/campaign-encounter-system.ts';
import { planRewardPairs } from '../../src/systems/reward-planner.ts';
const encounters = new CampaignEncounterSystem(registry);
encounters.reset(16);
let spawned = 0;
encounters.advance(
  0,
  1 / 30,
  1,
  () => {
    spawned++;
    return undefined;
  },
  () => 0.5,
);
assert(spawned > 0);
assert(planRewardPairs(16, initialProgression(), registry).length > 0);
import { selectWeapon } from '../../src/config/weapons.ts';
import { droneProfile, archetypes } from '../../src/config/enemy-archetypes.ts';
assert.equal(
  selectWeapon(initialProgression(), 1, [
    { model: 'test-only', muzzleLength: 1, available: () => true },
  ]).model,
  'test-only',
);
for (const [id, definition] of Object.entries(archetypes)) {
  const profile = droneProfile(definition.body, id);
  assert(profile.health > 0 && profile.approachSpeed > 0);
}

import { Ascension } from '../../src/ascension.ts';
const initial = new Ascension().save();
const simulation = scenarioSimulation(
  'kai',
  123,
  'HARD',
  { ...initial, level: 16 },
  undefined,
  registry,
);
assert.equal(simulation.config.health, 3);
assert.equal(simulation.config.damage, 2);
assert.equal(simulation.sector, added);
assert.equal(simulation.configureScenario, undefined);
const heavy = scenario(simulation).spawnThreat('heavy', -30, 0, 3);
assert.equal(heavy.max, droneProfile('heavy').health * 3);
simulation.step(1 / 60, 0);
assert(simulation.time > 0);
assert(simulation.barriers.length > 0);
