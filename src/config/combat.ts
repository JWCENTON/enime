export const combatConfig = Object.freeze({
  projectileSpeed: 30,
  projectileRange: 65,
  projectileRadius: 0.04,
  aimHorizontalRadians: Math.PI / 7,
  aimVerticalRadians: Math.PI / 5,
  aimTurnRate: 7,
  lateralSpeed: 8,
  maxLane: 3.7,
  bodyCenterRatio: 0.59,
  playerRadius: 0.45,
  capsuleLane: 2.4,
  capsuleHeight: 1.08,
  capsuleRadius: 0.92,
  initialScouts: 24,
  spawnGap: 34,
  spawnInterval: 4.5,
  maxThreats: 420,
  contactWarningSeconds: 1.5,
  telegraphSeconds: 0.9,
  deathEffectSeconds: 0.65,
  scoutSplashRadius: 1.5,
  droneFloorClearance: 0.5,
});

export const playerConfig = Object.freeze({
  humanHeight: 1.7,
  initialHealth: 100,
  initialDamage: 10,
  initialFireRate: 1.5,
  initialProjectiles: 1,
});
export const rewardConfig = Object.freeze({
  rateMultiplier: 1.25,
  damageMultiplier: 1.2,
  maxRate: 6.01,
  chapterMaxRate: 3.7,
  maxDamage: 80.01,
  chapterMaxDamage: 36,
  armorHealth: 20,
  healthBonus: 20,
  armorReduction: 0.05,
  maxArmorReduction: 0.5,
  shieldStrength: 30,
  repairHealth: 35,
  guardianHeal: 25,
});
export const droneProfiles = Object.freeze({
  scout: Object.freeze({
    radius: 0.42,
    health: 10,
    approachSpeed: 1.65,
    trackingSpeed: 2.8,
    attackSpeed: 4.1,
    impact: 7,
  }),
  heavy: Object.freeze({
    radius: 0.95,
    health: 300,
    approachSpeed: 2.5,
    trackingSpeed: 3.3,
    attackSpeed: 5.8,
    impact: 25,
  }),
  missile: Object.freeze({
    radius: 0.65,
    health: 70,
    approachSpeed: 2.5,
    trackingSpeed: 6,
    attackSpeed: 6,
    impact: 35,
  }),
});
export const flightConfig = Object.freeze({
  exitRange: 30,
  exitSeconds: 4,
  behindThreshold: 0.7,
  heavyTrackRange: 20,
  minimumTrackRange: 7,
  repositionRange: 9,
  telegraphRange: 11,
  approachAcceleration: 2,
  trackAcceleration: 5,
  commitAcceleration: 2.3,
  maxSpeed: 9,
  trackPrediction: 0.65,
  commitPrediction: 0.12,
});
export function validateCombatConfiguration() {
  for (const value of Object.values(combatConfig)) {
    if (!Number.isFinite(value) || value <= 0)
      throw new RangeError('Combat parameters must be finite and positive');
  }
  if (
    combatConfig.aimHorizontalRadians >= Math.PI / 2 ||
    combatConfig.aimVerticalRadians >= Math.PI / 2
  )
    throw new RangeError('Invalid aim cone');
  if (combatConfig.initialScouts >= combatConfig.maxThreats)
    throw new RangeError('Initial formation exceeds entity budget');
}
validateCombatConfiguration();
