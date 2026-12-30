import {
  Ascension,
  type SimulationDiagnostics,
  type Pilot,
  type Save,
  type LegacySave,
} from '../ascension.ts';
import { geographicWorld } from '../world/geography.ts';
import { campaignRegistry } from '../campaign/campaign-registry.ts';
const access = new WeakMap<Ascension, SimulationDiagnostics>();
export function createDiagnosticSimulation(pilot: Pilot, saved?: Save | LegacySave) {
  let diagnostics!: SimulationDiagnostics;
  const battle = new Ascension(
    pilot,
    12345,
    'HARD',
    saved,
    geographicWorld,
    campaignRegistry,
    (value) => {
      diagnostics = value;
    },
  );
  access.set(battle, diagnostics);
  return battle;
}
export function diagnosticAccess(battle: Ascension) {
  const diagnostics = access.get(battle);
  if (!diagnostics) throw new Error('Simulation was not created with diagnostic access');
  return diagnostics;
}
