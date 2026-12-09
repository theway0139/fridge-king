import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createInitialSave,
  migrateSave,
  parseRawSave,
  loadSave,
  loadNativeBackupSave,
  saveToStorage,
  encodeSaveCode,
  decodeSaveCode,
} from '../src/core/saveManager.js';
import { FORMULAS } from '../src/core/formulas.js';
import { isNativePlatform, getPlatform, isIOS, isAndroid, isWeb } from '../src/platform/env.js';
import { getStorageItem, setStorageItem, removeStorageItem, getNativeBackupItem } from '../src/platform/storage.js';
import { HAPTICS } from '../src/platform/haptics.js';
import { subscribeAppLifecycle, subscribeBackButton, minimizeOrExitApp } from '../src/platform/lifecycle.js';
import { resolveTheme, applyTheme, applyUiScale, watchSystemTheme } from '../src/platform/uiPrefs.js';

test('createInitialSave initializes Save v10 defaults with hapticsEnabled', () => {
  const save = createInitialSave();
  assert.equal(save.saveVersion, 10);
  assert.equal(save.hapticsEnabled, true);
  assert.equal(save.soundEnabled, true);
  assert.equal(save.bgmEnabled, true);
  assert.equal(save.uiScale, 'large');
  assert.equal(save.uiTheme, 'night');
  assert.equal(save.battleSpeed, 1);
  assert.deepEqual(save.team, ['withered_scallion']);
});

test('migrateSave upgrades legacy v1 save seamlessly to Save v10', () => {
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
  assert.equal(migrated.saveVersion, 10);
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
  assert.equal(m1.saveVersion, 10);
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
  assert.equal(parsed.data.saveVersion, 10);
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

test('encodeSaveCode and decodeSaveCode round-trip Save v10 fields', () => {
  const initial = createInitialSave();
  initial.stage = 88;
  initial.maxStage = 95;
  initial.hapticsEnabled = false;
  initial.uiTheme = 'auto';

  const code = encodeSaveCode(initial);
  const decoded = decodeSaveCode(code);

  assert.equal(decoded.saveVersion, 10);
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
  assert.equal(loaded.data.saveVersion, 10);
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
