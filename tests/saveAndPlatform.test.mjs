import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DAILY_QUICK_IDLE_LIMIT,
  QUICK_IDLE_SECONDS,
  createInitialSave,
  migrateSave,
  parseRawSave,
  loadSave,
  loadNativeBackupSave,
  saveToStorage,
  encodeSaveCode,
  decodeSaveCode,
} from '../src/core/saveManager.js';
import {
  hasEquipActionBadge,
  hasClaimableBoxMilestone,
  calcClaimAllMilestones,
  calcClaimIdleChest,
  calcQuickIdle,
  getSmartNextGoal,
  applyBoxesOpeningToSave,
  rollBoxesOpening,
} from '../src/core/engine.js';
import { FORMULAS } from '../src/core/formulas.js';
import { isNativePlatform, getPlatform, isIOS, isAndroid, isWeb } from '../src/platform/env.js';
import { getStorageItem, setStorageItem, removeStorageItem, getNativeBackupItem } from '../src/platform/storage.js';
import { HAPTICS } from '../src/platform/haptics.js';
import { subscribeAppLifecycle, subscribeBackButton, minimizeOrExitApp } from '../src/platform/lifecycle.js';
import { resolveTheme, applyTheme, applyUiScale, watchSystemTheme } from '../src/platform/uiPrefs.js';

test('createInitialSave initializes Save v11 defaults with hapticsEnabled and idle chest state', () => {
  const save = createInitialSave();
  assert.equal(save.saveVersion, 11);
  assert.equal(typeof save.idleChestLastClaimAt, 'number');
  assert.equal(save.quickIdle.left, DAILY_QUICK_IDLE_LIMIT);
  assert.equal(save.hapticsEnabled, true);
  assert.equal(save.soundEnabled, true);
  assert.equal(save.bgmEnabled, true);
  assert.equal(save.uiScale, 'large');
  assert.equal(save.uiTheme, 'night');
  assert.equal(save.battleSpeed, 1);
  assert.deepEqual(save.team, ['withered_scallion']);
});

test('migrateSave upgrades legacy v1 save seamlessly to Save v11', () => {
  const legacyV1 = {
    stage: 128,
    maxStage: 145,
    salt: 99999,
    wraps: 42,
    boxPoints: 230,
    team: ['zombie_pork', 'withered_scallion'],
    heroes: {
      withered_scallion: { unlocked: true, level: 80, stars: 3, shards: 12, equip: { knife: 50, wrap: 40, foil: 30, icepack: 20 } },
      zombie_pork: { unlocked: true, level: 120, stars: 5, shards: 4, equip: { knife: 120, wrap: 105, foil: 90, icepack: 80 } },
    },
  };

  const migrated = migrateSave(legacyV1);
  assert.equal(migrated.saveVersion, 11);
  assert.equal(migrated.stage, 128);
  assert.equal(migrated.maxStage, 145);
  assert.equal(migrated.salt, 99999);
  assert.equal(migrated.boxMilestonePts, 230);
  assert.equal(migrated.hapticsEnabled, true);
  assert.deepEqual(migrated.formation, ['zombie_pork', 'withered_scallion', null, null, null]);
  assert.deepEqual(migrated.team, ['zombie_pork', 'withered_scallion']);
  // Infer breakthrough tier for equip > 100
  assert.equal(migrated.heroes.zombie_pork.equipTier.knife, 1);
  assert.equal(migrated.heroes.zombie_pork.equipTier.wrap, 1);
  assert.equal(migrated.heroes.zombie_pork.equipTier.foil, 0);
  assert.deepEqual(migrated.heroes.zombie_pork.talents, { t1: null, t2: null, t3: null });
});

test('migrateSave preserves v9 settings and handles hapticsEnabled explicitly', () => {
  const v9Default = { saveVersion: 9, stage: 55, maxStage: 60, uiScale: 'xlarge', uiTheme: 'day', battleSpeed: 2 };
  const m1 = migrateSave(v9Default);
  assert.equal(m1.saveVersion, 11);
  assert.equal(m1.hapticsEnabled, true);
  assert.equal(m1.uiScale, 'xlarge');
  assert.equal(m1.uiTheme, 'day');
  assert.equal(m1.battleSpeed, 2);

  const v9DisabledHaptics = { ...v9Default, hapticsEnabled: false };
  const m2 = migrateSave(v9DisabledHaptics);
  assert.equal(m2.hapticsEnabled, false);
});

test('parseRawSave calculates offlineSeconds and clamps negative clock skew to 0', () => {
  const now = 1_700_000_000_000;
  const twoHoursAgo = now - 7200 * 1000;
  const raw = JSON.stringify({ saveVersion: 9, stage: 20, lastActiveAt: twoHoursAgo });
  const parsed = parseRawSave(raw, now);

  assert.equal(parsed.fromStorage, true);
  assert.equal(parsed.offlineSeconds, 7200);
  assert.equal(parsed.data.saveVersion, 11);
  assert.equal(parsed.data.lastActiveAt, now);

  const futureSkew = JSON.stringify({ saveVersion: 9, stage: 20, lastActiveAt: now + 500_000 });
  const clamped = parseRawSave(futureSkew, now);
  assert.equal(clamped.offlineSeconds, 0);
});

test('FORMULAS.calcOfflineRewards enforces 60s minimum and 8h cap', () => {
  assert.equal(FORMULAS.calcOfflineRewards(0, 10), null);
  assert.equal(FORMULAS.calcOfflineRewards(59, 10), null);

  const oneHour = FORMULAS.calcOfflineRewards(3600, 10);
  assert.ok(oneHour);
  assert.equal(oneHour.seconds, 3600);
  assert.ok(oneHour.salt > 0);
  assert.equal(oneHour.boxes, 6);

  const capped = FORMULAS.calcOfflineRewards(24 * 3600, 10);
  assert.ok(capped);
  assert.equal(capped.seconds, 8 * 3600);
});

test('encodeSaveCode and decodeSaveCode round-trip Save v11 fields', () => {
  const initial = createInitialSave();
  initial.stage = 88;
  initial.maxStage = 95;
  initial.hapticsEnabled = false;
  initial.uiTheme = 'auto';

  const code = encodeSaveCode(initial);
  const decoded = decodeSaveCode(code);

  assert.equal(decoded.saveVersion, 11);
  assert.equal(decoded.stage, 88);
  assert.equal(decoded.maxStage, 95);
  assert.equal(decoded.hapticsEnabled, false);
  assert.equal(decoded.uiTheme, 'auto');
});

test('platform adapter modules are safe in non-browser Node environment', async () => {
  assert.equal(isNativePlatform(), false);
  assert.equal(getPlatform(), 'web');
  assert.equal(isIOS(), false);
  assert.equal(isAndroid(), false);
  assert.equal(isWeb(), true);

  assert.equal(getStorageItem('nonexistent_key'), null);
  assert.equal(setStorageItem('nonexistent_key', '123'), false);
  removeStorageItem('nonexistent_key');
  assert.equal(await getNativeBackupItem('nonexistent_key'), null);

  const loaded = loadSave();
  assert.equal(loaded.fromStorage, false);
  assert.equal(loaded.data.saveVersion, 11);
  assert.equal(await loadNativeBackupSave(), null);
  assert.equal(saveToStorage(loaded.data), false);

  HAPTICS.setEnabled(false);
  HAPTICS.tap();
  HAPTICS.setEnabled(true);
  HAPTICS.tap();
  HAPTICS.crit();
  HAPTICS.heavy();
  HAPTICS.success();
  HAPTICS.warning();

  const unsubLife = subscribeAppLifecycle({ onBackground() {}, onForeground() {}, onExit() {} });
  unsubLife();
  const unsubBack = subscribeBackButton(() => {});
  unsubBack();
  minimizeOrExitApp();

  assert.equal(resolveTheme('day'), 'day');
  assert.equal(resolveTheme('night'), 'night');
  assert.equal(applyTheme('day'), 'day');
  applyUiScale('large');
  const unsubTheme = watchSystemTheme(() => {});
  unsubTheme();
});

test('Save v11 migration preserves/infers idleChestLastClaimAt and normalizes quickIdle', () => {
  const todayKey = createInitialSave().quickIdle.date;

  const v1 = migrateSave({
    saveVersion: 1,
    stage: 10,
    maxStage: 10,
    lastActiveAt: 1700000000000,
    heroes: { withered_scallion: { level: 5, shards: 0, stars: 0 } },
    team: ['withered_scallion'],
  });
  assert.equal(v1.saveVersion, 11);
  assert.equal(v1.idleChestLastClaimAt, 1700000000000);
  assert.equal(v1.quickIdle.date, todayKey);
  assert.equal(v1.quickIdle.left, DAILY_QUICK_IDLE_LIMIT);

  const v10Today = migrateSave({
    saveVersion: 10,
    stage: 40,
    maxStage: 42,
    lastActiveAt: 1700000999000,
    idleChestLastClaimAt: 1700000123456,
    quickIdle: { date: todayKey, left: 1 },
  });
  assert.equal(v10Today.saveVersion, 11);
  assert.equal(v10Today.idleChestLastClaimAt, 1700000123456);
  assert.equal(v10Today.quickIdle.date, todayKey);
  assert.equal(v10Today.quickIdle.left, 1);

  const v10Clamped = migrateSave({
    saveVersion: 10,
    quickIdle: { date: todayKey, left: 99 },
  });
  assert.equal(v10Clamped.quickIdle.left, DAILY_QUICK_IDLE_LIMIT);

  const v10Rollover = migrateSave({
    saveVersion: 10,
    quickIdle: { date: '2000-01-01', left: 0 },
  });
  assert.equal(v10Rollover.quickIdle.date, todayKey);
  assert.equal(v10Rollover.quickIdle.left, DAILY_QUICK_IDLE_LIMIT);
});

test('calcClaimIdleChest requires >= 60s and grants salt & plastic boxes', () => {
  const t0 = 1700000000000;
  const base = {
    ...createInitialSave(),
    idleChestLastClaimAt: t0,
    salt: 100,
    boxes: { plastic: 0, glass: 0, vacuum: 0, gold: 0 },
  };

  const tooSoon = calcClaimIdleChest(base, t0 + 30_000);
  assert.equal(tooSoon.changed, false);

  const claimed = calcClaimIdleChest(base, t0 + 3600_000);
  assert.equal(claimed.changed, true);
  assert.ok(claimed.nextSave.salt > base.salt);
  assert.ok(claimed.nextSave.boxes.plastic > base.boxes.plastic);
  assert.equal(claimed.nextSave.idleChestLastClaimAt, t0 + 3600_000);
});

test('calcQuickIdle grants 2h idle reward and enforces daily limit', () => {
  const base = {
    ...createInitialSave(),
    stage: 50,
    maxStage: 50,
    salt: 0,
    boxes: { plastic: 0, glass: 0, vacuum: 0, gold: 0 },
  };
  assert.equal(QUICK_IDLE_SECONDS, 7200);
  assert.equal(base.quickIdle.left, 2);

  const first = calcQuickIdle(base);
  assert.equal(first.changed, true);
  assert.equal(first.nextSave.quickIdle.left, 1);
  assert.ok(first.nextSave.salt > 0);
  assert.ok(first.nextSave.boxes.plastic > 0);

  const second = calcQuickIdle(first.nextSave);
  assert.equal(second.changed, true);
  assert.equal(second.nextSave.quickIdle.left, 0);
  assert.ok(second.nextSave.salt > first.nextSave.salt);

  const exhausted = calcQuickIdle(second.nextSave);
  assert.equal(exhausted.changed, false);
});

test('calcClaimAllMilestones and hasClaimableBoxMilestone handle cycle wrap', () => {
  const base = createInitialSave();
  assert.equal(hasClaimableBoxMilestone(base), false);

  const ready = {
    ...base,
    boxMilestonePts: 520,
    boxMilestoneClaimed: [],
  };
  assert.equal(hasClaimableBoxMilestone(ready), true);

  const res = calcClaimAllMilestones(ready);
  assert.equal(res.changed, true);
  assert.equal(res.nextSave.boxMilestonePts, 20);
  assert.deepEqual(res.nextSave.boxMilestoneClaimed, []);
  assert.equal(hasClaimableBoxMilestone(res.nextSave), false);
});

test('hasEquipActionBadge detects empty unlocked Lv.50 refine slot', () => {
  const base = createInitialSave();
  const baseHero = base.heroes.withered_scallion;

  const noWraps = {
    ...base,
    wraps: 0,
    heroes: {
      ...base.heroes,
      withered_scallion: {
        ...baseHero,
        equip: { knife: 50, wrap: 1, foil: 1, icepack: 1 },
        equipTier: { knife: 2, wrap: 1, foil: 1, icepack: 1 },
        equipAffixes: { knife: [], wrap: [], foil: [], icepack: [] },
      },
    },
  };
  assert.equal(hasEquipActionBadge(noWraps), false);

  const withWraps = {
    ...noWraps,
    wraps: 100,
  };
  assert.equal(hasEquipActionBadge(withWraps), true);
});

test('getSmartNextGoal respects priority ordering', () => {
  const base = createInitialSave();

  const s1 = {
    ...base,
    boxes: { plastic: 3, glass: 0, vacuum: 0, gold: 0 },
  };
  assert.equal(getSmartNextGoal(s1, {}, null)?.id, 'open_starter_boxes');

  const s2 = {
    ...base,
    boxes: { plastic: 0, glass: 0, vacuum: 0, gold: 0 },
    heroes: {
      ...base.heroes,
      zombie_meat: { unlocked: true, level: 1, shards: 0, stars: 1 },
    },
    formation: ['withered_scallion', null, null, null, null],
    team: ['withered_scallion'],
  };
  assert.equal(getSmartNextGoal(s2, {}, null)?.id, 'deploy_new_hero');

  const s3 = {
    ...s2,
    formation: ['withered_scallion', 'zombie_meat', null, null, null],
    team: ['withered_scallion', 'zombie_meat'],
    maxStage: 5,
  };
  const stageMilestone = { claimable: true, milestone: { stage: 10 } };
  assert.equal(getSmartNextGoal(s3, {}, stageMilestone)?.id, 'claim_stage_milestone');

  const s4 = {
    ...s3,
    salt: 100_000,
  };
  assert.equal(getSmartNextGoal(s4, {}, null)?.id, 'upgrade_hero');

  const s5 = {
    ...s3,
    salt: 0,
  };
  assert.equal(
    getSmartNextGoal(s5, { microwaveEnergy: 100, microwaveActive: 0 }, null)?.id,
    'use_microwave',
  );
  assert.equal(
    getSmartNextGoal(s5, { microwaveEnergy: 50, microwaveActive: 0 }, null),
    null,
  );
});

test('applyBoxesOpeningToSave initializes equip, equipTier, equipAffixes, and talents on new heroes', () => {
  let state = {
    ...createInitialSave(),
    boxes: { plastic: 0, glass: 0, vacuum: 0, gold: 500 },
  };
  for (let i = 0; i < 5; i += 1) {
    const roll = rollBoxesOpening(state, 'gold', 100);
    state = applyBoxesOpeningToSave(state, 'gold', roll);
  }
  const newHeroIds = Object.keys(state.heroes).filter((id) => id !== 'withered_scallion');
  assert.ok(newHeroIds.length > 0, 'Expected at least one newly unlocked hero from gold boxes');
  for (const id of newHeroIds) {
    const hero = state.heroes[id];
    assert.ok(hero.equip && typeof hero.equip.knife === 'number');
    assert.ok(hero.equipTier && typeof hero.equipTier.knife === 'number');
    assert.ok(hero.equipAffixes && Array.isArray(hero.equipAffixes.knife));
    assert.ok(hero.talents && typeof hero.talents === 'object');
  }
});
