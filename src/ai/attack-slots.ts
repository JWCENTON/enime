import type { Threat } from '../ascension-types.ts';
/** Each class has its own budget; missile warnings are independent of drone slots. */
export class AttackSlots {
  private scouts = 0;
  private heavies = 0;
  private readonly heavyLimit: number;
  private readonly scoutLimit: number;
  constructor(scoutLimit: number, threats: readonly Threat[]) {
    this.scoutLimit = scoutLimit;
    this.heavyLimit = Math.max(1, Math.floor(scoutLimit / 4));
    for (const threat of threats) if (this.engaging(threat)) this.reserve(threat);
  }
  private engaging(threat: Threat) {
    return (
      !threat.resolution &&
      !threat.bossPart &&
      threat.hp > 0 &&
      ['TRACK', 'ATTACK_TELEGRAPH', 'INTERCEPT'].includes(threat.state)
    );
  }
  available(threat: Threat) {
    if (threat.kind === 'missile') return true;
    return threat.kind === 'heavy' ? this.heavies < this.heavyLimit : this.scouts < this.scoutLimit;
  }
  reserve(threat: Threat) {
    if (threat.kind === 'scout') this.scouts++;
    else if (threat.kind === 'heavy') this.heavies++;
  }
}
