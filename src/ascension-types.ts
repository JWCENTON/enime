import type { Archetype } from './config/enemy-archetypes.ts';
import type { FlightThreat } from './ai/drone-ai.ts';
import type { Projectile } from './physics/projectile-system.ts';
import type { Progression, Reward } from './progression.ts';
export type Pilot = 'kai' | 'nova';
export type ThreatKind = 'scout' | 'heavy' | 'missile';
export interface Threat extends FlightThreat {
  id: number;
  hp: number;
  max: number;
  startGap: number;
  bossPart?: string;
  guardianStrafe?: number;
  barrierHp?: number;
  guardianFlashUntil?: number;
  pulseSuspended?: boolean;
  guardianEscort?: boolean;
  escortRemaining?: number;
  escortGuardianId?: number;
  escortLane?: number;
  headingYaw?: number;
  laser?: Readonly<{
    phase: 'WARNING' | 'PULSE' | 'FADE';
    origin: Readonly<{ x: number; y: number; z: number }>;
    target: Readonly<{ x: number; y: number; z: number }>;
    until: number;
  }>;
  guardianPayloadReady?: boolean;
  payloadReleased?: boolean;
  arrivalRemaining?: number;
  initialScout?: boolean;
  environmentFlight?: Readonly<{ x: number; y: number; z: number }>;
}
export interface Barrier {
  id: number;
  pair: number;
  activation?: 'guardian';
  reward: Reward;
  y: number;
  lane: number;
  distanceMeters: number;
  x: number;
  z: number;
  hp: number;
  max: number;
  unlocked: boolean;
}
export type Bolt = Projectile;
export type ProjectileView = Readonly<Omit<Projectile, 'hitIds'>> & {
  readonly hitIds?: readonly number[];
};
export type ThreatView = Readonly<Omit<Threat, 'target' | 'approachDirection'>> & {
  readonly target: Readonly<Threat['target']>;
  readonly approachDirection?: Readonly<NonNullable<Threat['approachDirection']>>;
};
export interface Energy {
  x: number;
  y: number;
  z: number;
  value: number;
}
export interface Save {
  version: 2;
  chapterCompleted?: boolean;
  hp?: number;
  shield?: number;
  pilot: Pilot;
  level: number;
  lives: number;
  progression: Progression;
  lost: boolean;
  seed: number;
}
export interface LegacySave {
  version: 1;
  pilot: Pilot;
  level: number;
  lives: number;
  stage: number;
  energy: number;
  damage: number;
  lost: boolean;
  seed: number;
}

export interface ScenarioPosition {
  level?: number;
  distance?: number;
  hp?: number;
  threats?: Threat[];
  barriers?: Barrier[];
  bolts?: Bolt[];
  shield?: number;
  completed?: boolean;
  time?: number;
  x?: number;
  y?: number;
}
export interface SimulationDiagnostics {
  configureScenario(position: ScenarioPosition): void;
  applyScenarioReward(reward: Reward): boolean;
  configureScenarioEquipment(equipment: Partial<Progression>): void;
  prepareScenarioTime(time: number): void;
  setEncounterSource(source: () => void): void;
  resetAim(): void;
  lastProjectileBlocker(): Readonly<{ id?: string; kind?: string; distance: number }> | undefined;
  startLevel(): void;
  spawnThreat(
    kind: ThreatKind,
    z?: number,
    x?: number,
    y?: number,
    archetype?: Archetype,
  ): Threat | undefined;
  evolve(stage: number): void;
  collectReward(barrier: Barrier): boolean;
  random(): number;
}

export type CombatEffectKind = 'guardian-eye' | 'guardian-armor' | 'shield-block' | 'reward';
export interface Burst {
  x: number;
  y: number;
  z: number;
  age: number;
  size?: number;
  impact?: boolean;
  kind?: CombatEffectKind;
}
