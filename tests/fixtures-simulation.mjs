import { Ascension } from '../src/ascension.ts';
const access = new WeakMap();
export function scenarioSimulation(pilot, seed, difficulty, saved, world, registry) {
  let capability;
  const battle = new Ascension(pilot, seed, difficulty, saved, world, registry, (value) => {
    capability = value;
  });
  access.set(battle, capability);
  return battle;
}
export function scenario(battle) {
  const value = access.get(battle);
  if (!value) throw new Error('Missing fixture capability');
  return value;
}
