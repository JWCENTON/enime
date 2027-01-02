import { rewardConfig } from '../config/combat.ts';
import { avenue, isStarAvenue } from '../config/star-avenue.ts';
import { isWawelSlice } from '../config/stage-one';
import type { GameplayView } from '../rendering/gameplay-view.ts';
import { stageNames } from './stage-labels.ts';
import { campaignRegistry } from '../campaign/campaign-registry';
import { rewardLabels, rewardPresentation } from '../progression';

export class HUDController {
  private readonly nodes = new Map<string, HTMLElement>();
  private element(id: string) {
    let node = this.nodes.get(id);
    if (!node) {
      node = document.getElementById(id)!;
      this.nodes.set(id, node);
    }
    return node;
  }
  private text(id: string, value: string) {
    const node = this.element(id);
    if (node.textContent !== value) node.textContent = value;
  }
  private hidden(id: string, value: boolean) {
    const node = this.element(id);
    if (node.hidden !== value) node.hidden = value;
  }
  private width(id: string, value: number) {
    const node = this.element(id),
      percent = Math.max(0, Math.min(100, value)).toFixed(2) + '%';
    if (node.style.width !== percent) node.style.width = percent;
  }
  update(battle: GameplayView, previewArmor: number, replay = false, finalePending = false) {
    this.element('hud').classList.toggle('wawel-hud', isWawelSlice(battle.sector));
    this.updateBoss(battle);
    this.text(
      'level',
      'SEKTOR ' + battle.level + ' · ' + (battle.sector?.location ?? 'TRYB NIESKOŃCZONY'),
    );
    this.updateRadio(battle);
    this.text(
      'chapter-title',
      isWawelSlice(battle.sector)
        ? 'Gratulacje!'
        : campaignRegistry.isChapterEnd(battle.level)
          ? 'Kraków opuszczony · Kierunek Miechów'
          : 'Sektor zabezpieczony',
    );
    this.text(
      'next',
      replay
        ? 'Wróć do kampanii'
        : campaignRegistry.isChapterEnd(battle.level)
          ? 'Tryb nieskończony'
          : 'Następny sektor',
    );
    this.text('stage', battle.pilot.toUpperCase());
    this.updateBoosts(battle);
    this.updateStats(battle, previewArmor, replay, finalePending);
  }
  private updateBoss(battle: GameplayView) {
    const parts = battle.threats.filter((t) => t.bossPart);
    this.hidden('boss-hud', !parts.length);
    const shield = parts.find((t) => t.barrierHp)?.barrierHp ?? 0;
    const escorts = parts.find((t) => t.escortRemaining)?.escortRemaining ?? 0;
    this.text(
      'boss-name',
      battle.bossName.toUpperCase() +
        (shield > 0
          ? ' · OSŁONA ' + Math.ceil(shield)
          : escorts
            ? ` · Zniszcz eskortę ${escorts}/2`
            : ''),
    );
    this.element('boss-hud').classList.toggle('protected', shield > 0 || escorts > 0);
    this.width(
      'boss-health',
      shield > 0
        ? (100 * shield) / avenue.shieldHp
        : escorts
          ? 50 * escorts
          : parts.length
            ? (100 * parts.reduce((a, t) => a + t.hp, 0)) / parts.reduce((a, t) => a + t.max, 0)
            : 0,
    );
  }
  private updateRadio(battle: GameplayView) {
    const tutorial = isWawelSlice(battle.sector) && battle.time >= 12 && battle.time < 20;
    const openPairs = battle.barriers.filter(
      (b) =>
        b.unlocked &&
        battle.barriers.some(
          (other) =>
            other.id !== b.id &&
            other.pair === b.pair &&
            other.unlocked &&
            Math.abs(other.distanceMeters - battle.routeDistanceMeters) < 18,
        ),
    );
    const choiceTip = openPairs.length > 0;
    if (!choiceTip && this.updateStarRadio(battle)) return;
    const guardianTip =
      isWawelSlice(battle.sector) &&
      battle.threats.some((t) => t.bossPart === 'guardian' && t.hp === t.max);
    this.text(
      'radio',
      guardianTip
        ? 'Celuj w oko lub światła wirników'
        : choiceTip
          ? 'Wybierz jedną'
          : tutorial
            ? 'Wybierz jedną nagrodę. Rozbij szkło i przejdź przez nagrodę.'
            : (battle.sector?.radio ?? ''),
    );
    this.hidden('radio', battle.time > 5 && !tutorial && !guardianTip && !choiceTip);
  }
  private updateStarRadio(battle: GameplayView) {
    const stars = battle.stars;
    if (!stars) return false;
    const plate = avenue.plates[stars.next];
    const gap = plate ? plate.distance - battle.routeDistanceMeters : Infinity;
    if (stars.remaining <= 0 && (gap > avenue.preview || gap < -avenue.radius)) return false;
    this.text(
      'radio',
      stars.remaining > 0
        ? 'Impuls • Drony zatrzymane ' +
            Math.ceil(stars.remaining) +
            ' s' +
            (stars.extensionSeconds > 0 ? ' · +1 s' : '')
        : 'Przejdź po gwiazdach  ★ ' + stars.count + ' / ' + avenue.required,
    );
    this.hidden('radio', false);
    return true;
  }
  private updateBoosts(battle: GameplayView) {
    const boost = battle.temporaryBoosts;
    this.text(
      'temporary-boosts',
      [
        boost.pending === 'boost-double' ? 'Podwójny strzał · gotowy na strażnika' : '',
        boost.pending === 'boost-rate' ? 'Szybkostrzelność · gotowa na strażnika' : '',
        boost.shield ? '🛡 TARCZA ×1 · blokuje 1 trafienie' : '',
        boost.rateSeconds > 0 ? 'SZYBKOSTRZELNOŚĆ ' + Math.ceil(boost.rateSeconds) + ' s' : '',
        boost.doubleSeconds > 0 ? 'PODWÓJNY STRZAŁ ' + Math.ceil(boost.doubleSeconds) + ' s' : '',
      ]
        .filter(Boolean)
        .join(' · '),
    );
  }
  private updateStats(
    battle: GameplayView,
    previewArmor: number,
    replay: boolean,
    finalePending: boolean,
  ) {
    this.text(
      'energy',
      battle.progression.weaponType + ' · ' + battle.progression.projectileCount + '×',
    );
    this.text(
      'upgrades',
      'PANCERZ ' +
        Math.max(previewArmor, battle.progression.armorLevel) +
        ' · DMG ' +
        battle.damage.toFixed(1) +
        ' · ' +
        battle.progression.fireRate.toFixed(2) +
        '/s',
    );
    this.text(
      'hp-label',
      `ZDROWIE ${Math.ceil(battle.hp)}/${battle.maxHp}` +
        (battle.progression.shieldLevel > 0
          ? ` · ${battle.level === 2 ? '🧲' : 'Bariera'} ${Math.ceil(battle.shield)}/${battle.progression.shieldLevel}`
          : ''),
    );
    this.text(
      'distance-label',
      `DYSTANS ${Math.floor(battle.routeDistanceMeters)}/${Math.round(battle.routeLengthMeters)} m`,
    );
    this.width('hp', (100 * battle.hp) / battle.maxHp);
    this.text('hearts', '♥'.repeat(battle.lives) + '♡'.repeat(3 - battle.lives));
    this.width('progress', (100 * battle.routeDistanceMeters) / battle.routeLengthMeters);
    this.hidden(
      'notice',
      battle.transform <= 0 || (isWawelSlice(battle.sector) && battle.completed),
    );
    this.text('notice', this.noticeText(battle));
    this.hidden('defeat', !battle.ended);
    this.text('retry', battle.lives ? 'Ponów sektor' : 'Nowa kampania');
    const compact = isWawelSlice(battle.sector);
    this.hidden('complete', !battle.completed || finalePending);
    this.hidden('sector-medal', compact);
    this.hidden('sector-stats', compact);
    this.hidden('sector-objectives', compact);
    const granted = !replay && battle.temporaryBoosts.firstClearGranted;
    this.hidden('sector-reward', !granted);
    if (granted) this.text('sector-reward', '+5% do obrażeń pocisków na stałe');
    if (battle.completed) {
      const result = battle.objectives;
      this.text(
        'sector-stats',
        `DYSTANS ${Math.round(battle.routeLengthMeters)} m · ELIMINACJE KAMPANII ${battle.kills} · ŻYCIA ${battle.lives}`,
      );
      const labels = { bronze: 'BRĄZ', silver: 'SREBRO', gold: 'ZŁOTO' };
      this.text('sector-medal', labels[result.medal]);
      this.text(
        'sector-objectives',
        `${result.reward ? '✓' : '○'} Zdobądź 2 ulepszenia · ${result.vitality ? '✓' : '○'} Zachowaj 60% zdrowia`,
      );
    }
  }
  private noticeText(battle: GameplayView) {
    if (!battle.rewardNotice) return 'EWOLUCJA • ' + stageNames[Math.min(9, battle.stage - 1)];
    const reward = battle.rewardNotice as keyof typeof rewardLabels;
    if (isStarAvenue(battle.sector)) {
      if (reward === 'repair' && battle.guardianDefeat)
        return 'NAPRAWA ZA STRAŻNIKA · do +' + rewardConfig.guardianHeal + ' HP';
      if (reward === 'double' || reward === 'triple')
        return rewardLabels[reward] + ' · ' + battle.progression.projectileCount + '×';
    }
    const presentation = rewardPresentation(reward, battle.level);
    return presentation.label + ' · ' + presentation.detail;
  }
}
