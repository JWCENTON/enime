import { diagnosticAccess } from './simulation-access.ts';
import type { Ascension } from '../ascension.ts';
import { archetypes, waveArchetype } from '../config/enemy-archetypes.ts';
export function configureBenchmark(battle: Ascension, population: number, variant = 'scout') {
  if (!Number.isInteger(population) || population < 0 || population > 300)
    throw new RangeError('Benchmark population');
  if (variant === 'projectiles') {
    diagnosticAccess(battle).configureScenarioEquipment({
      fireRate: 6,
      projectileCount: 3,
      unlockedAbilities: ['pierce'],
    });
  }
  diagnosticAccess(battle).configureScenario({ threats: [] });
  diagnosticAccess(battle).configureScenario({ barriers: [] });
  const refresh = () => {
    for (
      let i = battle.threats.length, tries = 0;
      i < population && tries < population * 3;
      tries++
    ) {
      const slot = Math.floor(diagnosticAccess(battle).random() * 300);
      const archetype = variant === 'mixed' ? waveArchetype(15, i, slot) : undefined;
      if (
        diagnosticAccess(battle).spawnThreat(
          variant === 'heavy'
            ? 'heavy'
            : archetype
              ? archetypes[archetype].body
              : variant === 'explosions'
                ? 'missile'
                : 'scout',
          -18 - Math.floor(slot / 12) * 1.6,
          ((slot % 12) - 5.5) * 1.3,
          1 + diagnosticAccess(battle).random() * 4,
          archetype,
        )
      )
        i++;
    }
  };
  diagnosticAccess(battle).setEncounterSource(refresh);
  refresh();
}
