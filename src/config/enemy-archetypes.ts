import { droneProfiles } from './combat.ts';

export interface EnemyDefinition {
  readonly body: 'scout' | 'heavy';
  readonly speed: number;
  readonly health: number;
  readonly impact: number;
  readonly prediction: number;
  readonly warning: number;
}
export const archetypes = {
  scout: { body: 'scout', speed: 1, health: 1, impact: 1, prediction: 1, warning: 1 },
  flanker: { body: 'scout', speed: 1.15, health: 1, impact: 1, prediction: 1.2, warning: 1 },
  kamikaze: { body: 'scout', speed: 1.3, health: 0.8, impact: 1.6, prediction: 0.5, warning: 1.3 },
  heavy: { body: 'heavy', speed: 1, health: 1, impact: 1, prediction: 1, warning: 1 },
  hunter: { body: 'scout', speed: 1.2, health: 1.4, impact: 1.2, prediction: 1.8, warning: 1 },
  shield: { body: 'heavy', speed: 0.75, health: 0.55, impact: 0.65, prediction: 0.6, warning: 1 },
  sniper: { body: 'scout', speed: 0.65, health: 1.2, impact: 1.1, prediction: 1.4, warning: 1.5 },
  carrier: { body: 'heavy', speed: 0.65, health: 1.1, impact: 0.8, prediction: 0.7, warning: 1.4 },
  elite: { body: 'heavy', speed: 1.25, health: 1.3, impact: 1.3, prediction: 1.4, warning: 1.2 },
} as const satisfies Record<string, EnemyDefinition>;
export type Archetype = keyof typeof archetypes;
function scaleProfile(kind: keyof typeof droneProfiles, variant: EnemyDefinition) {
  const base = droneProfiles[kind];
  return {
    ...base,
    approachSpeed: base.approachSpeed * variant.speed,
    trackingSpeed: base.trackingSpeed * variant.speed,
    attackSpeed: base.attackSpeed * variant.speed,
    impact: base.impact * variant.impact,
    health: base.health * variant.health,
  };
}
type Profile = Readonly<ReturnType<typeof scaleProfile>>;
const profileCache = {
  scout: new Map<string, Profile>(),
  heavy: new Map<string, Profile>(),
  missile: new Map<string, Profile>(),
};
for (const kind of ['scout', 'heavy', 'missile'] as const) {
  for (const [id, variant] of Object.entries(archetypes))
    profileCache[kind].set(id, Object.freeze(scaleProfile(kind, variant)));
}
export function droneProfile(
  kind: keyof typeof droneProfiles,
  archetype?: Archetype,
  definition?: EnemyDefinition,
) {
  if (definition) return scaleProfile(kind, definition);
  return profileCache[kind].get(archetype ?? 'scout') ?? scaleProfile(kind, archetypes.scout);
}
export function waveArchetype(level: number, index: number, wave: number): Archetype {
  const unlocked: readonly [number, Archetype][] = [
    [2, 'flanker'],
    [3, 'kamikaze'],
    [4, 'hunter'],
    [5, 'heavy'],
    [6, 'shield'],
    [8, 'sniper'],
    [10, 'carrier'],
    [13, 'elite'],
  ];
  const choices = unlocked.filter(([minimum]) => level >= minimum);
  return index % 3 === 0 && choices.length
    ? choices[(wave + Math.floor(index / 3)) % choices.length][1]
    : 'scout';
}

/** Heavy hulls lead occasional escort waves; the remaining slots are light craft. */
export function campaignWaveArchetype(level: number, index: number, wave: number): Archetype {
  const heavy: Archetype[] = ['heavy'];
  if (level >= 6) heavy.push('shield');
  if (level >= 10) heavy.push('carrier');
  if (level >= 13) heavy.push('elite');
  if (level >= 5 && wave % 4 === 0 && index === 0)
    return heavy[Math.floor(wave / 4) % heavy.length];
  const variant = waveArchetype(level, index, wave);
  return archetypes[variant].body === 'heavy' ? 'scout' : variant;
}
