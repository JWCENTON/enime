import type { PlayerEquipment } from './player-equipment.ts';
import type { Sector } from '../campaign/encounter-types.ts';
import type { Vec } from '../steering.ts';
import { isFrontalSource } from '../physics/vector.ts';
import { isStarAvenue } from '../config/star-avenue.ts';
import type { Save, LegacySave } from '../ascension-types.ts';
import { applyImpact } from './damage-system.ts';
/** Owns pilot vitality and campaign life accounting. */
export class PlayerVitality {
  private health = 100;
  private protection = 0;
  private remainingLives = 3;
  get hp() {
    return this.health;
  }
  get shield() {
    return this.protection;
  }
  get lives() {
    return this.remainingLives;
  }
  restore(hp: number, shield: number) {
    this.health = hp;
    this.protection = shield;
  }
  restoreEntry(saved: Save | LegacySave | undefined, maxHp: number, maxShield: number) {
    if (saved?.version === 2)
      this.restore(
        Math.min(maxHp, saved.hp ?? maxHp),
        Math.min(maxShield, saved.shield ?? maxShield),
      );
  }
  restoreHealth(value: number) {
    this.health = value;
  }
  restoreShield(value: number) {
    this.protection = value;
  }
  restoreLives(value: number) {
    this.remainingLives = value;
  }
  heal(amount: number, maximum: number) {
    this.health = Math.min(maximum, this.health + amount);
  }
  consumeLife() {
    this.remainingLives = Math.max(0, this.remainingLives - 1);
  }
  takeDamage(armor: number, impact: number) {
    const result = applyImpact({ hp: this.hp, shield: this.shield }, armor, impact);
    const damage = {
      health: Math.min(this.hp, Math.max(0, this.hp - result.hp)),
      shield: Math.max(0, this.shield - result.shield),
    };
    this.health = result.hp;
    this.protection = result.shield;
    return damage;
  }
  takeAvenueDamage(armor: number, impact: number, frontal: boolean, block: () => boolean) {
    const absorbed = frontal ? Math.min(this.shield, impact) : 0;
    this.protection -= absorbed;
    const remaining = impact - absorbed;
    if (remaining <= 0 || block()) return { health: 0, shield: absorbed + remaining };
    const result = applyImpact({ hp: this.hp, shield: 0 }, armor, remaining);
    const health = Math.min(this.hp, Math.max(0, this.hp - result.hp));
    this.health = result.hp;
    return { health, shield: absorbed };
  }
}

/** Directional shield policy is shared by contact and laser damage. */
export function resolvePlayerImpact(
  vitality: PlayerVitality,
  armor: number,
  impact: number,
  block: () => boolean,
  frontal?: boolean,
) {
  if (frontal !== undefined) return vitality.takeAvenueDamage(armor, impact, frontal, block);
  return block() ? { health: 0, shield: impact } : vitality.takeDamage(armor, impact);
}

export function createPlayerImpactResolver(
  vitality: PlayerVitality,
  equipment: PlayerEquipment,
  frame: {
    sector?: Sector;
    playerCenter: Vec;
    forward: Vec;
    effect: (point: Vec, size: number, impact: boolean, kind: 'shield-block') => void;
  },
) {
  return (impact: number, source?: Vec) =>
    resolvePlayerImpact(
      vitality,
      equipment.value.armorLevel,
      impact,
      () => {
        if (!equipment.boosts.blockImpact()) return false;
        frame.effect(frame.playerCenter, 0.1, false, 'shield-block');
        return true;
      },
      isStarAvenue(frame.sector) && source
        ? isFrontalSource(source, frame.playerCenter, frame.forward)
        : undefined,
    );
}
