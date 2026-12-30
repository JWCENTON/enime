import { campaignSnapshot } from './persistence/campaign-snapshot.ts';
import { isWawelSlice, stageOne, stageOneImpactScale } from './config/stage-one.ts';
import { CombatCoordinator } from './systems/combat-coordinator.ts';
import { PlayerVitality } from './systems/player-vitality.ts';
import { RewardSystem } from './systems/reward-system.ts';
import { PlayerMovementSystem } from './systems/player-movement-system.ts';
import { type Archetype } from './config/enemy-archetypes.ts';
import { combatConfig } from './config/combat.ts';
import { CombatEffectsBuffer } from './systems/combat-effects-buffer.ts';
import { sectorObjectives } from './campaign/sector-objectives.ts';
import { SectorRuntime } from './campaign/sector-runtime.ts';
import { CheckpointService } from './persistence/checkpoint-service.ts';
import { createSectorRewards, spawnInitialFormation } from './systems/sector-population.ts';
import type { WorldFactory } from './world/world-space.ts';
import { createThreat, activeThreatSpawner } from './ai/threat-factory.ts';
export { scoutHealth } from './ai/threat-factory.ts';
import { add } from './physics/vector.ts';
import type { Sector } from './campaign/encounter-types.ts';
import { campaignRegistry, type CampaignRegistry } from './campaign/campaign-registry.ts';
import { type ProgressionView } from './progression.ts';
import { loadEntryProgression } from './persistence/entry-progression.ts';
import { PlayerEquipment } from './systems/player-equipment.ts';
import { type Vec } from './steering.ts';
import { type Difficulty } from './config/difficulty.ts';
export type * from './ascension-types.ts';
import type {
  Pilot,
  ThreatKind,
  Threat,
  Barrier,
  Bolt,
  Save,
  LegacySave,
  SimulationDiagnostics,
  ScenarioPosition,
  CombatEffectKind,
  ThreatView,
  ProjectileView,
} from './ascension-types.ts';
export class Ascension {
  readonly #pilot: Pilot;
  get pilot() {
    return this.#pilot;
  }
  #levelValue = 1;
  get level(): number {
    return this.#levelValue;
  }
  readonly #vitality = new PlayerVitality();
  get lives(): number {
    return this.#vitality.lives;
  }
  #equipment: PlayerEquipment;
  get temporaryBoosts() {
    return this.#equipment.boosts.status;
  }
  get progression(): ProgressionView {
    return this.#equipment.effectiveRead;
  }
  get hp(): number {
    return this.#vitality.hp;
  }
  get shield(): number {
    return this.#vitality.shield;
  }
  #routeDistanceMetersValue = 0;
  get routeDistanceMeters(): number {
    return this.#routeDistanceMetersValue;
  }
  #time = 0;
  get time() {
    return this.#time;
  }
  #totalTime = 0;
  get totalTime() {
    return this.#totalTime;
  }
  #killsValue = 0;
  get kills(): number {
    return this.#killsValue;
  }
  #x = 0;
  get x() {
    return this.#x;
  }
  #y = 0;
  get y() {
    return this.#y;
  }
  #ended = false;
  get ended() {
    return this.#ended;
  }
  #completed = false;
  #guardianDefeat?: Readonly<Vec>;
  get guardianDefeat() {
    return this.#guardianDefeat;
  }
  get completed() {
    return this.#completed;
  }
  #transform = 0;
  get transform() {
    return this.#transform;
  }
  #threatsValue: Threat[] = [];
  get threats(): readonly ThreatView[] {
    return this.#threatsValue;
  }
  #barriersValue: Barrier[] = [];
  get barriers(): readonly Readonly<Barrier>[] {
    return this.#barriersValue;
  }
  #boltsValue: Bolt[] = [];
  get bolts(): readonly ProjectileView[] {
    return this.#boltsValue;
  }
  readonly #rewards: RewardSystem;
  get claimedPairs() {
    return this.#rewards.claimedPairs;
  }
  #rewardNotice = '';
  get rewardNotice() {
    return this.#rewardNotice;
  }
  readonly #effects = new CombatEffectsBuffer();
  get bursts() {
    return this.#effects.bursts;
  }
  get resolutions() {
    return this.#combat.resolutions;
  }
  readonly #movement = new PlayerMovementSystem();
  get combatStatistics() {
    return this.#combat.stats.snapshot();
  }
  readonly #runtime: SectorRuntime;
  readonly #checkpoints: CheckpointService;
  readonly #combat = new CombatCoordinator();
  get objectives() {
    return sectorObjectives(this.claimedPairs.size, this.hp, this.maxHp);
  }
  get bossName() {
    return this.#runtime.encounters.bossName;
  }
  get bossParts() {
    return this.#runtime.encounters.bossParts;
  }
  get bossCore() {
    return this.#runtime.encounters.bossCore;
  }
  get aim(): Readonly<Pick<CombatCoordinator['weapons']['aim'], 'direction' | 'selectedTarget'>> {
    return this.#combat.weapons.aim;
  }
  get shotsFired() {
    return this.#combat.weapons.shotsFired;
  }
  get environmentEvents() {
    return this.#runtime.environment.views;
  }
  get world() {
    return this.#runtime.world;
  }
  readonly #difficulty: Difficulty;
  get difficulty() {
    return this.#difficulty;
  }
  constructor(
    pilot: Pilot = 'kai',
    seed = 12345,
    difficulty: Difficulty = 'HARD',
    saved?: Save | LegacySave,
    worldFactory?: WorldFactory,
    registry: CampaignRegistry = campaignRegistry,
    installDiagnostics?: (access: SimulationDiagnostics) => void,
  ) {
    this.#runtime = new SectorRuntime(saved?.seed ?? seed, registry, worldFactory);
    this.#rewards = new RewardSystem(registry);
    this.#checkpoints = new CheckpointService(registry);
    this.#difficulty = difficulty;
    this.#pilot = saved?.pilot ?? pilot;
    if (saved) {
      this.#levelValue = saved.level;
      this.#vitality.restoreLives(saved.lives);
    }
    this.#equipment = new PlayerEquipment(loadEntryProgression(saved));
    this.#startLevel(saved?.version === 2 ? saved.hp : undefined);
    this.#vitality.restoreEntry(saved, this.maxHp, this.#equipment.value.shieldLevel);
    this.#checkpoints.capture(this.save());
    installDiagnostics?.({
      configureScenario: this.#configureScenario.bind(this),
      applyScenarioReward: (reward) =>
        this.#equipment.apply(reward, this.level, this.#runtime.registry),
      configureScenarioEquipment: (equipment) => this.#equipment.configure(equipment),
      prepareScenarioTime: (time) => {
        this.#time = time;
        this.#runtime.encounters.primeScenario(time);
      },
      setEncounterSource: this.#runtime.overrideEncounters.bind(this.#runtime),
      resetAim: () => this.#combat.weapons.aim.reset(this.forward),
      lastProjectileBlocker: () => this.#combat.lastProjectileBlocker,
      startLevel: this.#startLevel.bind(this),
      spawnThreat: activeThreatSpawner(this.#spawnThreat.bind(this)),
      evolve: (stage) => {
        if (this.#equipment.evolve(stage, !!this.sector)) this.#transform = 2;
      },
      collectReward: this.#collectReward.bind(this),
      random: this.#runtime.random.bind(this.#runtime),
    });
    this.restoreEntryOutcome(saved);
  }
  private restoreEntryOutcome(saved?: Save | LegacySave) {
    this.#ended = saved?.lost ?? false;
    if (this.ended) this.#vitality.restoreHealth(0);
    if (saved?.version === 2 && saved.chapterCompleted) {
      this.#completed = true;
      this.#routeDistanceMetersValue = this.routeLengthMeters;
      this.#threatsValue = [];
      this.#barriersValue = [];
      this.#boltsValue = [];
    }
  }
  get stage() {
    return this.#equipment.value.evolutionStage;
  }
  get physicalHeight() {
    return this.#equipment.value.physicalHeight;
  }
  get damage() {
    return this.#equipment.value.projectileDamage;
  }
  get maxHp() {
    return this.#equipment.value.maxHealth;
  }
  get flying() {
    return this.#equipment.value.flightUnlocked;
  }
  get routeLengthMeters() {
    return this.world.route.length;
  }
  get sector(): Sector | undefined {
    return this.#runtime.registry.sector(this.level);
  }
  get config() {
    return this.#runtime.config(this.level);
  }
  get playerFoot(): Vec {
    return this.world.at(this.routeDistanceMeters, this.x, this.y);
  }
  get playerCenter(): Vec {
    const y = this.physicalHeight * combatConfig.bodyCenterRatio;
    return add(this.playerFoot, { x: 0, y, z: 0 });
  }
  get forward(): Vec {
    return this.world.forward(this.routeDistanceMeters);
  }
  #startLevel(entryHealth?: number) {
    this.#runtime.begin(this.level);
    this.#equipment.boosts.reset();
    this.#time = 0;
    this.#routeDistanceMetersValue = 0;
    this.#x = 0;
    this.#y = 0;
    this.#runtime.resetEncounters(this.level);
    this.#combat.stats.reset();
    if (this.sector) this.#equipment.restrictToHuman();
    this.#vitality.restore(entryHealth ?? this.maxHp, this.#equipment.value.shieldLevel);
    this.#rewards.reset();
    this.#ended = false;
    this.#completed = false;
    this.#guardianDefeat = undefined;
    this.#threatsValue = [];
    this.#boltsValue = [];
    this.#effects.reset();
    this.#combat.weapons.reset(this.forward);
    spawnInitialFormation(
      this.#spawnThreat.bind(this),
      () => this.#runtime.random(),
      isWawelSlice(this.sector) ? stageOne.initialScouts : undefined,
    );
    this.#barriersValue = createSectorRewards(
      this.level,
      this.#equipment.value,
      this.world,
      () => this.#runtime.nextId(),
      this.#runtime.registry,
      this.hp,
    );
  }
  #spawnThreat(
    kind: ThreatKind,
    z = -40,
    x = (this.#runtime.random() - 0.5) * 8,
    y = 1 + this.#runtime.random() * 2,
    archetype?: Archetype,
  ) {
    const threat = createThreat(
      kind,
      z,
      x,
      y,
      {
        world: this.world,
        routeDistance: this.routeDistanceMeters,
        player: this.playerCenter,
        forward: this.forward,
        level: this.level,
        healthScale: this.config.health,
        population: this.#threatsValue.length,
        limit: isWawelSlice(this.sector) ? stageOne.maxThreats : undefined,
        oneHitScouts: isWawelSlice(this.sector),
        id: () => this.#runtime.nextId(),
      },
      archetype,
    );
    if (threat) this.#threatsValue.push(threat);
    return threat;
  }
  #collectReward(b: Barrier) {
    const result = this.#rewards.collect(b, this.#equipment.value, this.level, {
      hp: this.hp,
      shield: this.shield,
    });
    if (!result) return false;
    this.#equipment.changed();
    if (isWawelSlice(this.sector)) this.#equipment.boosts.collect(b.reward, b.activation);
    this.#vitality.restore(result.hp, result.shield);
    this.#rewardNotice = b.reward;
    this.#transform = 2;
    return true;
  }
  save(): Save {
    return campaignSnapshot(this, this.#equipment.value, this.#runtime.entrySeed);
  }
  persistent(): Save {
    return this.#checkpoints.persistent(this.save(), this.completed, this.#runtime.randomState);
  }
  #configureScenario(position: ScenarioPosition) {
    if (position.level !== undefined) this.#levelValue = position.level;
    if (position.distance !== undefined) this.#routeDistanceMetersValue = position.distance;
    if (position.hp !== undefined) this.#vitality.restoreHealth(position.hp);
    if (position.shield !== undefined) this.#vitality.restoreShield(position.shield);
    if (position.threats) this.#threatsValue = position.threats;
    if (position.barriers) this.#barriersValue = position.barriers;
    if (position.bolts) this.#boltsValue = position.bolts;
    if (position.completed !== undefined) this.#completed = position.completed;
    if (position.time !== undefined) this.#time = position.time;
    if (position.x !== undefined) this.#x = position.x;
    if (position.y !== undefined) this.#y = position.y;
  }
  restart() {
    if (this.completed || this.ended) return false;
    this.#vitality.consumeLife();
    this.#ended = true;
    return this.retry();
  }
  retry() {
    if (!this.ended || !this.lives) return false;
    const e = this.#checkpoints.restore();
    this.#equipment.restore(structuredClone(e.progression));
    this.#runtime.restoreSeed(e.seed);
    this.#startLevel(e.hp);
    this.#vitality.restore(e.hp ?? this.maxHp, e.shield ?? this.#equipment.value.shieldLevel);
    return true;
  }
  next() {
    if (!this.completed) return false;
    const x = this.x,
      y = this.y,
      hp = this.hp,
      shield = this.shield;
    this.#levelValue++;
    this.#startLevel(hp);
    this.#x = x;
    this.#y = y;
    this.#vitality.restore(hp, shield);
    this.#checkpoints.capture(this.save());
    return true;
  }
  private advancePlayer(dt: number, targetX: number, targetY: number) {
    const previous = this.playerCenter;
    const position = this.#movement.advance(
      this.world,
      { distance: this.routeDistanceMeters, lane: this.x, altitude: this.y },
      dt,
      targetX,
      targetY,
      this.flying,
      this.physicalHeight,
    );
    this.#routeDistanceMetersValue = position.distance;
    this.#x = position.lane;
    this.#y = position.altitude;
    this.#time += dt;
    this.#equipment.boosts.advance(this.#time);
    this.#totalTime += dt;
    this.#transform = Math.max(0, this.transform - dt);
    return previous;
  }
  private combatFrame() {
    return {
      playerCenter: this.playerCenter,
      playerFoot: this.playerFoot,
      forward: this.forward,
      world: this.world,
      config: this.config,
      routeDistanceMeters: this.routeDistanceMeters,
      routeLengthMeters: this.routeLengthMeters,
      sector: this.sector,
      x: this.x,
      level: this.level,
      chapterDifficulty: this.#runtime.registry.difficulty(this.level),
      threats: this.#threatsValue,
      barriers: this.#barriersValue,
      bolts: this.#boltsValue,
      progression: this.#equipment.combatForEncounter(this),
      effect: this.effect.bind(this),
      nextId: () => this.#runtime.nextId(),
    };
  }
  get projectileResolutions() {
    return this.#combat.projectileResolutions;
  }
  private effect(point: Vec, size?: number, impact = false, kind?: CombatEffectKind) {
    this.#effects.add(point, size, impact, kind);
  }
  private collectNearbyRewards() {
    this.#barriersValue = this.#rewards.nearby(
      this.#barriersValue,
      this.x,
      this.routeDistanceMeters,
      (b) => {
        if (this.#collectReward(b)) this.effect(b, 1.2, false, 'reward');
      },
    );
  }
  step(
    dt: number,
    targetX: number,
    targetY = 0,
    visible?: (t: Threat) => boolean,
    obstacle?: (x: number, y: number, z: number, radius: number) => boolean,
  ) {
    if (this.ended || this.completed || dt <= 0) return;
    if (this.#equipment.value.unlockedAbilities.includes('regeneration'))
      this.#vitality.restoreShield(
        Math.min(this.#equipment.value.shieldLevel, this.shield + 2 * dt),
      );
    const previousPlayer = this.advancePlayer(dt, targetX, targetY);
    const difficulty =
      this.difficulty === 'NORMAL' ? 0.78 : this.difficulty === 'NIGHTMARE' ? 1.25 : 1;
    this.#runtime.advance(this.time, dt, difficulty, this.#spawnThreat.bind(this));
    const frame = this.combatFrame();
    this.#runtime.environment.advance(frame, dt, this.#spawnThreat.bind(this));
    const previous = this.#combat.advanceDrones(frame, dt, previousPlayer, difficulty, visible);
    this.#combat.releaseDronePayloads(frame);
    this.#combat.aimAndFire(frame, dt);
    this.#boltsValue = this.#combat.advanceShots(frame, dt, previous, obstacle);
    this.#threatsValue = this.#combat.resolveContacts(
      {
        ...frame,
        height: this.physicalHeight,
        damageScale: isWawelSlice(this.sector)
          ? stageOneImpactScale(this.time)
          : this.config.damage,
        destroyPart: (part) =>
          this.#runtime.encounters.destroyPart(part, this.#spawnThreat.bind(this)),
        onBossDefeated: (threat) => {
          if (threat.bossPart === 'guardian') {
            this.#guardianDefeat = Object.freeze({ x: threat.x, y: threat.y, z: threat.z });
          }
          this.#vitality.heal(25, this.maxHp);
          this.#rewardNotice = 'repair';
          this.#transform = 2;
        },
        onKill: () => this.#killsValue++,
        takeDamage: (impact) =>
          this.#equipment.boosts.blockImpact()
            ? (this.effect(this.playerCenter, 0.1, false, 'shield-block'),
              { health: 0, shield: impact })
            : this.#vitality.takeDamage(this.#equipment.value.armorLevel, impact),
      },
      previous,
      previousPlayer,
      difficulty,
    );
    this.collectNearbyRewards();
    this.#effects.advance(dt);
    if (this.hp <= 0) {
      this.#vitality.restoreHealth(0);
      this.#ended = true;
      this.#vitality.consumeLife();
    } else if (
      this.#runtime.encounters.canFinish(this.routeDistanceMeters >= this.routeLengthMeters)
    ) {
      if (isWawelSlice(this.sector)) this.#equipment.firstClear();
      this.#completed = true;
    }
  }
}
