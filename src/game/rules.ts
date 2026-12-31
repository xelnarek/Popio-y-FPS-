import {
  ArenaPlatform,
  BellDef,
  BellType,
  BestiaryEntry,
  ClassDef,
  ClassId,
  DifficultyDef,
  DifficultyId,
  EnemyKind,
  EnemyPrefixDef,
  EnemyPrefixId,
  MetaProgress,
  MetaUpgradeDef,
  MetaUpgradeId,
  PactDef,
  PactId,
  PerkDef,
  ResonanceDef,
  ResolveState,
  StageAnomalyDef,
  StageAnomalyId,
  StageConfig,
  StatusEffects,
  UrnChoice,
  WeaponDef,
  WeaponId,
} from './types';

export const DIFFICULTIES: Record<DifficultyId, DifficultyDef> = {
  pokutnik: {
    id: 'pokutnik',
    name: 'Pokutnik',
    desc: 'Klasyczne wyzwanie · pełne nagrody',
    hpMult: 1.0,
    dmgMult: 1.0,
    speedMult: 1.0,
    spawnMult: 1.0,
    aggressionMult: 1.0,
    ashMult: 1.0,
    accent: '#e6dac3',
  },
  inkwizytor: {
    id: 'inkwizytor',
    name: 'Inkwizytor',
    desc: 'Agresywne stada · +35% HP/dmg · +45% Popiołu',
    hpMult: 1.35,
    dmgMult: 1.3,
    speedMult: 1.15,
    spawnMult: 0.78,
    aggressionMult: 0.76,
    ashMult: 1.45,
    accent: '#e07a38',
  },
  zacmienie: {
    id: 'zacmienie',
    name: 'Zaćmienie',
    desc: 'Koszmar · +75% HP · +65% dmg · +100% Popiołu',
    hpMult: 1.75,
    dmgMult: 1.65,
    speedMult: 1.26,
    spawnMult: 0.62,
    aggressionMult: 0.62,
    ashMult: 2.0,
    accent: '#c83228',
  },
};

export const DIFFICULTY_ORDER: DifficultyId[] = ['pokutnik', 'inkwizytor', 'zacmienie'];

export const META_UPGRADES: MetaUpgradeDef[] = [
  {
    id: 'hp',
    name: 'Krew Męczennika',
    desc: 'Zwiększa startowe i maksymalne PŻ w każdym runie.',
    maxRank: 5,
    baseCost: 45,
    costStep: 35,
    perRankLabel: '+12 maks. PŻ / poz.',
  },
  {
    id: 'dmg',
    name: 'Wykuta Stal',
    desc: 'Trwale zwiększa obrażenia wszystkich broni.',
    maxRank: 5,
    baseCost: 55,
    costStep: 45,
    perRankLabel: '+7% obrażeń / poz.',
  },
  {
    id: 'crit',
    name: 'Oko Łowcy',
    desc: 'Zwiększa bazową szansę na trafienie krytyczne.',
    maxRank: 5,
    baseCost: 60,
    costStep: 50,
    perRankLabel: '+3% kryt / poz.',
  },
  {
    id: 'bell',
    name: 'Rezonans Spiżu',
    desc: 'Szybsze ładowanie Dzwonu i mocniejsza fala.',
    maxRank: 5,
    baseCost: 50,
    costStep: 40,
    perRankLabel: '+10% ładowania Dzwonu / poz.',
  },
];

export function metaUpgradeCost(id: MetaUpgradeId, currentRank: number): number {
  const def = META_UPGRADES.find((u) => u.id === id)!;
  return def.baseCost + currentRank * def.costStep;
}

export function buyMetaUpgrade(meta: MetaProgress, id: MetaUpgradeId): MetaProgress | null {
  const def = META_UPGRADES.find((u) => u.id === id)!;
  const cur = meta.upgrades?.[id] ?? 0;
  if (cur >= def.maxRank) return null;
  const cost = metaUpgradeCost(id, cur);
  if (meta.ashes < cost) return null;
  return {
    ...meta,
    ashes: meta.ashes - cost,
    upgrades: {
      ...meta.upgrades,
      [id]: cur + 1,
    },
  };
}

export const TOTAL_STAGES = 5;
export const ARENA_RADIUS = 36;
export const EYE_BEAM_RADIUS = 4.5;
export const MAX_NORMAL_ENEMIES = 48;
export const MAX_ACTIVE_ATTACKERS = 5;

export const PACTS: PactDef[] = [
  {
    id: 'none',
    name: 'Bez Paktu',
    benefit: 'Standardowe zasady etapu',
    curse: 'Brak dodatkowej kary',
    dmgMult: 1,
    dmgTakenMult: 1,
    critBonus: 0,
    lightDrainMult: 1,
    enemyBudgetMult: 1,
    rewardMult: 1,
    accent: '#b5a68c',
  },
  {
    id: 'krew',
    name: 'Pakt Krwi',
    benefit: '+40% zadawanych obrażeń',
    curse: '+22% otrzymywanych obrażeń',
    dmgMult: 1.4,
    dmgTakenMult: 1.22,
    critBonus: 0,
    lightDrainMult: 1,
    enemyBudgetMult: 1,
    rewardMult: 1.2,
    accent: '#c83228',
  },
  {
    id: 'zacmienie',
    name: 'Pakt Zaćmienia',
    benefit: '+24% szansy na krytyk',
    curse: 'Światło gaśnie 50% szybciej',
    dmgMult: 1,
    dmgTakenMult: 1,
    critBonus: 0.24,
    lightDrainMult: 1.5,
    enemyBudgetMult: 1,
    rewardMult: 1.25,
    accent: '#9c5ce6',
  },
  {
    id: 'horda',
    name: 'Pakt Hordy',
    benefit: '+55% Popiołu i PD za etap',
    curse: '+25% liczebności wrogów',
    dmgMult: 1,
    dmgTakenMult: 1,
    critBonus: 0,
    lightDrainMult: 1,
    enemyBudgetMult: 1.25,
    rewardMult: 1.55,
    accent: '#e07a38',
  },
];

export const PACT_MAP: Record<PactId, PactDef> = {
  none: PACTS[0],
  krew: PACTS[1],
  zacmienie: PACTS[2],
  horda: PACTS[3],
};

export const CLASSES: Record<ClassId, ClassDef> = {
  lowca: {
    id: 'lowca',
    name: 'Łowca Reliktów',
    title: 'Wędrowiec Popiołu',
    maxHp: 115,
    maxSanity: 100,
    speed: 10.8,
    baseCrit: 0.14,
    startWeapon: 'gwiazda',
    passiveLabel: '+14% kryt · równowaga światła',
  },
  inkwizytor: {
    id: 'inkwizytor',
    name: 'Inkwizytor Płomienia',
    title: 'Młot na Zgniliznę',
    maxHp: 135,
    maxSanity: 90,
    speed: 10.0,
    baseCrit: 0.1,
    startWeapon: 'kadzielnica',
    passiveLabel: '+20 PŻ · ogień odnawia blask',
  },
  okultysta: {
    id: 'okultysta',
    name: 'Okultysta Pustki',
    title: 'Słuchacz Dzwonu',
    maxHp: 100,
    maxSanity: 115,
    speed: 11.4,
    baseCrit: 0.2,
    startWeapon: 'garlacz',
    passiveLabel: '+20% kryt · szybsza Transmutacja',
  },
};

export const BELL_TYPES: Record<BellType, BellDef> = {
  ogien: {
    id: 'ogien',
    name: 'Dzwon Ognia',
    effect: 'Fala podpala wrogów i odnawia +25% Światła',
    accent: '#e07a38',
    unlockLevel: 1,
  },
  kosci: {
    id: 'kosci',
    name: 'Dzwon Kości',
    effect: 'Rozrzuca odłamki (+55% dmg Dzwonu) i krwawi',
    accent: '#e6dac3',
    unlockLevel: 1,
  },
  cisza: {
    id: 'cisza',
    name: 'Dzwon Ciszy',
    effect: 'Zatrzymuje czas wrogów na 2,8 s i odnawia +45 Poczyt.',
    accent: '#9c5ce6',
    unlockLevel: 2,
  },
};

export const BELL_ORDER: BellType[] = ['ogien', 'kosci', 'cisza'];

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  lanca: {
    id: 'lanca',
    slot: 1,
    name: 'Lanca Popiołu',
    evolvedName: 'Lanca Rozłamu',
    role: 'Promień raycast · Przebicie 3 celów · ALT: Fala · MMB: Rozdarcie',
    damage: 44,
    fireRate: 0.42,
    pellets: 1,
    spread: 0.002,
    range: 92,
    projSpeed: 120,
    projSize: 0.16,
    altCostSanity: 7,
    altCooldown: 2.6,
    specialName: 'ROZDARCIE',
    specialCooldown: 6.5,
    pierce: 3,
    isHitscan: true,
    applyStatus: 'bleed',
    knockback: 5.5,
    recoil: 0.145,
    color: 0xd9e8ff,
  },
  garlacz: {
    id: 'garlacz',
    slot: 2,
    name: 'Garłacz na Sól',
    evolvedName: 'Garłacz z Kości',
    role: '8 odłamków · Rozbicie tarcz · ALT: Młot · MMB: Nova',
    damage: 14,
    fireRate: 0.56,
    pellets: 8,
    spread: 0.076,
    range: 34,
    projSpeed: 50,
    projSize: 0.145,
    altCostSanity: 6,
    altCooldown: 2.4,
    specialName: 'NOVA',
    specialCooldown: 6.0,
    pierce: 1,
    applyStatus: 'stagger',
    knockback: 9.8,
    recoil: 0.19,
    color: 0xf4e3be,
  },
  gwiazda: {
    id: 'gwiazda',
    slot: 3,
    name: 'Gwiazda Popiołu',
    evolvedName: 'Gwiazda Zaćmienia',
    role: 'Pociski pustki · Naznaczenie · ALT: Wir · MMB: Rój',
    damage: 31,
    fireRate: 0.23,
    pellets: 1,
    spread: 0.005,
    range: 82,
    projSpeed: 64,
    projSize: 0.25,
    altCostSanity: 8,
    altCooldown: 2.4,
    specialName: 'RÓJ',
    specialCooldown: 5.8,
    pierce: 1,
    applyStatus: 'mark',
    knockback: 3.4,
    recoil: 0.095,
    color: 0xb685ff,
  },
  kadzielnica: {
    id: 'kadzielnica',
    slot: 4,
    name: 'Kadzielnica Ognia',
    evolvedName: 'Kadzielnica Apoteozy',
    role: 'Kule żaru · Odnawia Światło · ALT: Salwa · MMB: Stos',
    damage: 25,
    fireRate: 0.35,
    pellets: 1,
    spread: 0.015,
    range: 48,
    projSpeed: 42,
    projSize: 0.34,
    altCostSanity: 5,
    altCooldown: 2.5,
    specialName: 'STOS',
    specialCooldown: 6.2,
    pierce: 1,
    applyStatus: 'burn',
    lightRestore: 2.3,
    knockback: 4.2,
    recoil: 0.115,
    color: 0xff8b30,
  },
  grimoire: {
    id: 'grimoire',
    slot: 5,
    name: 'Grimoire Zaćmienia',
    evolvedName: 'Grimoire Krwi',
    role: 'Bliźniacze sigile · Przebicie 2 · ALT: Klątwa · MMB: Liturgia',
    damage: 19,
    fireRate: 0.31,
    pellets: 2,
    spread: 0.042,
    range: 64,
    projSpeed: 54,
    projSize: 0.2,
    altCostSanity: 9,
    altCooldown: 3.0,
    specialName: 'LITURGIA',
    specialCooldown: 7.0,
    pierce: 2,
    applyStatus: 'mark',
    knockback: 2.2,
    recoil: 0.08,
    color: 0x9c5ce6,
  },
  kusza: {
    id: 'kusza',
    slot: 6,
    name: 'Kusza Kościana',
    evolvedName: 'Kusza Przebicia',
    role: 'Podwójne bełty · Przebicie 2 · Krwawienie · ALT: Salwa · MMB: Szpikulec',
    damage: 28,
    fireRate: 0.36,
    pellets: 2,
    spread: 0.024,
    range: 74,
    projSpeed: 78,
    projSize: 0.14,
    altCostSanity: 7,
    altCooldown: 2.5,
    specialName: 'SZPIKULEC',
    specialCooldown: 6.0,
    pierce: 2,
    applyStatus: 'bleed',
    knockback: 4.8,
    recoil: 0.11,
    color: 0xe6dac3,
  },
  berlo: {
    id: 'berlo',
    slot: 7,
    name: 'Berło Zaćmienia',
    evolvedName: 'Berło Burzy',
    role: 'Łańcuchowe wyładowania · Skok na 2 cele · ALT: Grom · MMB: Rekwiem',
    damage: 34,
    fireRate: 0.44,
    pellets: 1,
    spread: 0.002,
    range: 56,
    projSpeed: 100,
    projSize: 0.18,
    altCostSanity: 8,
    altCooldown: 2.7,
    specialName: 'REKWIEM',
    specialCooldown: 6.6,
    pierce: 1,
    isChainLightning: true,
    applyStatus: 'dread',
    knockback: 3.2,
    recoil: 0.1,
    color: 0xc88cff,
  },
};

export const WEAPON_ORDER: WeaponId[] = ['lanca', 'garlacz', 'gwiazda', 'kadzielnica', 'grimoire', 'kusza', 'berlo'];

export const PERKS: PerkDef[] = [
  {
    id: 'krwawa_przysiega',
    name: 'Krwawa Przysięga',
    rarity: 'relikt',
    effect: '+22% obrażeń · -10 maks. PŻ',
    dmgMult: 0.22,
    maxHpBonus: -10,
  },
  {
    id: 'czerwone_zniwa',
    name: 'Czerwone Żniwa',
    rarity: 'zwykly',
    effect: 'Zabójstwo leczy +6 PŻ · krytyki wywołują Krwawienie',
    lifestealOnKill: 6,
    bleedOnCrit: true,
  },
  {
    id: 'sol_przeciw_zgniliznie',
    name: 'Sól Przeciw Zgniliźnie',
    rarity: 'zwykly',
    effect: '+18% obrażeń · +20 maks. PŻ',
    dmgMult: 0.18,
    maxHpBonus: 20,
  },
  {
    id: 'alchemia_mroku',
    name: 'Alchemia Mroku',
    rarity: 'relikt',
    effect: '+40% szybsza Transmutacja · +10% szansy na krytyk',
    transmuteMult: 0.4,
    critBonus: 0.1,
  },
  {
    id: 'oko_otchlani',
    name: 'Oko Otchłani',
    rarity: 'przeklety',
    effect: '+35% obrażeń w mroku (<50% Światła) · szybszy spadek Poczytalności',
    darkDmgBonus: 0.35,
    sanityDrainMult: 0.25,
  },
  {
    id: 'furia_latarni',
    name: 'Furia Wygasłej Latarni',
    rarity: 'relikt',
    effect: '+15% szansy na krytyk · +12% prędkości ruchu',
    critBonus: 0.15,
    speedMult: 0.12,
  },
  {
    id: 'klatwa_meczennika',
    name: 'Klątwa Męczennika',
    rarity: 'przeklety',
    effect: '+35% obrażeń · +15% otrzymywanych obrażeń',
    dmgMult: 0.35,
    dmgTakenMult: 0.15,
  },
  {
    id: 'zimny_knot',
    name: 'Zimny Knot',
    rarity: 'zwykly',
    effect: 'Światło gaśnie 30% wolniej · Poczytalność spada 25% wolniej',
    lightDrainMult: -0.3,
    sanityDrainMult: -0.25,
  },
  {
    id: 'oczyszczajacy_plomien',
    name: 'Oczyszczający Płomień',
    rarity: 'zwykly',
    effect: '+50% obrażeń od Podpalenia · +12% bazowych obrażeń',
    burnDmgBonus: 0.5,
    dmgMult: 0.12,
  },
  {
    id: 'rytual_echa',
    name: 'Rytuał Echa',
    rarity: 'relikt',
    effect: 'Dzwon ładuje się 35% szybciej · +25 tarczy po uderzeniu Dzwonu',
    bellGainMult: 0.35,
    shieldOnBell: 25,
  },
  {
    id: 'lowca_slabych',
    name: 'Łowca Słabych Punktów',
    rarity: 'zwykly',
    effect: 'Naznaczeni wrogowie (Mark) otrzymują +25% więcej obrażeń',
    markBonus: 0.25,
  },
  {
    id: 'grzech_chciwosci',
    name: 'Grzech Chciwości',
    rarity: 'przeklety',
    effect: '+25% Dzwonu i Transmutacji · +8% szansy na krytyk · -8 maks. PŻ',
    bellGainMult: 0.25,
    transmuteMult: 0.25,
    critBonus: 0.08,
    maxHpBonus: -8,
  },
];

export const RESONANCES: ResonanceDef[] = [
  {
    id: 'krwawy_dzwon',
    name: 'Krwawy Dzwon',
    requires: ['rytual_echa', 'czerwone_zniwa'],
    effect: 'Uderzenie Dzwonu rozrywa krwawiących wrogów i leczy +8 PŻ za każdego',
  },
  {
    id: 'czarne_slonce',
    name: 'Czarne Słońce',
    requires: ['oko_otchlani', 'furia_latarni'],
    effect: 'W mroku (<25% Światła) strzały przebijają wrogów i dają +25% kryta',
  },
  {
    id: 'swieta_kremacja',
    name: 'Święta Kremacja',
    requires: ['oczyszczajacy_plomien', 'lowca_slabych'],
    effect: 'Wróg z Mark + Burn wybucha po śmierci bombą popiołu (AoE)',
  },
  {
    id: 'sol_i_popiol',
    name: 'Sól i Popiół',
    requires: ['sol_przeciw_zgniliznie', 'alchemia_mroku'],
    effect: 'Unik [Shift] ogłusza bliskich wrogów i ładuje +8% Transmutacji',
  },
];

export const URN_CHOICES: UrnChoice[] = [
  {
    id: 'kosc',
    name: 'Urna Kości',
    subtitle: 'Bezpieczna łaska · Pełne leczenie + Relikt + Światło',
    risk: 'Brak klątwy',
    accent: '#e6dac3',
  },
  {
    id: 'zar',
    name: 'Urna Żaru',
    subtitle: 'Ewolucja aktywnej broni (Apoteoza · +40% dmg + większe pociski)',
    risk: 'Przeciąża lampę (-20% Światła)',
    accent: '#e07a38',
  },
  {
    id: 'pustka',
    name: 'Urna Pustki',
    subtitle: '2 losowe Relikty + +150 PKT + +60% Dzwonu',
    risk: 'Cena pustki: -15 maks. PŻ i -25 Poczytalności',
    accent: '#9c5ce6',
  },
];

export const DEFAULT_META: MetaProgress = {
  level: 1,
  xp: 0,
  ashes: 0,
  runsCompleted: 0,
  totalKills: 0,
  lastRelicId: null,
  upgrades: { hp: 0, dmg: 0, crit: 0, bell: 0 },
};

export function metaXpRequired(level: number): number {
  const l = Math.max(1, level);
  return 120 + (l - 1) * 90 + (l - 1) * (l - 1) * 18;
}

export function computeAshesEarned(params: {
  kills: number;
  sealsBroken: number;
  stage: number;
  bossesDefeated: number;
  difficulty?: DifficultyId;
}): number {
  const mult = params.difficulty ? DIFFICULTIES[params.difficulty].ashMult : 1.0;
  return Math.max(
    12,
    Math.floor(
      (params.kills * 1.4 +
        params.sealsBroken * 14 +
        params.stage * params.stage * 18 +
        params.bossesDefeated * 75) *
        mult,
    ),
  );
}

export function applyMetaGain(
  meta: MetaProgress,
  ashesEarned: number,
  xpEarned: number,
  kills: number,
  victory: boolean,
  lastRelicId: string | null,
): { next: MetaProgress; leveledUp: boolean } {
  let level = meta.level;
  let xp = meta.xp + xpEarned;
  let leveledUp = false;
  while (xp >= metaXpRequired(level)) {
    xp -= metaXpRequired(level);
    level += 1;
    leveledUp = true;
  }
  return {
    next: {
      level,
      xp,
      ashes: meta.ashes + ashesEarned,
      runsCompleted: meta.runsCompleted + (victory ? 1 : 0),
      totalKills: meta.totalKills + kills,
      lastRelicId: lastRelicId ?? meta.lastRelicId,
      upgrades: meta.upgrades ?? { hp: 0, dmg: 0, crit: 0, bell: 0 },
    },
    leveledUp,
  };
}

export function getActiveResonances(perks: PerkDef[]): ResonanceDef[] {
  const ids = new Set(perks.map((p) => p.id));
  return RESONANCES.filter((r) => ids.has(r.requires[0]) && ids.has(r.requires[1]));
}

export const NEUTRAL_RESOLVE: ResolveState = {
  kind: 'none',
  name: 'Czujny Umysł',
  desc: 'Wola trzyma mrok w ryzach.',
  dmgMult: 1,
  critBonus: 0,
  speedMult: 1,
  sanityDrainMult: 1,
  dmgTakenMult: 1,
  bellGainMult: 1,
};

export const AFFLICTIONS: ResolveState[] = [
  {
    kind: 'affliction',
    name: 'Paranoja',
    desc: 'Cienie szepczą · +18% prędkości, +20% otrzymywanych dmg',
    dmgMult: 1.05,
    critBonus: 0.08,
    speedMult: 1.18,
    sanityDrainMult: 1.15,
    dmgTakenMult: 1.2,
    bellGainMult: 1,
  },
  {
    kind: 'affliction',
    name: 'Żądza Krwi',
    desc: 'Nienasycony szał · +32% obrażeń, +25% otrzymywanych dmg',
    dmgMult: 1.32,
    critBonus: 0.14,
    speedMult: 1.08,
    sanityDrainMult: 1.2,
    dmgTakenMult: 1.25,
    bellGainMult: 1.1,
  },
  {
    kind: 'affliction',
    name: 'Beznadzieja',
    desc: 'Ciężar otchłani · -10% prędkości, Dzwon +35% szybciej',
    dmgMult: 0.94,
    critBonus: 0.05,
    speedMult: 0.9,
    sanityDrainMult: 1.0,
    dmgTakenMult: 1.12,
    bellGainMult: 1.35,
  },
  {
    kind: 'affliction',
    name: 'Obłąkany Egoizm',
    desc: 'Sam przeciw pustce · +22% kryt, słabsza obrona',
    dmgMult: 1.16,
    critBonus: 0.22,
    speedMult: 1.04,
    sanityDrainMult: 1.2,
    dmgTakenMult: 1.22,
    bellGainMult: 0.9,
  },
];

export const VIRTUES: ResolveState[] = [
  {
    kind: 'virtue',
    name: 'Niezłomny',
    desc: 'Światło trwa · -25% otrzymywanych dmg, +18% dmg',
    dmgMult: 1.18,
    critBonus: 0.1,
    speedMult: 1.08,
    sanityDrainMult: 0.45,
    dmgTakenMult: 0.75,
    bellGainMult: 1.25,
  },
  {
    kind: 'virtue',
    name: 'Skupiony',
    desc: 'Wzrok przeszywa mrok · +24% kryt, +25% obrażeń',
    dmgMult: 1.25,
    critBonus: 0.24,
    speedMult: 1.06,
    sanityDrainMult: 0.55,
    dmgTakenMult: 0.9,
    bellGainMult: 1.2,
  },
  {
    kind: 'virtue',
    name: 'Odważny',
    desc: 'Echo Dzwonu niesie siłę · +35% Dzwonu, +15% prędkości',
    dmgMult: 1.15,
    critBonus: 0.12,
    speedMult: 1.15,
    sanityDrainMult: 0.5,
    dmgTakenMult: 0.85,
    bellGainMult: 1.35,
  },
];

export function emptyStatuses(): StatusEffects {
  return { bleed: 0, blight: 0, burn: 0, dread: 0, mark: 0, stagger: 0 };
}

export function sumPerkModifiers(perks: PerkDef[]) {
  let dmgMult = 1;
  let critBonus = 0;
  let maxHpBonus = 0;
  let speedMult = 1;
  let bellGainMult = 1;
  let transmuteMult = 1;
  let lightDrainMult = 1;
  let sanityDrainMult = 1;
  let darkDmgBonus = 0;
  let lifestealOnKill = 0;
  let markBonus = 0;
  let burnDmgBonus = 1;
  let bleedOnCrit = false;
  let shieldOnBell = 0;
  let dmgTakenMult = 1;

  for (const p of perks) {
    if (p.dmgMult) dmgMult += p.dmgMult;
    if (p.critBonus) critBonus += p.critBonus;
    if (p.maxHpBonus) maxHpBonus += p.maxHpBonus;
    if (p.speedMult) speedMult += p.speedMult;
    if (p.bellGainMult) bellGainMult += p.bellGainMult;
    if (p.transmuteMult) transmuteMult += p.transmuteMult;
    if (p.lightDrainMult) lightDrainMult += p.lightDrainMult;
    if (p.sanityDrainMult) sanityDrainMult += p.sanityDrainMult;
    if (p.darkDmgBonus) darkDmgBonus += p.darkDmgBonus;
    if (p.lifestealOnKill) lifestealOnKill += p.lifestealOnKill;
    if (p.markBonus) markBonus += p.markBonus;
    if (p.burnDmgBonus) burnDmgBonus += p.burnDmgBonus;
    if (p.bleedOnCrit) bleedOnCrit = true;
    if (p.shieldOnBell) shieldOnBell += p.shieldOnBell;
    if (p.dmgTakenMult) dmgTakenMult += p.dmgTakenMult;
  }

  return {
    dmgMult: Math.max(0.4, dmgMult),
    critBonus,
    maxHpBonus,
    speedMult: Math.max(0.65, speedMult),
    bellGainMult: Math.max(0.5, bellGainMult),
    transmuteMult: Math.max(0.5, transmuteMult),
    lightDrainMult: Math.max(0.25, lightDrainMult),
    sanityDrainMult: Math.max(0.25, sanityDrainMult),
    darkDmgBonus,
    lifestealOnKill,
    markBonus,
    burnDmgBonus,
    bleedOnCrit,
    shieldOnBell,
    dmgTakenMult: Math.max(0.5, dmgTakenMult),
  };
}

export function computeCritChance(
  baseCrit: number,
  lightRatio: number,
  perks: PerkDef[],
  resolve: ResolveState,
  transmuteActive = false,
  inEyeGaze = false,
): number {
  if (inEyeGaze) return 1.0;
  const mods = sumPerkModifiers(perks);
  const darknessBonus = Math.max(0, 1 - Math.max(0, Math.min(1, lightRatio))) * 0.26;
  const transmuteBonus = transmuteActive ? 0.18 : 0;
  const blackSun = getActiveResonances(perks).some((r) => r.id === 'czarne_slonce') && lightRatio < 0.25 ? 0.25 : 0;
  return Math.max(0.02, Math.min(0.88, baseCrit + mods.critBonus + resolve.critBonus + darknessBonus + transmuteBonus + blackSun));
}

export function computeDamage(params: {
  baseDamage: number;
  powerLevel: number;
  isCrit: boolean;
  statuses: StatusEffects;
  perks: PerkDef[];
  resolve: ResolveState;
  lightRatio: number;
  transmuteActive: boolean;
  hitWeakspot?: boolean;
  weaponEvolved?: boolean;
}): number {
  const mods = sumPerkModifiers(params.perks);
  let dmg = params.baseDamage * (1 + (params.powerLevel - 1) * 0.18);
  if (params.weaponEvolved) dmg *= 1.4;
  dmg *= mods.dmgMult * params.resolve.dmgMult;

  if (params.lightRatio < 0.5 && mods.darkDmgBonus > 0) {
    dmg *= 1 + mods.darkDmgBonus;
  }
  if (params.statuses.mark > 0) {
    dmg *= 1.35 + mods.markBonus;
  }
  if (params.statuses.stagger > 0) {
    dmg *= 1.15;
  }
  if (params.transmuteActive) {
    dmg *= 1.55;
  }
  if (params.hitWeakspot) {
    dmg *= 1.65;
  }
  if (params.isCrit) {
    dmg *= 1.75;
  }
  return Math.max(1, Math.round(dmg));
}

export function applyIncomingDamage(params: {
  hp: number;
  shield: number;
  rawDamage: number;
  iFrames: number;
  perks: PerkDef[];
  resolve: ResolveState;
  lightRatio: number;
}): { hp: number; shield: number; dealt: number; blocked: number; died: boolean } {
  if (params.iFrames > 0 || params.rawDamage <= 0) {
    return { hp: params.hp, shield: params.shield, dealt: 0, blocked: 0, died: false };
  }
  const mods = sumPerkModifiers(params.perks);
  const darknessThreat = 1 + Math.max(0, 1 - Math.max(0, Math.min(1, params.lightRatio))) * 0.22;
  const total = Math.max(1, Math.round(params.rawDamage * mods.dmgTakenMult * params.resolve.dmgTakenMult * darknessThreat));

  const absorbed = Math.min(params.shield, total);
  const newShield = params.shield - absorbed;
  const hpLoss = total - absorbed;
  const newHp = Math.max(0, params.hp - hpLoss);
  return {
    hp: newHp,
    shield: newShield,
    dealt: hpLoss,
    blocked: absorbed,
    died: newHp <= 0,
  };
}

export function tickSanityAndLight(params: {
  sanity: number;
  maxSanity: number;
  light: number;
  dt: number;
  perks: PerkDef[];
  resolve: ResolveState;
  inEyeBeam: boolean;
  inEyeGaze?: boolean;
  enemyAura: number;
  bossActive: boolean;
}): { sanity: number; light: number; triggeredResolveTest: boolean } {
  const mods = sumPerkModifiers(params.perks);
  const lightDrain = (params.bossActive ? 2.0 : 1.0) * mods.lightDrainMult;
  const nextLight = Math.max(0, Math.min(100, params.light - lightDrain * params.dt));

  const lightRatio = nextLight / 100;
  let sanityDelta = 0;
  if (lightRatio < 0.45) {
    sanityDelta -= (1 - lightRatio / 0.45) * 4.2 * mods.sanityDrainMult * params.resolve.sanityDrainMult;
  } else if (lightRatio > 0.72 && !params.bossActive) {
    sanityDelta += 0.9;
  }
  if (params.inEyeBeam) {
    sanityDelta -= 3.8 * mods.sanityDrainMult;
  }
  if (params.inEyeGaze) {
    sanityDelta -= 5.2 * mods.sanityDrainMult;
  }
  sanityDelta -= params.enemyAura * mods.sanityDrainMult * params.resolve.sanityDrainMult;

  const rawSanity = params.sanity + sanityDelta * params.dt;
  const triggered = rawSanity <= 0 && params.resolve.kind === 'none';
  return {
    sanity: Math.max(0, Math.min(params.maxSanity, rawSanity)),
    light: nextLight,
    triggeredResolveTest: triggered,
  };
}

export function rollResolveTest(rng: () => number = Math.random): ResolveState {
  const r = rng();
  if (r < 0.28) {
    const idx = Math.min(VIRTUES.length - 1, Math.floor(rng() * VIRTUES.length));
    return VIRTUES[idx];
  }
  const idx = Math.min(AFFLICTIONS.length - 1, Math.floor(rng() * AFFLICTIONS.length));
  return AFFLICTIONS[idx];
}

export function chargeBell(bell: number, baseAmount: number, perks: PerkDef[], resolve: ResolveState): number {
  const mods = sumPerkModifiers(perks);
  return Math.max(0, Math.min(100, bell + baseAmount * mods.bellGainMult * resolve.bellGainMult));
}

export function chargeTransmutation(
  transmute: number,
  dt: number,
  inEyeBeam: boolean,
  perks: PerkDef[],
): { transmute: number; triggered: boolean } {
  const mods = sumPerkModifiers(perks);
  const rate = (inEyeBeam ? 26 : 1.2) * mods.transmuteMult;
  const next = transmute + rate * dt;
  if (next >= 100) {
    return { transmute: 0, triggered: true };
  }
  return { transmute: Math.max(0, next), triggered: false };
}

export function tickStatuses(
  statuses: StatusEffects,
  dt: number,
  perks: PerkDef[],
): { next: StatusEffects; dotDamage: number } {
  const mods = sumPerkModifiers(perks);
  let dot = 0;
  if (statuses.bleed > 0) dot += 9.5 * dt;
  if (statuses.blight > 0) dot += 10.5 * dt;
  if (statuses.burn > 0) dot += 14 * mods.burnDmgBonus * dt;

  const next: StatusEffects = {
    bleed: Math.max(0, statuses.bleed - dt),
    blight: Math.max(0, statuses.blight - dt),
    burn: Math.max(0, statuses.burn - dt),
    dread: Math.max(0, statuses.dread - dt),
    mark: Math.max(0, statuses.mark - dt),
    stagger: Math.max(0, statuses.stagger - dt),
  };
  return { next, dotDamage: dot };
}

export function getStageConfig(stage: number, wave: number): StageConfig {
  const s = Math.max(1, Math.min(TOTAL_STAGES, stage));
  if (s === 3) {
    return {
      stage: s,
      totalStages: TOTAL_STAGES,
      wave,
      mode: 'miniboss',
      targetKills: 1,
      targetSeals: 2,
      surviveSeconds: 100,
      enemyBudget: 7,
      bossName: 'Rzeźnik-Inkwizytor',
    };
  }
  if (s === TOTAL_STAGES) {
    return {
      stage: s,
      totalStages: TOTAL_STAGES,
      wave,
      mode: 'boss',
      targetKills: 1,
      targetSeals: 3,
      surviveSeconds: 140,
      enemyBudget: 9,
      bossName: 'Przeor Zgnilizny',
    };
  }
  if (s === 2 || s === 4) {
    return {
      stage: s,
      totalStages: TOTAL_STAGES,
      wave,
      mode: 'seal',
      targetKills: 9 + s * 3,
      targetSeals: 2 + Math.floor(s / 2),
      surviveSeconds: 52 + s * 6,
      enemyBudget: 6 + s * 2,
    };
  }
  return {
    stage: s,
    totalStages: TOTAL_STAGES,
    wave,
    mode: 'survive',
    targetKills: 8 + s * 3,
    targetSeals: 2,
    surviveSeconds: 38 + s * 8,
    enemyBudget: 6 + s * 2,
  };
}

export function pickPerkChoices(ownedIds: string[], rng: () => number = Math.random, count = 3): PerkDef[] {
  const pool = PERKS.filter((p) => !ownedIds.includes(p.id));
  const source = pool.length >= count ? [...pool] : [...PERKS];
  const chosen: PerkDef[] = [];
  while (chosen.length < count && source.length > 0) {
    const idx = Math.floor(rng() * source.length);
    chosen.push(source.splice(idx, 1)[0]);
  }
  return chosen;
}

export function advanceBestScore(currentBest: number, newScore: number): number {
  return Math.max(currentBest, Math.round(newScore));
}

export function powerXpRequired(level: number): number {
  return 60 + (level - 1) * 55;
}

export function getComboLabel(combo: number): string {
  if (combo >= 12) return 'APOTEOZA RZEZI';
  if (combo >= 8) return 'ZAGŁADA POPOŁU';
  if (combo >= 5) return 'KRWAWA SERIA';
  if (combo >= 3) return 'RZEŹ';
  return '';
}

export const BESTIARY: BestiaryEntry[] = [
  {
    kind: 'kultysta',
    name: 'Kultysta Popiołu',
    role: 'Szturmowiec · rój',
    threat: 1,
    fromStage: 1,
    lore: 'Sfanatyzowani wyznawcy Zaćmienia, którzy zrzucili imiona i biegną na oślep w blask kadzielnicy.',
    counter: 'Zatrzymuj serią z Garłacza lub podpalaj w grupach.',
    accent: '#c8724e',
  },
  {
    kind: 'akolita',
    name: 'Akolita Pustki',
    role: 'Strzelec · dystans',
    threat: 2,
    fromStage: 1,
    lore: 'Nosi miedzianą maskę bez oczu; czerpie fioletowy jad bezpośrednio z rozdartego nieba.',
    counter: 'Chowaj się za kolumnami katedry i zdejmuj z Gwiazdy.',
    accent: '#9c5ce6',
  },
  {
    kind: 'pijawka',
    name: 'Pijawka Pustki',
    role: 'Dręczyciel · kradnie Światło',
    threat: 2,
    fromStage: 1,
    lore: 'Beznoga narośl cienia sunąca tuż nad bazaltem; gasi płomień lampy i żywi się strachem.',
    counter: 'Szybki unik i rozstrzelanie zanim się przysysa.',
    accent: '#7d4cdb',
  },
  {
    kind: 'rzeznik',
    name: 'Rzeźnik Zgnilizny',
    role: 'Szarżownik · walka wręcz',
    threat: 3,
    fromStage: 2,
    lore: 'Odziany w zakrwawiony fartuch kościelnego oprawcy; rusza do szarży po krótkim przysiędzie.',
    counter: 'Unik [Shift] w bok i szybki kontratak w plecy.',
    accent: '#c83228',
  },
  {
    kind: 'upior',
    name: 'Upiór Lamentu',
    role: 'Duch · drenuje Poczytalność',
    threat: 2,
    fromStage: 2,
    lore: 'Szeptająca zjawa upleciona z dymu i popiołu; jej obecność łamie umysł szybciej niż stal.',
    counter: 'Rozbijaj natychmiast, zanim zejdzie poniżej 40% Poczytalności.',
    accent: '#5da8a3',
  },
  {
    kind: 'herold',
    name: 'Herold Zarazy',
    role: 'Wsparcie · kałuże i wzmocnienia',
    threat: 3,
    fromStage: 2,
    lore: 'Wzmacnia towarzyszy nicią mroku i rozlewa na posadzce żrące sadzawki czarnej żółci.',
    counter: 'Priorytetowy cel: przecina więź wzmacniającą hordę.',
    accent: '#6cc46d',
  },
  {
    kind: 'straznik',
    name: 'Strażnik Kości',
    role: 'Pancerny · tarcza frontalna',
    threat: 3,
    fromStage: 2,
    lore: 'Pochłonięty przez tarczę z ludzkich żeber; od frontu odbija zwykłe pociski w snopie iskier.',
    counter: 'Obejdź flanką lub rozbij tarczę ALT-strzałem Garłacza.',
    accent: '#e6dac3',
  },
  {
    kind: 'dzwonnik',
    name: 'Dzwonnik Zaćmienia',
    role: 'Elita · fale Poczytalności',
    threat: 4,
    fromStage: 2,
    lore: 'Uderza w pęknięty spiżowy dzwon, wysyłając falę szaleństwa i gasząc pochodnie na chwilę.',
    counter: 'Pokonanie go daje potężny zastrzyk +18% Dzwonu.',
    accent: '#d4a353',
  },
  {
    kind: 'ropucha',
    name: 'Ropucha Miazmatu',
    role: 'Moździerz · parabolika i zaraza',
    threat: 3,
    fromStage: 2,
    lore: 'Rozdęty ropuszy gargulec plujący łukiem pęcherzami żółci, które pękają w toksyczne sadzawki.',
    counter: 'Schodź z trajektorii opadających moździerzy i bij w miękkie gardło.',
    accent: '#6cc46d',
  },
  {
    kind: 'cherub',
    name: 'Upadły Cherub',
    role: 'Lotnik · ostrzał z wysoka',
    threat: 2,
    fromStage: 1,
    lore: 'Spaczone skrzydlate bóstwo z miedzianym nimbem; krąży nad kolumnami i zasypuje gradem igieł.',
    counter: 'Celuj wysoko podczas krążenia i strącaj seriami Lancy lub Berła.',
    accent: '#d9a45b',
  },
  {
    kind: 'zjawa',
    name: 'Widmowy Skrytobójca',
    role: 'Skrytobójca · skok w cień',
    threat: 4,
    fromStage: 2,
    lore: 'Smukła zjawa o dwóch sierpowatych ostrzach; przenika za plecy w fioletowym rozbłysku.',
    counter: 'Obserwuj rozbłysk teleportacji i karaj Ripostą po uniku.',
    accent: '#9c5ce6',
  },
  {
    kind: 'monolit',
    name: 'Ożywiony Relikwiarz',
    role: 'Konstrukt · krążące salwy pustki',
    threat: 4,
    fromStage: 3,
    lore: 'Lewitujący bazaltowy sarkofag opleciony tarczami runicznymi; rozsyła sześcioramienne fale mroku.',
    counter: 'Strzelaj w rdzeń między wirującymi płytami pancerza.',
    accent: '#a472ff',
  },
  {
    kind: 'kat',
    name: 'Kat Popiołów',
    role: 'Elita · fale ognia do przeskoku',
    threat: 4,
    fromStage: 3,
    lore: 'Żelazny inkwizytor z płonącym kiścieniem, którego uderzenia ślą po podłodze krąg żaru.',
    counter: 'Przeskakuj poziome fale ognia [Spacja].',
    accent: '#e07a38',
  },
  {
    kind: 'stonoga',
    name: 'Stonoga Otchłani',
    role: 'Wijąca bestia · segmenty',
    threat: 4,
    fromStage: 2,
    lore: 'Wielosegmentowy czerw pustki sunący falowo za własną głową i przecinający drogę ucieczki.',
    counter: 'Trafiaj w świecącą głowę i unikaj sekwencyjnego rozbłysku segmentów.',
    accent: '#b44be8',
  },
  {
    kind: 'gigant',
    name: 'Gigant Popiołów',
    role: 'Kolos · wolny zamach i recovery',
    threat: 4,
    fromStage: 3,
    lore: 'Ociosany z bazaltu i żebra olbrzym; po potężnym uderzeniu w posadzkę na długo odsłania rdzeń.',
    counter: 'Odskocz w bok przed zamachem i kontruj podczas długiej fazy wyczerpania (+35% dmg).',
    accent: '#d95b38',
  },
  {
    kind: 'miniboss',
    name: 'Rzeźnik-Inkwizytor',
    role: 'Mini-Boss · Etap III',
    threat: 5,
    fromStage: 3,
    lore: 'Najwyższy oprawca katedry; w drugiej fazie wpada w krwawy szał i przyzywa deszcz popiołu.',
    counter: 'Używaj Dzwonu [Q] do ogłuszenia i ładuj Transmutację w Oku.',
    accent: '#b92b27',
  },
  {
    kind: 'przeor',
    name: 'Przeor Zgnilizny',
    role: 'Boss Finałowy · Etap V',
    threat: 5,
    fromStage: 5,
    lore: 'Niewidomy kapłan Oka. Trzy fazy liturgii rozpaczy łączą meteory popiołu, fale pustki i sługi.',
    counter: 'Niszcz Pieczęcie, bij w Dzwon i celuj w czuły punkt na piersi.',
    accent: '#ff4f42',
  },
];

export type ArmorShardVariant = 'iron' | 'bone' | 'obsidian';

export function getEnemyImpactMaterial(kind: EnemyKind): {
  hasBlood: boolean;
  armorVariant: ArmorShardVariant | null;
  debrisScale: number;
} {
  switch (kind) {
    case 'monolit':
      return { hasBlood: false, armorVariant: 'obsidian', debrisScale: 1.25 };
    case 'zjawa':
      return { hasBlood: false, armorVariant: null, debrisScale: 0.9 };
    case 'straznik':
    case 'stonoga':
      return { hasBlood: true, armorVariant: 'bone', debrisScale: 1.1 };
    case 'rzeznik':
    case 'ropucha':
      return { hasBlood: true, armorVariant: 'bone', debrisScale: 1.0 };
    case 'kat':
    case 'dzwonnik':
      return { hasBlood: true, armorVariant: 'iron', debrisScale: 1.18 };
    case 'gigant':
    case 'miniboss':
    case 'przeor':
      return { hasBlood: true, armorVariant: 'iron', debrisScale: 1.45 };
    default:
      return { hasBlood: true, armorVariant: null, debrisScale: 0.95 };
  }
}

export function sampleArenaGroundHeight(x: number, z: number, platforms: ArenaPlatform[]): number {
  let maxY = 0;
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    if (p.shape === 'circle') {
      const r = p.radius ?? 0;
      if ((x - p.x) * (x - p.x) + (z - p.z) * (z - p.z) <= r * r) {
        if (p.topY > maxY) maxY = p.topY;
      }
      continue;
    }
    const hw = p.halfW ?? 0;
    const hd = p.halfD ?? 0;
    if (Math.abs(x - p.x) <= hw && Math.abs(z - p.z) <= hd) {
      let y = p.topY;
      if (p.rampAxis === 'x' && hw > 0) {
        const t = Math.max(0, Math.min(1, (x - (p.x - hw)) / (2 * hw)));
        const fromY = p.rampFromY ?? 0;
        const toY = p.rampToY ?? p.topY;
        y = fromY + (toY - fromY) * t;
      } else if (p.rampAxis === 'z' && hd > 0) {
        const t = Math.max(0, Math.min(1, (z - (p.z - hd)) / (2 * hd)));
        const fromY = p.rampFromY ?? 0;
        const toY = p.rampToY ?? p.topY;
        y = fromY + (toY - fromY) * t;
      }
      if (y > maxY) maxY = y;
    }
  }
  return maxY;
}

export const STAGE_ANOMALIES: StageAnomalyDef[] = [
  {
    id: 'none',
    name: 'Spokojne Zaćmienie',
    desc: 'Standardowe prawa katedry bez dodatkowej anomalii.',
    enemySpeedMult: 1,
    enemyHpMult: 1,
    playerDmgMult: 1,
    playerSpeedMult: 1,
    critBonus: 0,
    bellGainMult: 1,
    prefixChanceBonus: 0,
    accent: '#b5a68c',
  },
  {
    id: 'krwawy_ksiezyc',
    name: 'Krwawy Księżyc',
    desc: '+22% szybkość wrogów · +28% twoich obrażeń',
    enemySpeedMult: 1.22,
    enemyHpMult: 1,
    playerDmgMult: 1.28,
    playerSpeedMult: 1.05,
    critBonus: 0.04,
    bellGainMult: 1,
    prefixChanceBonus: 0.08,
    accent: '#d93829',
  },
  {
    id: 'burza_pustki',
    name: 'Burza Pustki',
    desc: '+18% szansy na krytyk · częstsze zdarzenia mapy',
    enemySpeedMult: 1.08,
    enemyHpMult: 1,
    playerDmgMult: 1.08,
    playerSpeedMult: 1.06,
    critBonus: 0.18,
    bellGainMult: 1.15,
    prefixChanceBonus: 0.12,
    accent: '#9c5ce6',
  },
  {
    id: 'laska_popiolu',
    name: 'Łaska Popiołu',
    desc: '+30% ładowania Dzwonu · szybsze skrzynie i strefy',
    enemySpeedMult: 1,
    enemyHpMult: 1.08,
    playerDmgMult: 1.1,
    playerSpeedMult: 1.08,
    critBonus: 0.06,
    bellGainMult: 1.3,
    prefixChanceBonus: 0.05,
    accent: '#e07a38',
  },
  {
    id: 'zelazny_legion',
    name: 'Żelazny Legion',
    desc: 'Wrogowie +24% PŻ · częste Elitarne Prefiksy',
    enemySpeedMult: 0.96,
    enemyHpMult: 1.24,
    playerDmgMult: 1.15,
    playerSpeedMult: 1,
    critBonus: 0.05,
    bellGainMult: 1.18,
    prefixChanceBonus: 0.24,
    accent: '#d9b882',
  },
  {
    id: 'taniec_cieni',
    name: 'Taniec Cieni',
    desc: '+18% prędkość ruchu gracza · +16% szybkość hordy',
    enemySpeedMult: 1.16,
    enemyHpMult: 0.92,
    playerDmgMult: 1.12,
    playerSpeedMult: 1.18,
    critBonus: 0.1,
    bellGainMult: 1.08,
    prefixChanceBonus: 0.1,
    accent: '#5da8a3',
  },
];

export const STAGE_ANOMALY_MAP: Record<StageAnomalyId, StageAnomalyDef> = {
  none: STAGE_ANOMALIES[0],
  krwawy_ksiezyc: STAGE_ANOMALIES[1],
  burza_pustki: STAGE_ANOMALIES[2],
  laska_popiolu: STAGE_ANOMALIES[3],
  zelazny_legion: STAGE_ANOMALIES[4],
  taniec_cieni: STAGE_ANOMALIES[5],
};

export function rollStageAnomaly(stage: number, rng: () => number = Math.random): StageAnomalyDef {
  if (stage <= 1 && rng() < 0.35) {
    return STAGE_ANOMALY_MAP.none;
  }
  const pool = STAGE_ANOMALIES.slice(1);
  const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[idx];
}

export const ENEMY_PREFIXES: Record<EnemyPrefixId, EnemyPrefixDef> = {
  none: {
    id: 'none',
    label: '',
    speedMult: 1,
    hpMult: 1,
    dmgMult: 1,
    cooldownMult: 1,
    colorHex: 0xffffff,
    accent: '#e6dac3',
  },
  szybkonogi: {
    id: 'szybkonogi',
    label: 'Szybkonogi',
    speedMult: 1.42,
    hpMult: 0.9,
    dmgMult: 1.0,
    cooldownMult: 0.88,
    colorHex: 0x5da8a3,
    accent: '#5da8a3',
  },
  pancerny: {
    id: 'pancerny',
    label: 'Pancerny',
    speedMult: 0.86,
    hpMult: 1.55,
    dmgMult: 1.1,
    cooldownMult: 1.05,
    colorHex: 0xd9b882,
    accent: '#d9b882',
  },
  wybuchowy: {
    id: 'wybuchowy',
    label: 'Wybuchowy',
    speedMult: 1.1,
    hpMult: 1.0,
    dmgMult: 1.08,
    cooldownMult: 0.95,
    colorHex: 0xff7034,
    accent: '#ff7034',
  },
  krwiozerczy: {
    id: 'krwiozerczy',
    label: 'Krwiożerczy',
    speedMult: 1.18,
    hpMult: 1.1,
    dmgMult: 1.28,
    cooldownMult: 0.72,
    colorHex: 0xe03b2b,
    accent: '#ff5938',
  },
  widmowy: {
    id: 'widmowy',
    label: 'Widmowy',
    speedMult: 1.25,
    hpMult: 0.95,
    dmgMult: 1.08,
    cooldownMult: 0.85,
    colorHex: 0x9c5ce6,
    accent: '#b77cff',
  },
};

export function rollEnemyPrefix(
  stage: number,
  kind: EnemyKind,
  chanceBonus = 0,
  rng: () => number = Math.random,
): EnemyPrefixDef {
  if (kind === 'przeor' || kind === 'miniboss') return ENEMY_PREFIXES.none;
  const chance = Math.min(0.55, 0.16 + (stage - 1) * 0.045 + chanceBonus);
  if (rng() >= chance) return ENEMY_PREFIXES.none;
  const keys: EnemyPrefixId[] = ['szybkonogi', 'pancerny', 'wybuchowy', 'krwiozerczy', 'widmowy'];
  const idx = Math.min(keys.length - 1, Math.floor(rng() * keys.length));
  return ENEMY_PREFIXES[keys[idx]];
}

export function pickWaveEnemyKind(stage: number, rng: () => number = Math.random): EnemyKind {
  const roll = rng();
  if (stage >= 4 && roll > 0.9) return 'herold';
  if (stage >= 3 && roll > 0.84) return 'monolit';
  if (stage >= 3 && roll > 0.77) return 'gigant';
  if (stage >= 3 && roll > 0.7) return 'kat';
  if (stage >= 3 && roll > 0.63) return 'straznik';
  if (stage >= 2 && roll > 0.55) return 'ropucha';
  if (stage >= 2 && roll > 0.48) return 'zjawa';
  if (stage >= 2 && roll > 0.41) return 'stonoga';
  if (stage >= 2 && roll > 0.34) return 'dzwonnik';
  if (stage >= 2 && roll > 0.27) return 'upior';
  if (stage >= 2 && roll > 0.2) return 'rzeznik';
  if (roll > 0.14) return 'cherub';
  if (roll > 0.09) return 'pijawka';
  if (roll > 0.04) return 'akolita';
  return 'kultysta';
}

export interface AtmosphericFogParams {
  density: number;
  fogRgb: [number, number, number];
  mistOpacity: number;
  shaftIntensity: number;
  volumetricShadowContrast: number;
}

export function computeAtmosphericFogParams(lightRatio: number, madness: number): AtmosphericFogParams {
  const clampedLight = Math.max(0, Math.min(1, lightRatio));
  const clampedMadness = Math.max(0, Math.min(1, madness));

  // Base chiaroscuro plum-obsidian fog thickens dramatically as light fades or sanity drops
  const density = 0.011 + (1 - clampedLight) * 0.0085 + clampedMadness * 0.0135;

  // Color shifts from warm plum-ember twilight (sanity 100%) to bruised abyssal violet-crimson (sanity 0%)
  const r = 0.115 + clampedLight * 0.035 + clampedMadness * 0.105;
  const g = 0.058 + clampedLight * 0.022 - clampedMadness * 0.036;
  const b = 0.135 - clampedLight * 0.012 + clampedMadness * 0.145;

  return {
    density,
    fogRgb: [
      Math.max(0, Math.min(1, r)),
      Math.max(0, Math.min(1, g)),
      Math.max(0, Math.min(1, b)),
    ],
    mistOpacity: 0.16 + (1 - clampedLight) * 0.14 + clampedMadness * 0.34,
    shaftIntensity: 0.85 + clampedLight * 0.35 + clampedMadness * 0.25,
    volumetricShadowContrast: 0.42 + clampedMadness * 0.46,
  };
}
