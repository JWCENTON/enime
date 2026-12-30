import type { Ascension } from '../ascension';
import { campaignRegistry } from '../campaign/campaign-registry';
import { diagnosticAccess } from './simulation-access';
export class DeveloperControls {
  private immortal = false;
  private diagnostics = false;
  private armor = 0;
  private lod = -1;
  private map = false;
  get showDiagnostics() {
    return this.diagnostics;
  }
  get previewArmor() {
    return this.armor;
  }
  get lodOverride() {
    return this.lod;
  }
  get overview() {
    return this.map;
  }
  setInvulnerable(value: boolean) {
    this.immortal = value;
  }
  beforeStep(battle: Ascension) {
    if (this.immortal) diagnosticAccess(battle).configureScenario({ hp: battle.maxHp });
  }
  handle(event: KeyboardEvent, battle: Ascension, switchWorld: () => void) {
    switch (event.key) {
      case 'F2':
        this.armor = (this.armor + 1) % 11;
        break;
      case 'F3':
        this.diagnostics = !this.diagnostics;
        break;
      case 'F4':
        diagnosticAccess(battle).evolve(battle.stage + 1);
        break;
      case 'F5':
        this.lod = this.lod === 2 ? -1 : this.lod + 1;
        break;
      case 'F6':
        diagnosticAccess(battle).spawnThreat('heavy');
        break;
      case 'F7':
        diagnosticAccess(battle).spawnThreat('missile');
        break;
      case 'F8':
        diagnosticAccess(battle).configureScenario({
          level: (battle.level % campaignRegistry.lastLevel) + 1,
        });
        diagnosticAccess(battle).startLevel();
        switchWorld();
        break;
      case 'F9':
        this.immortal = !this.immortal;
        break;
      case 'F10':
        this.map = !this.map;
        break;
      default:
        return;
    }
    event.preventDefault();
  }
}
