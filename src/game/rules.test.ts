import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceBestScore,
  applyIncomingDamage,
  applyMetaGain,
  buyMetaUpgrade,
  chargeBell,
  chargeTransmutation,
  computeAshesEarned,
  computeCritChance,
  computeDamage,
  DEFAULT_META,
  DIFFICULTIES,
  emptyStatuses,
  getActiveResonances,
  getStageConfig,
  metaUpgradeCost,
  metaXpRequired,
  NEUTRAL_RESOLVE,
  PERKS,
  pickPerkChoices,
  rollResolveTest,
  tickSanityAndLight,
  tickStatuses,
} from './rules';

test('darkness increases critical chance and Eye Gaze guarantees crit', () => {
  const bright = computeCritChance(0.14, 1.0, [], NEUTRAL_RESOLVE);
  const dark = computeCritChance(0.14, 0.0, [], NEUTRAL_RESOLVE);
  assert.ok(dark > bright);
  assert.equal(computeCritChance(0.14, 1.0, [], NEUTRAL_RESOLVE, false, true), 1.0);
});

test('mark status applies +35% damage, evolution applies +40%, and perk synergy stacks', () => {
  const baseDmg = computeDamage({
    baseDamage: 100,
    powerLevel: 1,
    isCrit: false,
    statuses: emptyStatuses(),
    perks: [],
    resolve: NEUTRAL_RESOLVE,
    lightRatio: 0.8,
    transmuteActive: false,
  });
  const evolvedDmg = computeDamage({
    baseDamage: 100,
    powerLevel: 1,
    isCrit: false,
    statuses: emptyStatuses(),
    perks: [],
    resolve: NEUTRAL_RESOLVE,
    lightRatio: 0.8,
    transmuteActive: false,
    weaponEvolved: true,
  });
  assert.equal(evolvedDmg, Math.round(baseDmg * 1.4));

  const hunter = PERKS.find((p) => p.id === 'lowca_slabych')!;
  const synergyDmg = computeDamage({
    baseDamage: 100,
    powerLevel: 1,
    isCrit: false,
    statuses: { ...emptyStatuses(), mark: 3 },
    perks: [hunter],
    resolve: NEUTRAL_RESOLVE,
    lightRatio: 0.8,
    transmuteActive: false,
  });
  assert.equal(synergyDmg, Math.round(baseDmg * 1.6));
});

test('dual-perk resonances activate when both required perks are owned', () => {
  const echo = PERKS.find((p) => p.id === 'rytual_echa')!;
  const harvest = PERKS.find((p) => p.id === 'czerwone_zniwa')!;
  assert.equal(getActiveResonances([echo]).length, 0);
  const active = getActiveResonances([echo, harvest]);
  assert.equal(active.length, 1);
  assert.equal(active[0].id, 'krwawy_dzwon');
});

test('incoming damage respects i-frames and absorbs shield first', () => {
  const dodged = applyIncomingDamage({
    hp: 100,
    shield: 20,
    rawDamage: 30,
    iFrames: 0.15,
    perks: [],
    resolve: NEUTRAL_RESOLVE,
    lightRatio: 1,
  });
  assert.equal(dodged.hp, 100);
  assert.equal(dodged.dealt, 0);

  const hit = applyIncomingDamage({
    hp: 100,
    shield: 20,
    rawDamage: 30,
    iFrames: 0,
    perks: [],
    resolve: NEUTRAL_RESOLVE,
    lightRatio: 1,
  });
  assert.equal(hit.blocked, 20);
  assert.equal(hit.hp, 90);
});

test('sanity drops in darkness and triggers resolve test at 0', () => {
  const res = tickSanityAndLight({
    sanity: 1,
    maxSanity: 100,
    light: 5,
    dt: 1.0,
    perks: [],
    resolve: NEUTRAL_RESOLVE,
    inEyeBeam: true,
    inEyeGaze: true,
    enemyAura: 2,
    bossActive: false,
  });
  assert.equal(res.sanity, 0);
  assert.equal(res.triggeredResolveTest, true);
});

test('rollResolveTest yields rare virtue (<0.28) or affliction (>=0.28)', () => {
  let seq = [0.1, 0.5];
  assert.equal(rollResolveTest(() => seq.shift() ?? 0.1).kind, 'virtue');
  seq = [0.6, 0.2];
  assert.equal(rollResolveTest(() => seq.shift() ?? 0.5).kind, 'affliction');
});

test('bell charging and eye transmutation scale with perks', () => {
  const echo = PERKS.find((p) => p.id === 'rytual_echa')!;
  assert.ok(Math.abs(chargeBell(0, 40, [echo], NEUTRAL_RESOLVE) - 54) < 0.01);
  assert.ok(chargeTransmutation(0, 1, true, []).transmute > chargeTransmutation(0, 1, false, []).transmute * 10);
});

test('status effects tick down and burn scales with purifying flame perk', () => {
  const flame = PERKS.find((p) => p.id === 'oczyszczajacy_plomien')!;
  const st = { ...emptyStatuses(), burn: 2.0 };
  assert.ok(tickStatuses(st, 0.5, [flame]).dotDamage > tickStatuses(st, 0.5, []).dotDamage * 1.4);
});

test('stage 3 is miniboss, stage 5 is final boss, meta curve scales smoothly', () => {
  assert.equal(getStageConfig(1, 1).mode, 'survive');
  assert.equal(getStageConfig(2, 2).mode, 'seal');
  assert.equal(getStageConfig(3, 3).mode, 'miniboss');
  assert.equal(getStageConfig(3, 3).bossName, 'Rzeźnik-Inkwizytor');
  assert.equal(getStageConfig(5, 5).mode, 'boss');

  const ashes = computeAshesEarned({ kills: 20, sealsBroken: 4, stage: 3, bossesDefeated: 1 });
  assert.ok(ashes > 200);
  const { next, leveledUp } = applyMetaGain(DEFAULT_META, ashes, metaXpRequired(1) + 10, 20, false, 'rytual_echa');
  assert.equal(leveledUp, true);
  assert.equal(next.level, 2);
  assert.equal(next.lastRelicId, 'rytual_echa');

  assert.ok(!pickPerkChoices(['krwawa_przysiega'], () => 0.1, 3).some((p) => p.id === 'krwawa_przysiega'));
  assert.equal(advanceBestScore(400, 750.4), 750);
});

test('difficulty tiers scale ashes and meta upgrades deduct ashes properly', () => {
  const normalAshes = computeAshesEarned({ kills: 15, sealsBroken: 2, stage: 2, bossesDefeated: 0, difficulty: 'pokutnik' });
  const nightAshes = computeAshesEarned({ kills: 15, sealsBroken: 2, stage: 2, bossesDefeated: 0, difficulty: 'zacmienie' });
  assert.equal(nightAshes, normalAshes * 2);
  assert.ok(DIFFICULTIES.zacmienie.hpMult > DIFFICULTIES.inkwizytor.hpMult);

  const poor = { ...DEFAULT_META, ashes: 10 };
  assert.equal(buyMetaUpgrade(poor, 'hp'), null);

  const rich = { ...DEFAULT_META, ashes: 120 };
  const bought = buyMetaUpgrade(rich, 'dmg');
  assert.ok(bought !== null);
  assert.equal(bought!.upgrades.dmg, 1);
  assert.equal(bought!.ashes, 120 - metaUpgradeCost('dmg', 0));
});

test('bestiary covers all 17 enemy kinds, 7 weapons, pacts, and combo labels escalate', async () => {
  const { BESTIARY, getComboLabel, PACTS, PACT_MAP, WEAPON_ORDER, WEAPONS } = await import('./rules');
  const kinds = new Set(BESTIARY.map((b) => b.kind));
  const expected = [
    'kultysta',
    'akolita',
    'pijawka',
    'rzeznik',
    'upior',
    'herold',
    'straznik',
    'dzwonnik',
    'ropucha',
    'cherub',
    'zjawa',
    'monolit',
    'kat',
    'stonoga',
    'gigant',
    'miniboss',
    'przeor',
  ];
  assert.equal(BESTIARY.length, 17);
  for (const k of expected) {
    assert.ok(kinds.has(k as never), `Missing bestiary entry: ${k}`);
  }
  assert.equal(WEAPON_ORDER.length, 7);
  for (const wid of WEAPON_ORDER) {
    assert.ok(WEAPONS[wid].specialCooldown > 0, `Missing special cooldown for ${wid}`);
    assert.ok(WEAPONS[wid].pierce >= 1, `Missing pierce for ${wid}`);
  }
  assert.equal(PACTS.length, 4);
  assert.ok(PACT_MAP.krew.dmgMult > 1 && PACT_MAP.krew.dmgTakenMult > 1);
  assert.ok(PACT_MAP.zacmienie.critBonus > 0 && PACT_MAP.zacmienie.lightDrainMult > 1);
  assert.ok(PACT_MAP.horda.rewardMult > 1 && PACT_MAP.horda.enemyBudgetMult > 1);
  assert.equal(getComboLabel(1), '');
  assert.equal(getComboLabel(3), 'RZEŹ');
  assert.equal(getComboLabel(6), 'KRWAWA SERIA');
  assert.equal(getComboLabel(13), 'APOTEOZA RZEZI');
});

test('enemy impact material classifies blood and 3D armor shard types accurately', async () => {
  const { getEnemyImpactMaterial } = await import('./rules');
  assert.deepEqual(getEnemyImpactMaterial('monolit'), {
    hasBlood: false,
    armorVariant: 'obsidian',
    debrisScale: 1.25,
  });
  assert.equal(getEnemyImpactMaterial('zjawa').hasBlood, false);
  assert.equal(getEnemyImpactMaterial('zjawa').armorVariant, null);
  assert.equal(getEnemyImpactMaterial('straznik').hasBlood, true);
  assert.equal(getEnemyImpactMaterial('straznik').armorVariant, 'bone');
  assert.equal(getEnemyImpactMaterial('kat').armorVariant, 'iron');
  assert.equal(getEnemyImpactMaterial('przeor').armorVariant, 'iron');
});

test('sampleArenaGroundHeight resolves flat circles, boxes, and linear ramps', async () => {
  const { sampleArenaGroundHeight } = await import('./rules');
  const platforms = [
    { id: 'dais', shape: 'circle' as const, x: 0, z: 0, radius: 6, topY: 0.85 },
    { id: 'east', shape: 'box' as const, x: 22, z: 0, halfW: 4, halfD: 10, topY: 2.4 },
    {
      id: 'ramp_x',
      shape: 'box' as const,
      x: 10,
      z: 0,
      halfW: 2,
      halfD: 2,
      topY: 1.0,
      rampAxis: 'x' as const,
      rampFromY: 0,
      rampToY: 1.0,
    },
    {
      id: 'ramp_z',
      shape: 'box' as const,
      x: 0,
      z: -10,
      halfW: 2,
      halfD: 2,
      topY: 1.8,
      rampAxis: 'z' as const,
      rampFromY: 1.8,
      rampToY: 0,
    },
  ];
  assert.equal(sampleArenaGroundHeight(15, 15, platforms), 0);
  assert.equal(sampleArenaGroundHeight(0, 0, platforms), 0.85);
  assert.equal(sampleArenaGroundHeight(22, 0, platforms), 2.4);
  assert.ok(Math.abs(sampleArenaGroundHeight(10, 0, platforms) - 0.5) < 0.001);
  assert.ok(Math.abs(sampleArenaGroundHeight(0, -10, platforms) - 0.9) < 0.001);
});

test('stage anomalies, elite enemy prefixes, and wave spawner RNG stay bounded', async () => {
  const {
    ARENA_RADIUS,
    ENEMY_PREFIXES,
    pickWaveEnemyKind,
    rollEnemyPrefix,
    rollStageAnomaly,
    STAGE_ANOMALIES,
  } = await import('./rules');

  assert.equal(ARENA_RADIUS, 36);
  assert.equal(rollStageAnomaly(1, () => 0.1).id, 'none');
  const rolledAnomaly = rollStageAnomaly(2, () => 0.3);
  assert.ok(STAGE_ANOMALIES.some((a) => a.id === rolledAnomaly.id && a.id !== 'none'));

  assert.equal(rollEnemyPrefix(4, 'przeor', 1, () => 0).id, 'none');
  assert.equal(rollEnemyPrefix(4, 'miniboss', 1, () => 0).id, 'none');

  let calls = 0;
  const seq = [0.01, 0.45];
  const prefix = rollEnemyPrefix(2, 'kultysta', 0, () => seq[calls++] ?? 0);
  assert.ok(prefix.id !== 'none');
  assert.ok(ENEMY_PREFIXES[prefix.id]);

  assert.equal(pickWaveEnemyKind(1, () => 0.01), 'kultysta');
  assert.equal(pickWaveEnemyKind(4, () => 0.95), 'herold');
});

test('computeAtmosphericFogParams intensifies fog density, violet-crimson shift, and shadow contrast with madness', async () => {
  const { computeAtmosphericFogParams } = await import('./rules');
  const calm = computeAtmosphericFogParams(1.0, 0.0);
  const darkMad = computeAtmosphericFogParams(0.25, 0.9);

  assert.ok(darkMad.density > calm.density * 1.8);
  assert.ok(darkMad.mistOpacity > calm.mistOpacity * 2.0);
  assert.ok(darkMad.volumetricShadowContrast > calm.volumetricShadowContrast);
  // Madness boosts abyssal violet/crimson (r & b) while suppressing green
  assert.ok(darkMad.fogRgb[2] > calm.fogRgb[2]);
  assert.ok(darkMad.fogRgb[1] < calm.fogRgb[1]);
});
