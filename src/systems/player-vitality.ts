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
}
