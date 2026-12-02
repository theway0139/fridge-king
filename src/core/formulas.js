import { HEROES, RARITY_STYLES } from '../data/heroes.js';
import { ZONES } from '../data/stages.js';
import { getMainMonsterForStage, getTowerMonsterForFloor } from '../data/monsters.js';
import { getMainStageFormation, getTowerFloorFormation } from '../data/formations.js';

// ============================================================================
// 通用格式化与日期工具
// ============================================================================
export const formatNum = (num) => {
  if (num === undefined || num === null || isNaN(num)) return '0';
  if (Math.abs(num) < 1000) return Math.floor(num).toString();
  const units = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac', 'ad', 'ae', 'af', 'ag', 'ah', 'ai', 'aj'];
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

// 分段平滑指数工具函数（避免前 50 关撞墙，也防止千关后浮点溢出）
const piecewisePow = (n, r1, r2, r3, r4, b1 = 50, b2 = 200, b3 = 500) => {
  const s = Math.max(0, n - 1);
  const p1 = Math.min(s, b1 - 1);
  const p2 = Math.min(Math.max(s - (b1 - 1), 0), b2 - b1);
  const p3 = Math.min(Math.max(s - (b2 - 1), 0), b3 - b2);
  const p4 = Math.max(s - (b3 - 1), 0);
  return Math.pow(r1, p1) * Math.pow(r2, p2) * Math.pow(r3, p3) * Math.pow(r4, p4);
};

// ============================================================================
// 数值公式模块 (FORMULAS — 咸鱼之王千关平滑模型 + 多怪预算拆分)
// ============================================================================
export const FORMULAS = {
  getStageInfo(stage) {
    const zoneIdx = Math.floor((stage - 1) / 10) % ZONES.length;
    const subStage = ((stage - 1) % 10) + 1;
    const isBoss = subStage === 10;
    const isMiniBoss = subStage === 5;
    const zone = ZONES[zoneIdx];
    const monster = getMainMonsterForStage(stage);
    const formation = getMainStageFormation(stage);
    const name = monster.displayName;
    return {
      zone,
      zoneIdx,
      subStage,
      isBoss,
      isMiniBoss,
      name,
      monster,
      formationName: formation.formationName,
      enemyCount: formation.units.length,
    };
  },
  getTowerInfo(floor) {
    const monster = getTowerMonsterForFloor(floor);
    const formation = getTowerFloorFormation(floor);
    return {
      floor,
      isBoss: monster.isBoss,
      name: monster.displayName,
      monster,
      formationName: formation.formationName,
      enemyCount: formation.units.length,
    };
  },

  // 按本关总血量池 & 总攻击预算拆分生成多怪实例列表（绝不按人数倍增）
  buildEnemySquad(mode, stageOrFloor, fallbackStage = 1) {
    if (mode === 'dailyBoss') {
      const def = Math.floor(this.getEnemyDef(fallbackStage) * 0.8);
      const atk = this.getEnemyAtk(fallbackStage);
      return {
        formationName: '深夜饿死鬼单挑',
        enemies: [
          {
            uid: 'daily_boss_0',
            slot: 0,
            centered: true,
            monster: {
              id: 'daily_hungry_ghost',
              name: '深夜饿死鬼',
              displayName: '深夜饿死鬼',
              shape: 'dailyBoss',
              trait: null,
            },
            hp: 999999999999,
            maxHp: 999999999999,
            def,
            atk,
            atb: 20,
            alive: true,
            isBoss: true,
            isMiniBoss: false,
            debuffs: { burn: 0, poison: 0, defDown: 0, stun: 0, vuln: 0, freeze: 0, silence: 0, antiHeal: 0, atkDown: 0 },
            burnDmg: 0,
            poisonCap: 0,
            defDownRatio: 0.4,
            vulnBonus: 0.25,
            antiHealRatio: 0.6,
            atkDownRatio: 0.15,
            traitTimer: 0,
          },
        ],
      };
    }

    const isTower = mode === 'tower';
    const formation = isTower
      ? getTowerFloorFormation(stageOrFloor)
      : getMainStageFormation(stageOrFloor);
    const totalHp = isTower ? this.getTowerEnemyHp(stageOrFloor) : this.getEnemyHp(stageOrFloor);
    const totalAtk = isTower ? this.getTowerEnemyAtk(stageOrFloor) : this.getEnemyAtk(stageOrFloor);
    const baseDef = isTower ? this.getTowerEnemyDef(stageOrFloor) : this.getEnemyDef(stageOrFloor);

    const enemies = formation.units.map((u, idx) => {
      const maxHp = Math.max(1, Math.floor(totalHp * u.hpRatio));
      const atk = Math.max(1, Math.floor(totalAtk * u.atkRatio));
      const def = Math.floor(baseDef * (u.monster.trait?.id === 'armor' ? 1.6 : 1.0));
      return {
        uid: `e_${stageOrFloor}_${u.slot}_${idx}`,
        slot: u.slot,
        centered: false,
        monster: u.monster,
        hp: maxHp,
        maxHp,
        def,
        atk,
        // 初始错开 ATB，避免多怪同帧齐射卡顿
        atb: Math.floor((idx * 23 + Math.random() * 18) % 55),
        alive: true,
        isBoss: Boolean(u.isBoss),
        isMiniBoss: Boolean(u.isMiniBoss),
        debuffs: { burn: 0, poison: 0, defDown: 0, stun: 0, vuln: 0, freeze: 0, silence: 0, antiHeal: 0, atkDown: 0 },
        burnDmg: 0,
        poisonCap: 0,
        defDownRatio: 0.4,
        vulnBonus: 0.25,
        antiHealRatio: 0.6,
        atkDownRatio: 0.15,
        traitTimer: 0,
      };
    });

    return {
      formationName: formation.formationName,
      enemies,
    };
  },

  // 分段平滑怪物血量：1-50(1.075) / 51-200(1.085) / 201-500(1.065) / 501+(1.045)
  // 每 5 关小 Boss ×1.45，每 10 关大 Boss ×2.3
  getEnemyHp(stage) {
    const bossMult = stage % 10 === 0 ? 2.3 : stage % 5 === 0 ? 1.45 : 1;
    // 前 10 关平滑过渡，确保 1 级干瘪小葱轻松过 1-1，同时后续衔接饱满血池
    const earlyBridge = stage <= 10 ? (160 + (stage - 1) * 75) / 160 : 5.2;
    return Math.floor(160 * earlyBridge * piecewisePow(stage, 1.075, 1.085, 1.065, 1.045) * bossMult);
  },

  // 怪物防御（配合 1000/(1000+DEF) 百分比减伤曲线平滑增长）
  getEnemyDef(stage) {
    return Math.floor(40 + (stage - 1) * 14 + Math.pow(Math.max(0, stage - 1), 1.35) * 0.8);
  },

  // 怪物攻击增长比血量低 0.015（1.060 / 1.070 / 1.050 / 1.030），每5关×1.15、每10关×1.25
  getEnemyAtk(stage) {
    const bossMult = stage % 10 === 0 ? 1.25 : stage % 5 === 0 ? 1.15 : 1;
    return Math.floor(18 * piecewisePow(stage, 1.060, 1.070, 1.050, 1.030) * bossMult);
  },

  // 食盐产出紧贴分段曲线，确保挂机 5-15 分钟即可迎来一波可破关的升级跃迁
  getEnemyRewardSalt(stage) {
    const bossMult = stage % 10 === 0 ? 4 : stage % 5 === 0 ? 2 : 1;
    return Math.floor(24 * piecewisePow(stage, 1.075, 1.085, 1.065, 1.045) * bossMult);
  },

  // 爬塔公式（同样采用分段平滑曲线，每 10 层大关 ×2.4）
  getTowerEnemyHp(floor) {
    const bossMult = floor % 10 === 0 ? 2.4 : floor % 5 === 0 ? 1.5 : 1;
    return Math.floor(420 * piecewisePow(floor, 1.09, 1.095, 1.075, 1.055) * bossMult);
  },
  getTowerEnemyDef(floor) {
    return Math.floor(60 + (floor - 1) * 20 + Math.pow(Math.max(0, floor - 1), 1.35));
  },
  getTowerEnemyAtk(floor) {
    const bossMult = floor % 10 === 0 ? 1.25 : 1;
    return Math.floor(24 * piecewisePow(floor, 1.072, 1.078, 1.058, 1.038) * bossMult);
  },
  getTowerReward(floor) {
    return {
      salt: Math.floor(85 * piecewisePow(floor, 1.085, 1.09, 1.07, 1.05)),
      wraps: 4 + Math.floor(floor / 2),
      vacuum: floor % 10 === 0 ? 1 : 0,
    };
  },

  // 装备强化费用（紧贴主 C 升级曲线）
  getEquipCost(level) {
    return Math.floor(18 * piecewisePow(level + 1, 1.050, 1.038, 1.032, 1.028, 90, 420, 1000));
  },

  // 装备增益：基础固定数值 + 按角色等级缩放的百分比加成
  getEquipBonus(equip = { knife: 0, wrap: 0, foil: 0, icepack: 0 }, heroLevel = 1) {
    const knifeLv = equip?.knife || 0;
    const wrapLv = equip?.wrap || 0;
    const foilLv = equip?.foil || 0;
    const iceLv = equip?.icepack || 0;
    const lvPctScale = 1 + Math.min(1.2, (Math.max(1, heroLevel) - 1) * 0.0025);

    return {
      atkFlat: Math.floor(knifeLv * 12),
      atkPct: knifeLv * 0.015 * lvPctScale + iceLv * 0.006,
      hpFlat: Math.floor(wrapLv * 90),
      hpPct: wrapLv * 0.018 * lvPctScale,
      defFlat: Math.floor(foilLv * 8),
      defPct: foilLv * 0.016 * lvPctScale,
      crit: Math.min(0.45, iceLv * 0.008),
      spd: Math.min(0.8, iceLv * 0.012),
    };
  },

  // 百分比减伤公式：最终伤害 = 攻击力 * (1000 / (1000 + 防御力)) * 暴击/增伤/阵营乘区，保底 ≥ 10% 攻击力
  calcDamage(atk, def, critRate, critMult = 1.65, dmgMult = 1.0) {
    const effectiveDef = Math.max(0, def);
    const reduction = 1000 / (1000 + effectiveDef);
    const isCrit = Math.random() < Math.min(1, critRate);
    const variance = 0.94 + Math.random() * 0.12;
    const critFactor = isCrit ? critMult : 1;
    const raw = atk * reduction * dmgMult * critFactor * variance;
    const minFloor = atk * 0.1 * critFactor;
    return { dmg: Math.max(1, Math.floor(Math.max(raw, minFloor))), isCrit };
  },

  // 角色升级食盐消耗（与关卡产出锚定，支持千关平滑）
  getUpgradeCost(level) {
    return Math.floor(15 * piecewisePow(level, 1.052, 1.038, 1.032, 1.030, 90, 420, 1000));
  },

  getBreakthroughCost(level) {
    const tier = Math.floor(level / 100);
    return Math.max(5, tier * 10);
  },

  needsBreakthrough(level, breakthroughTier) {
    return level > 0 && level % 100 === 0 && breakthroughTier < level / 100;
  },

  getNextBreakthroughLevel(level) {
    return Math.floor(level / 100) * 100 + 100;
  },

  // 实时反算角色从 1 级升至当前等级及历次突破消耗的全部资源（100% 无损重生，兼容所有老存档）
  calcHeroRebirthRefund(heroSave) {
    if (!heroSave || !heroSave.unlocked) return { salt: 0, wraps: 0 };
    let salt = 0;
    let wraps = 0;
    const lv = Math.max(1, heroSave.level || 1);
    const bt = Math.max(0, heroSave.breakthrough || 0);
    for (let l = 1; l < lv; l++) {
      salt += this.getUpgradeCost(l);
    }
    for (let tier = 1; tier <= bt; tier++) {
      wraps += this.getBreakthroughCost(tier * 100);
    }
    return { salt, wraps };
  },

  // 实时反算装备四件套从 0 级强化至当前等级消耗的全部食盐
  calcEquipRebirthRefund(equip) {
    if (!equip) return 0;
    let salt = 0;
    ['knife', 'wrap', 'foil', 'icepack'].forEach((slot) => {
      const lv = Math.max(0, equip[slot] || 0);
      for (let i = 0; i < lv; i++) {
        salt += this.getEquipCost(i);
      }
    });
    return salt;
  },

  // 主角鸡蛋基础点击伤害（温和复利 + 突破大乘区）
  getEggAtk(level, breakthroughTier) {
    const lv = Math.max(1, level || 1);
    const bt = Math.max(0, breakthroughTier || 0);
    return Math.floor(20 * Math.pow(1.028, lv - 1) * Math.pow(1.65, bt));
  },

  // 冰箱图鉴收集全局加成：每解锁 1 名 +3% 全队攻血，每额外升 1 星 +1% 全队攻血
  getCollectionBonus(heroesSave = {}) {
    let unlockedCount = 0;
    let totalStars = 0;
    let extraStars = 0;
    HEROES.forEach((cfg) => {
      const h = heroesSave?.[cfg.id];
      if (h && h.unlocked) {
        unlockedCount += 1;
        const s = Math.max(1, h.stars || 1);
        totalStars += s;
        extraStars += Math.max(0, s - 1);
      }
    });
    const bonus = unlockedCount * 0.03 + extraStars * 0.01;
    return {
      unlockedCount,
      totalCount: HEROES.length,
      totalStars,
      bonus,
    };
  },

  // 主角实际砸蛋伤害：主角基础伤害 + 全队最高攻击力角色的 12%
  getEggTapDamage(save) {
    const base = this.getEggAtk(save.eggLevel, save.eggBreakthrough);
    const colBonus = this.getCollectionBonus(save.heroes).bonus;
    let maxHeroAtk = 0;
    (save.team || []).forEach((id) => {
      const h = save.heroes?.[id];
      if (h && h.unlocked) {
        const st = this.getHeroStats(id, h, colBonus);
        if (st.atk > maxHeroAtk) maxHeroAtk = st.atk;
      }
    });
    const inherited = Math.floor(maxHeroAtk * 0.12);
    return { total: base + inherited, base, inherited };
  },

  // 角色核心属性：等级复利(1.028) × 突破大乘区(1.65^bt) × 升星大乘区(1.32^(stars-1)) × 图鉴全局收集加成 × 装备加成
  getHeroStats(heroId, heroSave, collectionBonus = 0) {
    const cfg = HEROES.find((h) => h.id === heroId);
    if (!cfg || !heroSave) return { atk: 0, hp: 100, def: 0, crit: 0.1, spd: 1.0 };

    const lv = Math.max(1, heroSave.level || 1);
    const stars = Math.max(1, heroSave.stars || 1);
    const bt = Math.max(0, heroSave.breakthrough || 0);

    const rMult = RARITY_STYLES[cfg.rarity].mult;
    const lvMult = Math.pow(1.028, lv - 1);
    const starMult = Math.pow(1.32, stars - 1);
    const btMult = Math.pow(1.65, bt);

    // 300/500 级被动属性阶跃（含全部 16 名食材）
    const p300Atk = (lv >= 300 && (heroId === 'zombie_meat' || heroId === 'sprouted_potato' || heroId === 'wasabi_tube')) ? 1.18 : 1.0;
    const p300Hp = (lv >= 300 && heroId === 'braised_trotter') ? 1.18 : (lv >= 300 && heroId === 'aged_garlic') ? 1.15 : 1.0;
    const p500All = lv >= 500 ? 1.2 : 1.0;
    const p500Atk = (lv >= 500 && (heroId === 'aged_douban' || heroId === 'iced_watermelon')) ? 1.15 : 1.0;
    const p500Spd = (lv >= 500 && (heroId === 'shaken_cola' || heroId === 'canned_spam'))
      ? 1.12
      : (lv >= 500 && heroId === 'expired_yogurt')
      ? 1.10
      : 1.0;
    const colMult = 1 + Math.max(0, collectionBonus || 0);

    const rawAtk = cfg.baseAtk * rMult * lvMult * starMult * btMult * p300Atk * p500All * p500Atk * colMult;
    const rawHp = cfg.baseHp * rMult * lvMult * starMult * btMult * p300Hp * p500All * colMult;
    const rawDef = cfg.baseDef * rMult * Math.pow(1.022, lv - 1) * starMult * Math.pow(1.35, bt) * p500All;

    const eq = this.getEquipBonus(heroSave.equip, lv);
    const atk = Math.floor(rawAtk * (1 + eq.atkPct) + eq.atkFlat);
    const hp = Math.floor(rawHp * (1 + eq.hpPct) + eq.hpFlat);
    const def = Math.floor(rawDef * (1 + eq.defPct) + eq.defFlat);

    return {
      atk,
      hp,
      def,
      crit: 0.12 + eq.crit,
      spd: cfg.speed * (1 + eq.spd) * p500Spd,
    };
  },

  getStarUpShards(stars) {
    return stars * 10;
  },

  getPlatterBonus(teamIds) {
    const counts = {};
    (teamIds || []).forEach((id) => {
      const h = HEROES.find((x) => x.id === id);
      if (h) counts[h.faction] = (counts[h.faction] || 0) + 1;
    });
    let bestFaction = null;
    let maxCount = 0;
    let pairCount = 0;
    const distinctFactions = Object.keys(counts).length;
    Object.entries(counts).forEach(([f, c]) => {
      if (c > maxCount) { maxCount = c; bestFaction = f; }
      if (c >= 2) pairCount += 1;
    });
    if (maxCount >= 5) return { active: true, count: 5, faction: bestFaction, bonus: 0.5, label: '5同阵营 满汉全席 (+50%攻血)' };
    if (maxCount === 4) return { active: true, count: 4, faction: bestFaction, bonus: 0.3, label: '4同阵营 豪华拼盘 (+30%攻血)' };
    if (maxCount === 3) return { active: true, count: 3, faction: bestFaction, bonus: 0.15, label: '3同阵营 精致拼盘 (+15%攻血)' };
    if (distinctFactions >= 4) return { active: true, count: 4, faction: null, bonus: 0.12, label: '4阵营 冰箱大杂烩 (+12%攻血)' };
    if (pairCount >= 2) return { active: true, count: 4, faction: null, bonus: 0.1, label: '2+2 双拼套餐 (+10%攻血)' };
    return { active: false, count: maxCount, faction: null, bonus: 0, label: '未激活阵营拼盘光环' };
  },

  getTotalPower(save, platterBonus, collectionBonusObj = null) {
    const bonus = platterBonus ? platterBonus.bonus : this.getPlatterBonus(save.team).bonus;
    const colBonus = collectionBonusObj ? collectionBonusObj.bonus : this.getCollectionBonus(save.heroes).bonus;
    let power = this.getEggTapDamage(save).total * 3;
    (save.team || []).forEach((id) => {
      const h = save.heroes[id];
      if (h && h.unlocked) {
        const st = this.getHeroStats(id, h, colBonus);
        power += st.atk * 5 + st.hp * 0.35 + st.def * 4;
      }
    });
    return Math.floor(power * (1 + bonus));
  },

  calcOfflineRewards(offlineSeconds, stage) {
    if (offlineSeconds < 60) return null;
    const cappedSec = Math.min(offlineSeconds, 8 * 3600);
    const killsPerMin = 4;
    const saltGain = Math.floor((cappedSec / 60) * killsPerMin * this.getEnemyRewardSalt(stage) * 0.72);
    const boxGain = Math.max(1, Math.floor(cappedSec / 600));
    return { seconds: cappedSec, salt: saltGain, boxes: boxGain };
  },
};
