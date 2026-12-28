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
  payloadReleased?: boolean;
}
export interface Barrier {
  id: number;
  pair: number;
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
