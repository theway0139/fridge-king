import { HEROES, RARITY_STYLES } from '../data/heroes.js';
import { ZONES } from '../data/stages.js';

// ============================================================================
// 通用格式化与日期工具
// ============================================================================
export const formatNum = (num) => {
  if (num === undefined || num === null || isNaN(num)) return '0';
  if (num < 1000) return Math.floor(num).toString();
  const units = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac', 'ad', 'ae'];
  const tier = Math.floor(Math.log10(Math.abs(num)) / 3);
  if (tier < units.length) {
    const scaled = num / Math.pow(10, tier * 3);
    return scaled.toFixed(scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2) + units[tier];
  }
  return num.toExponential(2);
};

export const getTodayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// ============================================================================
// 数值公式模块 (FORMULAS)
// ============================================================================
export const FORMULAS = {
  getStageInfo(stage) {
    const zoneIdx = Math.floor((stage - 1) / 10) % ZONES.length;
    const subStage = ((stage - 1) % 10) + 1;
    const isBoss = subStage === 10;
    const zone = ZONES[zoneIdx];
    const name = isBoss ? zone.boss : zone.mobs[(stage - 1) % zone.mobs.length];
    return { zone, zoneIdx, subStage, isBoss, name };
  },
  getEnemyHp(stage) {
    const B = stage % 10 === 0 ? 4.5 : 1;
    return Math.floor(100 * Math.pow(1.14, stage - 1) * B);
  },
  getEnemyDef(stage) {
    return Math.floor(15 * Math.pow(1.11, stage - 1));
  },
  getEnemyAtk(stage) {
    const B = stage % 10 === 0 ? 1.8 : 1;
    return Math.floor(12 * Math.pow(1.11, stage - 1) * B);
  },
  getEnemyRewardSalt(stage) {
    const B = stage % 10 === 0 ? 5 : 1;
    return Math.floor(18 * Math.pow(1.125, stage - 1) * B);
  },
  // 爬塔公式
  getTowerEnemyHp(floor) {
    const B = floor % 10 === 0 ? 3.5 : 1;
    return Math.floor(260 * Math.pow(1.17, floor - 1) * B);
  },
  getTowerEnemyDef(floor) {
    return Math.floor(22 * Math.pow(1.12, floor - 1));
  },
  getTowerEnemyAtk(floor) {
    return Math.floor(18 * Math.pow(1.13, floor - 1));
  },
  getTowerReward(floor) {
    return {
      salt: Math.floor(60 * Math.pow(1.14, floor - 1)),
      wraps: 3 + Math.floor(floor / 3),
      vacuum: floor % 10 === 0 ? 1 : 0,
    };
  },
  // 装备公式
  getEquipCost(level) {
    return Math.floor(20 * Math.pow(1.13, level));
  },
  getEquipBonus(equip = { knife: 0, wrap: 0, foil: 0, icepack: 0 }) {
    return {
      atk: Math.floor((equip.knife || 0) * 10 * Math.pow(1.03, equip.knife || 0)),
      hp: Math.floor((equip.wrap || 0) * 75 * Math.pow(1.03, equip.wrap || 0)),
      def: Math.floor((equip.foil || 0) * 5 * Math.pow(1.025, equip.foil || 0)),
      crit: Math.min(0.45, (equip.icepack || 0) * 0.008),
      spd: Math.min(0.8, (equip.icepack || 0) * 0.012),
    };
  },
  // 伤害公式
  calcDamage(atk, def, scaleStage, critRate, critMult = 1.65) {
    const K = 100 * Math.pow(1.11, Math.max(0, scaleStage - 1));
    const effectiveDef = Math.max(0, def);
    const isCrit = Math.random() < Math.min(1, critRate);
    const variance = 0.94 + Math.random() * 0.12;
    const raw = atk * (K / (K + effectiveDef)) * (isCrit ? critMult : 1) * variance;
    return { dmg: Math.max(1, Math.floor(raw)), isCrit };
  },
  getUpgradeCost(level) {
    return Math.floor(15 * Math.pow(1.12, level - 1));
  },
  getBreakthroughCost(level) {
    const tier = Math.floor(level / 100);
    return Math.max(5, tier * 10);
  },
  needsBreakthrough(level, breakthroughTier) {
    return level > 0 && level % 100 === 0 && breakthroughTier < level / 100;
  },
  getEggAtk(level, breakthroughTier) {
    return Math.floor((14 + level * 5.2) * Math.pow(1.035, level - 1) * (1 + breakthroughTier * 0.45));
  },
  getHeroStats(heroId, heroSave) {
    const cfg = HEROES.find(h => h.id === heroId);
    if (!cfg || !heroSave) return { atk: 0, hp: 100, def: 0, crit: 0.1, spd: 1.0 };
    const rMult = RARITY_STYLES[cfg.rarity].mult;
    const starMult = 1 + (heroSave.stars - 1) * 0.35;
    const btMult = 1 + (heroSave.breakthrough || 0) * 0.5;
    const lvFactor = (1 + (heroSave.level - 1) * 0.22) * Math.pow(1.03, heroSave.level - 1);
    const eq = this.getEquipBonus(heroSave.equip);

    const atk = Math.floor(cfg.baseAtk * rMult * lvFactor * starMult * btMult) + eq.atk;
    const hp = Math.floor(cfg.baseHp * rMult * lvFactor * starMult * btMult) + eq.hp;
    const def = Math.floor(cfg.baseDef * rMult * (1 + (heroSave.level - 1) * 0.14) * starMult) + eq.def;
    return {
      atk,
      hp,
      def,
      crit: 0.12 + eq.crit,
      spd: cfg.speed * (1 + eq.spd),
    };
  },
  getStarUpShards(stars) {
    return stars * 10;
  },
  getPlatterBonus(teamIds) {
    const counts = {};
    teamIds.forEach(id => {
      const h = HEROES.find(x => x.id === id);
      if (h) counts[h.faction] = (counts[h.faction] || 0) + 1;
    });
    let bestFaction = null;
    let maxCount = 0;
    Object.entries(counts).forEach(([f, c]) => {
      if (c > maxCount) { maxCount = c; bestFaction = f; }
    });
    if (maxCount >= 5) return { active: true, count: 5, faction: bestFaction, bonus: 0.5, label: '5同阵营 满汉全席 (+50%攻血)' };
    if (maxCount === 4) return { active: true, count: 4, faction: bestFaction, bonus: 0.3, label: '4同阵营 豪华拼盘 (+30%攻血)' };
    if (maxCount === 3) return { active: true, count: 3, faction: bestFaction, bonus: 0.15, label: '3同阵营 精致拼盘 (+15%攻血)' };
    return { active: false, count: maxCount, faction: null, bonus: 0, label: '未激活阵营拼盘光环' };
  },
  getTotalPower(save, platterBonus) {
    const bonus = platterBonus ? platterBonus.bonus : this.getPlatterBonus(save.team).bonus;
    let power = this.getEggAtk(save.eggLevel, save.eggBreakthrough) * 3;
    save.team.forEach(id => {
      const h = save.heroes[id];
      if (h && h.unlocked) {
        const st = this.getHeroStats(id, h);
        power += st.atk * 5 + st.hp * 0.35 + st.def * 4;
      }
    });
    return Math.floor(power * (1 + bonus));
  },
  calcOfflineRewards(offlineSeconds, stage) {
    if (offlineSeconds < 60) return null;
    const cappedSec = Math.min(offlineSeconds, 8 * 3600);
    const killsPerMin = 4;
    const saltGain = Math.floor((cappedSec / 60) * killsPerMin * this.getEnemyRewardSalt(stage) * 0.65);
    const boxGain = Math.max(1, Math.floor(cappedSec / 600));
    return { seconds: cappedSec, salt: saltGain, boxes: boxGain };
  },
};
