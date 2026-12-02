import { HEROES } from '../data/heroes.js';
import { getTodayKey } from './formulas.js';

// ============================================================================
// SAVE MANAGER v5 WITH SEAMLESS v1/v2/v3/v4 -> v5 MIGRATION
// ============================================================================
export const SAVE_KEY = 'fridge_king_save_v1';

export const defaultEquip = () => ({ knife: 0, wrap: 0, foil: 0, icepack: 0 });
export const defaultFormation = () => ['withered_scallion', null, null, null, null];
export const defaultWishlist = () => ({ red: null, orange: null });

// 校验心愿单英雄是否存在且稀有度匹配
export const normalizeWishlist = (rawWishlist) => {
  const base = defaultWishlist();
  if (!rawWishlist || typeof rawWishlist !== 'object') return base;
  ['red', 'orange'].forEach((rarity) => {
    const hid = rawWishlist[rarity];
    if (hid && HEROES.some((h) => h.id === hid && h.rarity === rarity)) {
      base[rarity] = hid;
    }
  });
  return base;
};

// 规范化 5 格阵型并确保与 team 视图严格同步
export const normalizeFormation = (rawFormation, rawTeam, heroes = {}) => {
  const result = [null, null, null, null, null];
  const seen = new Set();

  if (Array.isArray(rawFormation) && rawFormation.length > 0) {
    for (let i = 0; i < 5; i++) {
      const hid = rawFormation[i];
      if (hid && !seen.has(hid) && heroes[hid]?.unlocked) {
        result[i] = hid;
        seen.add(hid);
      }
    }
  } else if (Array.isArray(rawTeam)) {
    // 兼容旧版 Save v1/v2：按 team 顺序落入 slot 0..4（保留旧版 1 号位献祭习惯）
    let slot = 0;
    for (let i = 0; i < rawTeam.length && slot < 5; i++) {
      const hid = rawTeam[i];
      if (hid && !seen.has(hid) && heroes[hid]?.unlocked) {
        result[slot] = hid;
        seen.add(hid);
        slot++;
      }
    }
  }

  // 兜底：至少保证 1 名已解锁食材上阵
  if (seen.size === 0) {
    const firstUnlocked = Object.keys(heroes).find((id) => heroes[id]?.unlocked);
    if (firstUnlocked) result[0] = firstUnlocked;
  }

  return result;
};

export const formationToTeam = (formation) => (Array.isArray(formation) ? formation.filter(Boolean) : []);

export const createInitialSave = () => {
  const formation = defaultFormation();
  return {
    saveVersion: 5,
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
    formation,
    team: formationToTeam(formation),
    boxes: { plastic: 8, glass: 2, vacuum: 1, gold: 0 },
    wishlist: defaultWishlist(),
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
    bgmEnabled: true,
  };
};

export const migrateSave = (raw) => {
  const base = createInitialSave();
  if (!raw || typeof raw !== 'object') return base;

  const heroes = { ...base.heroes, ...(raw.heroes || {}) };
  Object.keys(heroes).forEach((hid) => {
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

  const formation = normalizeFormation(raw.formation, raw.team, heroes);
  const team = formationToTeam(formation);
  const wishlist = normalizeWishlist(raw.wishlist);

  const today = getTodayKey();
  const prevDaily = raw.dailyBoss || base.dailyBoss;
  const dailyBoss = prevDaily.date === today
    ? { ...base.dailyBoss, ...prevDaily }
    : { date: today, attemptsLeft: 3, bestDamage: prevDaily.bestDamage || 0 };

  const soundEnabled = raw.soundEnabled !== undefined ? Boolean(raw.soundEnabled) : true;
  const bgmEnabled = raw.bgmEnabled !== undefined ? Boolean(raw.bgmEnabled) : soundEnabled;

  return {
    ...base,
    ...raw,
    saveVersion: 5,
    heroes,
    formation,
    team,
    wishlist,
    boxes: { ...base.boxes, ...(raw.boxes || {}) },
    boxMilestonePts: raw.boxMilestonePts ?? raw.boxPoints ?? 0,
    boxMilestoneClaimed: Array.isArray(raw.boxMilestoneClaimed) ? raw.boxMilestoneClaimed : [],
    towerFloor: raw.towerFloor ?? 1,
    autoTower: Boolean(raw.autoTower),
    dailyBoss,
    soundEnabled,
    bgmEnabled,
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
