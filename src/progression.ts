import { campaignRegistry } from './campaign/campaign-registry.ts';
import { playerConfig, rewardConfig } from './config/combat.ts';
import { stageHeight } from './campaign.ts';
export type Reward =
  | 'rate'
  | 'damage'
  | 'double'
  | 'triple'
  | 'pierce'
  | 'explosive'
  | 'electricity'
  | 'regeneration'
  | 'armor'
  | 'health'
  | 'repair'
  | 'shield'
  | 'tactical'
  | 'exo'
  | 'mech'
  | 'flight';
export interface Progression {
  evolutionStage: number;
  physicalHeight: number;
  weaponType: string;
  weaponLevel: number;
  fireRate: number;
  projectileDamage: number;
  projectileCount: number;
  armorLevel: number;
  maxHealth: number;
  shieldLevel: number;
  technologyLevel: number;
  flightUnlocked: boolean;
  unlockedAbilities: string[];
}
export const initialProgression = (): Progression => ({
  evolutionStage: 1,
  physicalHeight: playerConfig.humanHeight,
  weaponType: 'Pistolet energ.',
  weaponLevel: 1,
  fireRate: playerConfig.initialFireRate,
  projectileDamage: playerConfig.initialDamage,
  projectileCount: playerConfig.initialProjectiles,
  armorLevel: 0,
  maxHealth: playerConfig.initialHealth,
  shieldLevel: 0,
  technologyLevel: 0,
  flightUnlocked: false,
  unlockedAbilities: [],
});
const caps = [2, 2.5, 3, 4, 5, 7, 10, 15, 25, 40, 60, 100];
export const heightLimit = (level: number) =>
  campaignRegistry.isAuthored(level) ? 2 : (caps[Math.floor((Math.max(1, level) - 1) / 5)] ?? 200);
export const rewardLabels: Record<Reward, string> = {
  rate: 'SZYBKOSTRZELNOŚĆ',
  damage: 'SILNIEJSZE POCISKI',
  double: 'PODWÓJNY STRZAŁ',
  triple: 'POTRÓJNY STRZAŁ',
  pierce: 'PRZEBICIE',
  explosive: 'AMUNICJA WYBUCHOWA',
  electricity: 'ŁUK ELEKTRYCZNY',
  regeneration: 'REGENERACJA TARCZY',
  armor: 'PANCERZ',
  health: 'ZDROWIE',
  repair: 'NAPRAWA',
  shield: 'TARCZA ENERGETYCZNA',
  tactical: 'PANCERZ BOJOWY',
  exo: 'EGZOSZKIELET',
  mech: 'LEKKI MECH',
  flight: 'LOT',
};
export const category = (r: Reward) =>
  ['rate', 'damage', 'double', 'triple', 'pierce', 'explosive', 'electricity'].includes(r)
    ? 'weapon'
    : ['armor', 'health', 'repair', 'shield', 'regeneration'].includes(r)
      ? 'defense'
      : ['tactical', 'exo', 'mech'].includes(r)
        ? 'evolution'
        : 'technology';
export function canReward(p: Progression, r: Reward, level: number) {
  if (r === 'rate')
    return (
      p.fireRate * rewardConfig.rateMultiplier <=
      (campaignRegistry.isAuthored(level) ? rewardConfig.chapterMaxRate : rewardConfig.maxRate)
    );
  if (r === 'damage')
    return (
      p.projectileDamage * rewardConfig.damageMultiplier <=
      (campaignRegistry.isAuthored(level) ? rewardConfig.chapterMaxDamage : rewardConfig.maxDamage)
    );
  if (r === 'tactical') return p.evolutionStage < 2 && heightLimit(level) >= 2;
  if (r === 'exo') return p.evolutionStage < 3 && heightLimit(level) >= 2.8;
  if (r === 'mech') return p.evolutionStage < 4 && heightLimit(level) >= 4;
  if (r === 'flight') return !p.flightUnlocked && heightLimit(level) >= 18;
  if (r === 'double') return p.projectileCount < 2;
  if (r === 'triple') return p.projectileCount < 3;
  if (r === 'regeneration') return p.shieldLevel > 0 && !p.unlockedAbilities.includes(r);
  if (r === 'pierce' || r === 'explosive' || r === 'electricity')
    return !p.unlockedAbilities.includes(r);
  return true;
}
export function applyReward(p: Progression, r: Reward, level: number) {
  if (!canReward(p, r, level)) return false;
  switch (r) {
    case 'rate':
      p.fireRate *= rewardConfig.rateMultiplier;
      p.weaponLevel++;
      break;
    case 'damage':
      p.projectileDamage *= rewardConfig.damageMultiplier;
      p.weaponLevel++;
      break;
    case 'double':
      p.projectileCount = 2;
      p.weaponLevel++;
      break;
    case 'triple':
      p.projectileCount = 3;
      p.weaponLevel++;
      break;
    case 'pierce':
    case 'explosive':
    case 'electricity':
      p.unlockedAbilities.push(r);
      p.weaponLevel++;
      break;
    case 'armor':
      p.armorLevel++;
      p.maxHealth += rewardConfig.armorHealth;
      break;
    case 'health':
      p.maxHealth += rewardConfig.armorHealth;
      break;
    case 'shield':
      p.shieldLevel += rewardConfig.shieldStrength;
      break;

    case 'tactical':
    case 'exo':
    case 'mech':
      p.evolutionStage = r === 'tactical' ? 2 : r === 'exo' ? 3 : 4;
      p.physicalHeight =
        p.evolutionStage <= 2
          ? playerConfig.humanHeight
          : Math.max(p.physicalHeight, stageHeight(p.evolutionStage));
      break;
    case 'flight':
      p.flightUnlocked = true;
      p.technologyLevel++;
      break;
    case 'regeneration':
      p.unlockedAbilities.push(r);
      p.technologyLevel++;
      break;
    case 'repair':
      break;
  }
  return true;
}
export const firstPairs: readonly [Reward, Reward][] = [
  ['rate', 'armor'],
  ['armor', 'double'],
  ['damage', 'shield'],
  ['tactical', 'repair'],
  ['triple', 'health'],
  ['pierce', 'shield'],
];

export const rewardDetails: Record<Reward, string> = {
  rate: '+25% strzałów/s',
  damage: '+20% obrażeń',
  double: '2 pociski naraz',
  triple: '3 pociski z rozrzutem',
  pierce: 'Przebija 1 cel',
  explosive: '50% obrażeń bliskim dronom',
  electricity: 'Łuk: 40% obrażeń sąsiadowi',
  regeneration: 'Odnawia 2 pkt tarczy/s',
  armor: '+20 HP · -5% obrażeń (maks. 50%)',
  health: '+20 maks. HP',
  repair: '+35 HP',
  shield: 'Pochłania 30 obrażeń',
  tactical: 'Pancerz bojowy',
  exo: 'Egzoszkielet',
  mech: 'Lekki mech',
  flight: 'Odblokowanie lotu',
};
