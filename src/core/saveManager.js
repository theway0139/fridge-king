import { getTodayKey } from './formulas.js';

// ============================================================================
// SAVE MANAGER v2 WITH MIGRATION
// ============================================================================
export const SAVE_KEY = 'fridge_king_save_v1';

export const defaultEquip = () => ({ knife: 0, wrap: 0, foil: 0, icepack: 0 });

export const createInitialSave = () => ({
  saveVersion: 2,
  lastActiveAt: Date.now(),
  stage: 1,
  maxStage: 1,
  bossFailed: false,
  salt: 200,
  wraps: 15,
  eggLevel: 1,
  eggBreakthrough: 0,
  heroes: {
    withered_scallion: { unlocked: true, level: 1, stars: 1, shards: 0, breakthrough: 0, equip: defaultEquip() },
  },
  team: ['withered_scallion'],
  boxes: { plastic: 8, glass: 2, vacuum: 1, gold: 0 },
  boxMilestonePts: 0,
  boxMilestoneClaimed: [], // e.g. [50, 150]
  towerFloor: 1,
  autoTower: false,
  dailyBoss: {
    date: getTodayKey(),
    attemptsLeft: 3,
    bestDamage: 0,
  },
  soundEnabled: true,
});

export const migrateSave = (raw) => {
  const base = createInitialSave();
  if (!raw || typeof raw !== 'object') return base;

  const heroes = { ...base.heroes, ...(raw.heroes || {}) };
  Object.keys(heroes).forEach(hid => {
    heroes[hid] = {
      unlocked: false,
      level: 1,
      stars: 1,
      shards: 0,
      breakthrough: 0,
      ...heroes[hid],
      equip: { ...defaultEquip(), ...(heroes[hid]?.equip || {}) },
    };
  });

  const today = getTodayKey();
  const prevDaily = raw.dailyBoss || base.dailyBoss;
  const dailyBoss = prevDaily.date === today
    ? { ...base.dailyBoss, ...prevDaily }
    : { date: today, attemptsLeft: 3, bestDamage: prevDaily.bestDamage || 0 };

  return {
    ...base,
    ...raw,
    saveVersion: 2,
    heroes,
    boxes: { ...base.boxes, ...(raw.boxes || {}) },
    boxMilestonePts: raw.boxMilestonePts ?? raw.boxPoints ?? 0,
    boxMilestoneClaimed: Array.isArray(raw.boxMilestoneClaimed) ? raw.boxMilestoneClaimed : [],
    towerFloor: raw.towerFloor ?? 1,
    autoTower: Boolean(raw.autoTower),
    dailyBoss,
  };
};

export const loadSave = () => {
  try {
    const rawStr = localStorage.getItem(SAVE_KEY);
    if (!rawStr) return { data: createInitialSave(), offlineSeconds: 0 };
    const parsed = JSON.parse(rawStr);
    const migrated = migrateSave(parsed);
    const now = Date.now();
    const diffSec = Math.max(0, Math.floor((now - (migrated.lastActiveAt || now)) / 1000));
    migrated.lastActiveAt = now;
    return { data: migrated, offlineSeconds: diffSec };
  } catch (e) {
    return { data: createInitialSave(), offlineSeconds: 0 };
  }
};

export const saveToStorage = (saveData) => {
  try {
    const payload = { ...saveData, lastActiveAt: Date.now() };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    return true;
  } catch (e) {
    return false;
  }
};

export const encodeSaveCode = (saveData) => {
  const json = JSON.stringify({ ...saveData, lastActiveAt: Date.now() });
  return btoa(unescape(encodeURIComponent(json)));
};

export const decodeSaveCode = (code) => {
  const parsed = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
  return migrateSave(parsed);
};
