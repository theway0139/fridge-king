import { HEROES } from '../data/heroes.js';
import { AFFIX_POOL, AFFIX_RARITIES } from '../data/equipment.js';
import { getStorageItem, setStorageItem, getNativeBackupItem } from '../platform/storage.js';
import { getTodayKey } from './formulas.js';

// ============================================================================
// SAVE MANAGER v11 WITH SEAMLESS v1~v10 -> v11 MIGRATION
// ============================================================================
export const SAVE_KEY = 'fridge_king_save_v1';

export const defaultEquip = () => ({ knife: 0, wrap: 0, foil: 0, icepack: 0 });
export const defaultEquipTier = () => ({ knife: 0, wrap: 0, foil: 0, icepack: 0 });
export const defaultEquipAffixes = () => ({ knife: [], wrap: [], foil: [], icepack: [] });
export const defaultTalents = () => ({ t1: null, t2: null, t3: null });
export const defaultFormation = () => ['withered_scallion', null, null, null, null];
export const defaultWishlist = () => ({ red: null, orange: null });

// v9~v11 界面、战斗与挂机偏好设置
export const UI_SCALE_IDS = ['normal', 'large', 'xlarge'];
export const UI_THEME_IDS = ['night', 'day', 'auto'];
export const BATTLE_SPEED_UNLOCK_STAGE = 30; // 通关第 30 关（maxStage > 30）解锁二倍速
export const isBattleSpeedUnlocked = (save) => (Number(save?.maxStage) || 1) > BATTLE_SPEED_UNLOCK_STAGE;
export const DAILY_QUICK_IDLE_LIMIT = 2;
export const QUICK_IDLE_SECONDS = 2 * 3600;

const VALID_AFFIX_KEYS = new Set(AFFIX_POOL.map((a) => a.key));
const VALID_AFFIX_RARITIES = new Set(AFFIX_RARITIES.map((r) => r.id));

// 兼容老存档：若装备等级已超过 100/200/400 且缺少 equipTier，自动推断已突破阶数避免卡死
const inferEquipTier = (equip = {}, rawTier = {}) => {
  const out = defaultEquipTier();
  ['knife', 'wrap', 'foil', 'icepack'].forEach((slot) => {
    const lv = Math.max(0, equip?.[slot] || 0);
    const inferred = lv > 400 ? 3 : lv > 200 ? 2 : lv > 100 ? 1 : 0;
    const saved = Number(rawTier?.[slot]);
    out[slot] = Number.isFinite(saved) ? Math.max(inferred, Math.max(0, saved)) : inferred;
  });
  return out;
};

// 规范化厨具精炼词条数组（最多 3 槽，过滤非法项）
export const normalizeEquipAffixes = (raw) => {
  const out = defaultEquipAffixes();
  if (!raw || typeof raw !== 'object') return out;
  ['knife', 'wrap', 'foil', 'icepack'].forEach((slot) => {
    const arr = Array.isArray(raw[slot]) ? raw[slot].slice(0, 3) : [];
    out[slot] = arr.map((item) => {
      if (!item || typeof item !== 'object') return null;
      if (!VALID_AFFIX_KEYS.has(item.key)) return null;
      const rarity = VALID_AFFIX_RARITIES.has(item.rarity) ? item.rarity : 'rare';
      const val = Number(item.val);
      if (!Number.isFinite(val) || val <= 0) return null;
      return { key: item.key, rarity, val, locked: Boolean(item.locked) };
    });
  });
  return out;
};

// 规范化食材觉醒天赋（每层仅允许 'a' | 'b' | null）
export const normalizeTalents = (raw) => {
  const out = defaultTalents();
  if (!raw || typeof raw !== 'object') return out;
  ['t1', 't2', 't3'].forEach((k) => {
    const v = raw[k];
    out[k] = v === 'a' || v === 'b' ? v : null;
  });
  return out;
};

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
  const now = Date.now();
  return {
    saveVersion: 11,
    lastActiveAt: now,
    idleChestLastClaimAt: now,
    stage: 1,
    maxStage: 1,
    bossFailed: false,
    salt: 200,
    wraps: 15,
    eggLevel: 1,
    eggBreakthrough: 0,
    heroes: {
      withered_scallion: {
        unlocked: true,
        level: 1,
        stars: 1,
        shards: 0,
        breakthrough: 0,
        equip: defaultEquip(),
        equipTier: defaultEquipTier(),
        equipAffixes: defaultEquipAffixes(),
        talents: defaultTalents(),
      },
    },
    formation,
    team: formationToTeam(formation),
    boxes: { plastic: 8, glass: 2, vacuum: 1, gold: 0 },
    wishlist: defaultWishlist(),
    boxMilestonePts: 0,
    boxMilestoneClaimed: [], // e.g. [50, 150]
    claimedStageMilestones: [], // e.g. [5, 10, 20, 100, 1000]
    towerFloor: 1,
    autoTower: false,
    dailyBoss: {
      date: getTodayKey(),
      attemptsLeft: 3,
      bestDamage: 0,
    },
    quickIdle: {
      date: getTodayKey(),
      left: DAILY_QUICK_IDLE_LIMIT,
    },
    soundEnabled: true,
    bgmEnabled: true,
    hapticsEnabled: true,
    uiScale: 'large',
    uiTheme: 'night',
    battleSpeed: 1,
  };
};

export const migrateSave = (raw) => {
  const base = createInitialSave();
  if (!raw || typeof raw !== 'object') return base;

  const heroes = { ...base.heroes, ...(raw.heroes || {}) };
  Object.keys(heroes).forEach((hid) => {
    const equip = { ...defaultEquip(), ...(heroes[hid]?.equip || {}) };
    heroes[hid] = {
      unlocked: false,
      level: 1,
      stars: 1,
      shards: 0,
      breakthrough: 0,
      ...heroes[hid],
      equip,
      equipTier: inferEquipTier(equip, heroes[hid]?.equipTier),
      equipAffixes: normalizeEquipAffixes(heroes[hid]?.equipAffixes),
      talents: normalizeTalents(heroes[hid]?.talents),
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

  const prevQuick = raw.quickIdle;
  const quickIdle = prevQuick && prevQuick.date === today
    ? {
        date: today,
        left: Math.max(0, Math.min(DAILY_QUICK_IDLE_LIMIT, Math.floor(Number(prevQuick.left) || 0))),
      }
    : { date: today, left: DAILY_QUICK_IDLE_LIMIT };

  const rawIdleAt = Number(raw.idleChestLastClaimAt);
  const rawLastAt = Number(raw.lastActiveAt);
  const idleChestLastClaimAt = (Number.isFinite(rawIdleAt) && rawIdleAt > 0)
    ? rawIdleAt
    : (Number.isFinite(rawLastAt) && rawLastAt > 0 ? rawLastAt : Date.now());

  const soundEnabled = raw.soundEnabled !== undefined ? Boolean(raw.soundEnabled) : true;
  const bgmEnabled = raw.bgmEnabled !== undefined ? Boolean(raw.bgmEnabled) : soundEnabled;
  const hapticsEnabled = raw.hapticsEnabled !== undefined ? Boolean(raw.hapticsEnabled) : true;
  const claimedStageMilestones = Array.isArray(raw.claimedStageMilestones)
    ? Array.from(new Set(raw.claimedStageMilestones.map((x) => Math.floor(Number(x))).filter((x) => Number.isFinite(x) && x > 0)))
    : [];
  const safeStage = Math.max(1, Math.floor(Number(raw.stage) || 1));
  const safeMaxStage = Math.max(safeStage, Math.floor(Number(raw.maxStage) || safeStage));

  return {
    ...base,
    ...raw,
    saveVersion: 11,
    idleChestLastClaimAt,
    stage: safeStage,
    maxStage: safeMaxStage,
    heroes,
    formation,
    team,
    wishlist,
    boxes: { ...base.boxes, ...(raw.boxes || {}) },
    boxMilestonePts: raw.boxMilestonePts ?? raw.boxPoints ?? 0,
    boxMilestoneClaimed: Array.isArray(raw.boxMilestoneClaimed) ? raw.boxMilestoneClaimed : [],
    claimedStageMilestones,
    towerFloor: raw.towerFloor ?? 1,
    autoTower: Boolean(raw.autoTower),
    dailyBoss,
    quickIdle,
    soundEnabled,
    bgmEnabled,
    hapticsEnabled,
    uiScale: UI_SCALE_IDS.includes(raw.uiScale) ? raw.uiScale : base.uiScale,
    uiTheme: UI_THEME_IDS.includes(raw.uiTheme) ? raw.uiTheme : base.uiTheme,
    battleSpeed: Number(raw.battleSpeed) === 2 ? 2 : 1,
  };
};

export const parseRawSave = (rawStr, now = Date.now()) => {
  const parsed = JSON.parse(rawStr);
  const migrated = migrateSave(parsed);
  const diffSec = Math.max(0, Math.floor((now - (migrated.lastActiveAt || now)) / 1000));
  migrated.lastActiveAt = now;
  return { data: migrated, offlineSeconds: diffSec, fromStorage: true };
};

export const loadSave = () => {
  try {
    const rawStr = getStorageItem(SAVE_KEY);
    if (!rawStr) return { data: createInitialSave(), offlineSeconds: 0, fromStorage: false };
    return parseRawSave(rawStr);
  } catch (e) {
    return { data: createInitialSave(), offlineSeconds: 0, fromStorage: false };
  }
};

export const loadNativeBackupSave = async () => {
  try {
    const rawStr = await getNativeBackupItem(SAVE_KEY);
    if (!rawStr) return null;
    return parseRawSave(rawStr);
  } catch (e) {
    return null;
  }
};

export const saveToStorage = (saveData, customLastActiveAt = null) => {
  try {
    const payload = { ...saveData, lastActiveAt: customLastActiveAt ?? Date.now() };
    return setStorageItem(SAVE_KEY, JSON.stringify(payload));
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
