export type GamePhase = 'title' | 'playing' | 'perk-select' | 'urn-select' | 'paused' | 'gameover';

export type WeaponId = 'lanca' | 'garlacz' | 'gwiazda' | 'kadzielnica' | 'grimoire' | 'kusza' | 'berlo';

export type ShrineKind = 'krew' | 'lampa' | 'czas';

export type ClassId = 'lowca' | 'inkwizytor' | 'okultysta';

export type BellType = 'ogien' | 'kosci' | 'cisza';

export type DifficultyId = 'pokutnik' | 'inkwizytor' | 'zacmienie';

export type MetaUpgradeId = 'hp' | 'dmg' | 'crit' | 'bell';

export type AiPhase = 'approach' | 'windup' | 'commit' | 'recovery';

export type PactId = 'none' | 'krew' | 'zacmienie' | 'horda';

export interface PactDef {
  id: PactId;
  name: string;
  benefit: string;
  curse: string;
  dmgMult: number;
  dmgTakenMult: number;
  critBonus: number;
  lightDrainMult: number;
  enemyBudgetMult: number;
  rewardMult: number;
  accent: string;
}

export type EnemyKind =
  | 'kultysta'
  | 'akolita'
  | 'rzeznik'
  | 'upior'
  | 'herold'
  | 'straznik'
  | 'dzwonnik'
  | 'pijawka'
  | 'ropucha'
  | 'cherub'
  | 'zjawa'
  | 'monolit'
  | 'kat'
  | 'stonoga'
  | 'gigant'
  | 'miniboss'
  | 'przeor';

export type CutsceneKind = 'intro' | 'miniboss' | 'boss';

export interface CutsceneState {
  kind: CutsceneKind;
  eyebrow: string;
  title: string;
  subtitle: string;
  progress: number; // 0..1
  accent: string;
}

export interface BestiaryEntry {
  kind: EnemyKind;
  name: string;
  role: string;
  threat: 1 | 2 | 3 | 4 | 5;
  fromStage: number;
  lore: string;
  counter: string;
  accent: string;
}

export type StatusType = 'bleed' | 'blight' | 'burn' | 'dread' | 'mark' | 'stagger';

export type ArenaEventMode = 'survive' | 'seal' | 'miniboss' | 'eye' | 'boss';

export type ResolveKind = 'none' | 'affliction' | 'virtue';

export interface DifficultyDef {
  id: DifficultyId;
  name: string;
  desc: string;
  hpMult: number;
  dmgMult: number;
  speedMult: number;
  spawnMult: number; // < 1 means faster spawns
  aggressionMult: number; // < 1 means shorter enemy cooldowns
  ashMult: number;
  accent: string;
}

export interface MetaUpgradeDef {
  id: MetaUpgradeId;
  name: string;
  desc: string;
  maxRank: number;
  baseCost: number;
  costStep: number;
  perRankLabel: string;
}

export interface ResolveState {
  kind: ResolveKind;
  name: string;
  desc: string;
  dmgMult: number;
  critBonus: number;
  speedMult: number;
  sanityDrainMult: number;
  dmgTakenMult: number;
  bellGainMult: number;
}

export interface StatusEffects {
  bleed: number;
  blight: number;
  burn: number;
  dread: number;
  mark: number;
  stagger: number;
}

export interface WeaponDef {
  id: WeaponId;
  slot: number;
  name: string;
  evolvedName: string;
  role: string;
  damage: number;
  fireRate: number;
  pellets: number;
  spread: number;
  range: number;
  projSpeed: number;
  projSize: number;
  altCostSanity: number;
  altCooldown: number;
  specialName: string;
  specialCooldown: number;
  pierce: number;
  isHitscan?: boolean;
  isChainLightning?: boolean;
  applyStatus?: StatusType;
  lightRestore?: number;
  knockback: number;
  recoil: number;
  color: number;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  title: string;
  maxHp: number;
  maxSanity: number;
  speed: number;
  baseCrit: number;
  startWeapon: WeaponId;
  passiveLabel: string;
}

export interface BellDef {
  id: BellType;
  name: string;
  effect: string;
  accent: string;
  unlockLevel: number;
}

export type PerkRarity = 'zwykly' | 'relikt' | 'przeklety';

export interface PerkDef {
  id: string;
  name: string;
  rarity: PerkRarity;
  effect: string;
  dmgMult?: number;
  critBonus?: number;
  maxHpBonus?: number;
  speedMult?: number;
  bellGainMult?: number;
  transmuteMult?: number;
  lightDrainMult?: number;
  sanityDrainMult?: number;
  darkDmgBonus?: number;
  lifestealOnKill?: number;
  markBonus?: number;
  burnDmgBonus?: number;
  bleedOnCrit?: boolean;
  shieldOnBell?: number;
  dmgTakenMult?: number;
}

export interface ResonanceDef {
  id: string;
  name: string;
  requires: [string, string];
  effect: string;
}

export interface UrnChoice {
  id: 'kosc' | 'zar' | 'pustka';
  name: string;
  subtitle: string;
  risk: string;
  accent: string;
}

export interface MetaProgress {
  level: number;
  xp: number;
  ashes: number;
  runsCompleted: number;
  totalKills: number;
  lastRelicId: string | null;
  upgrades: Record<MetaUpgradeId, number>;
}

export interface StageConfig {
  stage: number;
  totalStages: number;
  wave: number;
  mode: ArenaEventMode;
  targetKills: number;
  targetSeals: number;
  surviveSeconds: number;
  enemyBudget: number;
  bossName?: string;
}

export interface ArenaPlatform {
  id: string;
  shape: 'box' | 'circle';
  x: number;
  z: number;
  halfW?: number;
  halfD?: number;
  radius?: number;
  topY: number;
  rampAxis?: 'x' | 'z';
  rampFromY?: number;
  rampToY?: number;
}

export interface ArenaJumpPad {
  x: number;
  z: number;
  radius: number;
  boostY: number;
}

export type StageAnomalyId =
  | 'none'
  | 'krwawy_ksiezyc'
  | 'burza_pustki'
  | 'laska_popiolu'
  | 'zelazny_legion'
  | 'taniec_cieni';

export interface StageAnomalyDef {
  id: StageAnomalyId;
  name: string;
  desc: string;
  enemySpeedMult: number;
  enemyHpMult: number;
  playerDmgMult: number;
  playerSpeedMult: number;
  critBonus: number;
  bellGainMult: number;
  prefixChanceBonus: number;
  accent: string;
}

export type EnemyPrefixId =
  | 'none'
  | 'szybkonogi'
  | 'pancerny'
  | 'wybuchowy'
  | 'krwiozerczy'
  | 'widmowy';

export interface EnemyPrefixDef {
  id: EnemyPrefixId;
  label: string;
  speedMult: number;
  hpMult: number;
  dmgMult: number;
  cooldownMult: number;
  colorHex: number;
  accent: string;
}

export type MapEventKind = 'consecration' | 'chest' | 'rift' | 'storm';

export interface RadarEntity {
  x: number;
  z: number;
  kind: 'enemy' | 'boss' | 'seal' | 'eye' | 'pickup' | 'pillar' | 'hazard' | 'chest' | 'consecration' | 'rift' | 'jumppad';
}

export interface WorldEnemyBar {
  id: number;
  x: number; // viewport %
  y: number; // viewport %
  hpPct: number;
  name: string;
  isBoss: boolean;
  statuses: StatusType[];
  telegraphing: boolean;
  shielded: boolean;
  buffed: boolean;
  prefixAccent?: string;
}

export interface FloatingDamageNumber {
  id: number;
  x: number; // viewport %
  y: number; // viewport %
  text: string;
  color: string;
  isCrit: boolean;
  opacity: number;
  scale: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  victory: boolean;
  difficulty: DifficultyId;
  hp: number;
  maxHp: number;
  hpGhost: number;
  shield: number;
  sanity: number;
  maxSanity: number;
  light: number;
  bell: number;
  bellType: BellType;
  transmute: number;
  transmuteActive: boolean;
  transmuteTimeLeft: number;
  ult: number;
  dodgeCooldown: number;
  dodgeMaxCooldown: number;
  altCooldown: number;
  altMaxCooldown: number;
  specialCooldown: number;
  specialMaxCooldown: number;
  riposteActive: boolean;
  riposteTimer: number;
  activePact: PactDef;
  pendingPactId: PactId;
  evoSlotsUsed: Record<WeaponId, number>;
  powerLevel: number;
  powerXp: number;
  powerXpNext: number;
  activeWeapon: WeaponId;
  evolvedWeapons: WeaponId[];
  selectedClass: ClassId;
  stage: number;
  totalStages: number;
  wave: number;
  eventMode: ArenaEventMode;
  eventTimeLeft: number;
  sealsRemaining: number;
  sealsTotal: number;
  kills: number;
  targetKills: number;
  score: number;
  bestScore: number;
  combo: number;
  comboTimer: number;
  elapsedTime: number;
  critChance: number;
  resolve: ResolveState;
  perks: PerkDef[];
  perkChoices: PerkDef[];
  resonances: ResonanceDef[];
  rerollsLeft: number;
  lastBreathReady: boolean;
  lastBreathActive: boolean;
  lastBreathTimer: number;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  eyeActive: boolean;
  eyeTimeLeft: number;
  inEyeBeam: boolean;
  eyeGazeActive: boolean;
  inEyeGaze: boolean;
  ashRainActive: boolean;
  eyeDirAngle: number;
  narratorLine: string;
  narratorTone: 'normal' | 'danger' | 'virtue' | 'affliction';
  pointerLocked: boolean;
  muted: boolean;
  reduceFlash: boolean;
  hitFlash: number;
  damageFlash: number;
  damageArcAngle: number;
  damageArcAlpha: number;
  bellFlash: number;
  lowHpVignette: number;
  madnessIntensity: number;
  critBanner: string;
  weakspotBanner: string;
  shrinePrompt: string | null;
  bloodlustActive: boolean;
  radarPlayerYaw: number;
  radarPlayerX: number;
  radarPlayerZ: number;
  radarEntities: RadarEntity[];
  worldBars: WorldEnemyBar[];
  damageNumbers: FloatingDamageNumber[];
  cutscene: CutsceneState | null;
  comboLabel: string;
  altChargeRatio: number;
  weaponHeat: number;
  stageAnomaly: StageAnomalyDef;
  inConsecration: boolean;
  meta: MetaProgress;
}

export type QualityPreset = 'niski' | 'sredni' | 'wysoki';

export interface GameSettings {
  quality: QualityPreset;
  reduceFlash: boolean;
  masterVolume: number; // 0..100
  mouseSensitivity: number; // 0.4..2.0
  touchControls?: 'auto' | 'on' | 'off';
}

export interface RunSummary {
  victory: boolean;
  difficulty: DifficultyId;
  score: number;
  bestScore: number;
  stage: number;
  wave: number;
  kills: number;
  maxCombo: number;
  sealsBroken: number;
  bossesDefeated: number;
  elapsedTime: number;
  perksCount: number;
  resolveName: string;
  bossHpRemainingPct: number;
  ashesEarned: number;
  xpEarned: number;
  newLevel: number;
  leveledUp: boolean;
}
