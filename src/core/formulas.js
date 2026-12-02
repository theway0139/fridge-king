import { HEROES, RARITY_STYLES } from '../data/heroes.js';
import {
  STAR_TIERS,
  EQUIP_ASCEND_GATES,
  EQUIP_TIERS,
  EQUIP_RESONANCE_TIERS,
  EQUIP_REFINE_UNLOCKS,
  REFINE_BASE_WRAP_COST,
  REFINE_LOCK_EXTRA_COST,
  AFFIX_POOL,
} from '../data/equipment.js';
import { HERO_TALENT_TIERS } from '../data/talents.js';
import { BOND_STAR_LEVELS, HERO_BONDS } from '../data/bonds.js';
import { ZONES, STAGES_PER_ZONE, STAGES_PER_LOOP, getWaveConfigForStage } from '../data/stages.js';
import { getMainMonsterForStage, getTowerMonsterForFloor } from '../data/monsters.js';
import { getMainStageFormation, getTowerFloorFormation } from '../data/formations.js';

// ============================================================================
// 通用格式化与日期工具（扩充大数单位，支撑 5000+ 无尽关数值清晰展示）
// ============================================================================
const BIG_UNITS = [
  '', 'K', 'M', 'B', 'T',
  'aa', 'ab', 'ac', 'ad', 'ae', 'af', 'ag', 'ah', 'ai', 'aj', 'ak', 'al', 'am',
  'an', 'ao', 'ap', 'aq', 'ar', 'as', 'at', 'au', 'av', 'aw', 'ax', 'ay', 'az',
  'ba', 'bb', 'bc', 'bd', 'be', 'bf', 'bg', 'bh', 'bi', 'bj', 'bk', 'bl', 'bm',
];

export const formatNum = (num) => {
  if (num === undefined || num === null || isNaN(num)) return '0';
  if (!Number.isFinite(num)) return 'MAX';
  if (Math.abs(num) < 1000) return Math.floor(num).toString();
  const tier = Math.floor(Math.log10(Math.abs(num)) / 3);
  if (tier < BIG_UNITS.length) {
    const scaled = num / Math.pow(10, tier * 3);
    return scaled.toFixed(scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2) + BIG_UNITS[tier];
  }
  return num.toExponential(2);
};

export const getTodayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// 4 段平滑指数工具函数（用于角色/装备/爬塔）
const piecewisePow = (n, r1, r2, r3, r4, b1 = 50, b2 = 200, b3 = 500) => {
  const s = Math.max(0, n - 1);
  const p1 = Math.min(s, b1 - 1);
  const p2 = Math.min(Math.max(s - (b1 - 1), 0), b2 - b1);
  const p3 = Math.min(Math.max(s - (b2 - 1), 0), b3 - b2);
  const p4 = Math.max(s - (b3 - 1), 0);
  return Math.pow(r1, p1) * Math.pow(r2, p2) * Math.pow(r3, p3) * Math.pow(r4, p4);
};

// 5 段防溢出无尽关卡指数曲线（1-50 / 51-200 / 201-1000 / 1001-5000 / 5001+，50,000+ 关绝不溢出）
const infiniteStagePow = (n, r1, r2, r3, r4, r5) => {
  const s = Math.max(0, (Number(n) || 1) - 1);
  const p1 = Math.min(s, 49);
  const p2 = Math.min(Math.max(s - 49, 0), 150);
  const p3 = Math.min(Math.max(s - 199, 0), 800);
  const p4 = Math.min(Math.max(s - 999, 0), 4000);
  const p5 = Math.max(s - 4999, 0);
  const val = Math.pow(r1, p1) * Math.pow(r2, p2) * Math.pow(r3, p3) * Math.pow(r4, p4) * Math.pow(r5, p5);
  return Number.isFinite(val) ? val : 1e280;
};

// ============================================================================
// 数值公式模块 (FORMULAS — 每温区 1000 关 + 无尽周目 + 单关多波次预算拆分)
// ============================================================================
export const FORMULAS = {
  getStageInfo(stage) {
    const safeStage = Math.max(1, Math.floor(Number(stage) || 1));
    const zoneIdx = Math.floor((safeStage - 1) / STAGES_PER_ZONE) % ZONES.length;
    const zoneStage = ((safeStage - 1) % STAGES_PER_ZONE) + 1;
    const loopNum = Math.floor((safeStage - 1) / STAGES_PER_LOOP) + 1;
    const subStage = ((safeStage - 1) % 10) + 1;
    const isBoss = subStage === 10;
    const isMiniBoss = subStage === 5;
    const isHundredBoss = safeStage % 100 === 0;
    const isZoneFinalBoss = safeStage % STAGES_PER_ZONE === 0;
    const waveConfig = getWaveConfigForStage(safeStage);
    const zone = ZONES[zoneIdx];
    const monster = getMainMonsterForStage(safeStage);
    const formation = getMainStageFormation(safeStage, waveConfig.totalWaves - 1, waveConfig.totalWaves);
    const name = monster.displayName;
    return {
      stage: safeStage,
      zone,
      zoneIdx,
      zoneStage,
      stagesPerZone: STAGES_PER_ZONE,
      loopNum,
      subStage,
      isBoss,
      isMiniBoss,
      isHundredBoss,
      isZoneFinalBoss,
      waveConfig,
      totalWaves: waveConfig.totalWaves,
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

  // 按本关总血量池 & 波次权重拆分生成多怪实例列表（绝不按人数/波数倍增）
  buildEnemySquad(mode, stageOrFloor, fallbackStage = 1, waveIndex = 0) {
    if (mode === 'dailyBoss') {
      const def = Math.floor(this.getEnemyDef(fallbackStage) * 0.8);
      const atk = this.getEnemyAtk(fallbackStage);
      return {
        formationName: '深夜饿死鬼单挑',
        waveIndex: 0,
        totalWaves: 1,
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
    const waveCfg = isTower ? { totalWaves: 1, weights: [1] } : getWaveConfigForStage(stageOrFloor);
    const safeWaveIdx = Math.max(0, Math.min(waveCfg.totalWaves - 1, Number(waveIndex) || 0));
    const waveHpWeight = waveCfg.weights[safeWaveIdx] ?? 1;
    const waveAtkMult = isTower ? 1 : (safeWaveIdx === waveCfg.totalWaves - 1 ? 1.0 : 0.85);

    const formation = isTower
      ? getTowerFloorFormation(stageOrFloor)
      : getMainStageFormation(stageOrFloor, safeWaveIdx, waveCfg.totalWaves);
    const stageTotalHp = isTower ? this.getTowerEnemyHp(stageOrFloor) : this.getEnemyHp(stageOrFloor);
    const waveTotalHp = Math.max(1, Math.floor(stageTotalHp * waveHpWeight));
    const totalAtk = Math.max(1, Math.floor((isTower ? this.getTowerEnemyAtk(stageOrFloor) : this.getEnemyAtk(stageOrFloor)) * waveAtkMult));
    const baseDef = isTower ? this.getTowerEnemyDef(stageOrFloor) : this.getEnemyDef(stageOrFloor);

    const enemies = formation.units.map((u, idx) => {
      const maxHp = Math.max(1, Math.floor(waveTotalHp * u.hpRatio));
      const atk = Math.max(1, Math.floor(totalAtk * u.atkRatio));
      const def = Math.floor(baseDef * (u.monster.trait?.id === 'armor' ? 1.6 : 1.0));
      return {
        uid: `e_${stageOrFloor}_w${safeWaveIdx}_${u.slot}_${idx}`,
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
      waveIndex: safeWaveIdx,
      totalWaves: waveCfg.totalWaves,
      enemies,
    };
  },

  // 5 段防溢出怪物总血池：1-50(1.065) / 51-200(1.045) / 201-1000(1.022) / 1001-5000(1.010) / 5001+(1.005)
  // 四级 Boss 倍率：千关霸主×3.2 / 百关领主×2.6 / 十关Boss×2.1 / 五关精英×1.4
  getEnemyHp(stage) {
    const s = Math.max(1, Number(stage) || 1);
    const bossMult = s % 1000 === 0 ? 3.2 : s % 100 === 0 ? 2.6 : s % 10 === 0 ? 2.1 : s % 5 === 0 ? 1.4 : 1;
    const earlyBridge = s <= 10 ? (160 + (s - 1) * 75) / 160 : 5.2;
    return Math.floor(160 * earlyBridge * infiniteStagePow(s, 1.065, 1.045, 1.022, 1.010, 1.005) * bossMult);
  },

  // 怪物防御（配合 1000/(1000+DEF) 百分比减伤曲线平滑增长，无上限安全）
  getEnemyDef(stage) {
    const s = Math.max(1, Number(stage) || 1);
    return Math.floor(40 + (s - 1) * 14 + Math.pow(Math.max(0, s - 1), 1.35) * 0.8);
  },

  // 怪物攻击增长温和低于血量，保证长线千关可玩不秒杀
  getEnemyAtk(stage) {
    const s = Math.max(1, Number(stage) || 1);
    const bossMult = s % 1000 === 0 ? 1.4 : s % 100 === 0 ? 1.3 : s % 10 === 0 ? 1.2 : s % 5 === 0 ? 1.12 : 1;
    return Math.floor(18 * infiniteStagePow(s, 1.052, 1.036, 1.018, 1.008, 1.004) * bossMult);
  },

  // 食盐产出紧贴 5 段曲线（含多波次通关总奖励），百关/千关额外丰厚
  getEnemyRewardSalt(stage) {
    const s = Math.max(1, Number(stage) || 1);
    const bossMult = s % 1000 === 0 ? 12 : s % 100 === 0 ? 6 : s % 10 === 0 ? 4 : s % 5 === 0 ? 2 : 1.15;
    return Math.floor(26 * infiniteStagePow(s, 1.065, 1.045, 1.022, 1.010, 1.005) * bossMult);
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

  // 彩色星阶解析（1~5黄 / 6~10紫 / 11~15橙 / 16~20红 / 21+皇冠）
  getStarTierInfo(stars = 1) {
    const s = Math.max(1, Number(stars) || 1);
    const tier = STAR_TIERS.find((t) => s >= t.minStars && s <= t.maxStars) || STAR_TIERS[0];
    const subStars = tier.id === 'crown' ? (s - 20) : ((s - 1) % 5) + 1;
    const nextTier = STAR_TIERS.find((t) => t.minStars > s) || null;
    return {
      ...tier,
      stars: s,
      subStars,
      shortBadge: tier.id === 'crown' ? `👑${subStars}` : `${tier.name[0]}${subStars}${tier.icon}`,
      nextTier,
    };
  },

  // 检查某件装备是否卡在 100/200/400 品阶大进阶门限
  getEquipAscendGate(lv = 0, tierVal = 0) {
    const safeLv = Math.max(0, lv || 0);
    const safeTier = Math.max(0, tierVal || 0);
    for (let i = 0; i < EQUIP_ASCEND_GATES.length; i++) {
      const gate = EQUIP_ASCEND_GATES[i];
      if (safeLv >= gate.level && safeTier < gate.requiredTier) {
        return gate;
      }
    }
    return null;
  },

  // 装备当前品阶信息（名称、配色、倍率、待进阶门限）
  getEquipTierInfo(slotId, lv = 0, tierVal = 0) {
    const safeLv = Math.max(0, lv || 0);
    const safeTier = Math.max(0, tierVal || 0);
    let active = EQUIP_TIERS[0];
    for (let i = 0; i < EQUIP_TIERS.length; i++) {
      const t = EQUIP_TIERS[i];
      const gateOk = !t.ascendGateTier || safeTier >= t.ascendGateTier;
      if (safeLv >= t.minLv && gateOk) {
        active = t;
      }
    }
    const pendingGate = this.getEquipAscendGate(safeLv, safeTier);
    const nextTier = EQUIP_TIERS.find((t) => t.tierIdx === active.tierIdx + 1) || null;
    return {
      ...active,
      displayName: active.names?.[slotId] || active.label,
      pendingGate,
      nextTier,
    };
  },

  // 四件套「厨具共鸣」解析（四件装备全部达到阈值自动激活）
  getEquipResonance(equip = { knife: 0, wrap: 0, foil: 0, icepack: 0 }) {
    const minLv = Math.min(
      equip?.knife || 0,
      equip?.wrap || 0,
      equip?.foil || 0,
      equip?.icepack || 0
    );
    let active = null;
    for (let i = 0; i < EQUIP_RESONANCE_TIERS.length; i++) {
      if (minLv >= EQUIP_RESONANCE_TIERS[i].minLv) {
        active = EQUIP_RESONANCE_TIERS[i];
      }
    }
    const next = EQUIP_RESONANCE_TIERS.find((t) => t.minLv > minLv) || null;
    return {
      minLv,
      active,
      next,
      atkHpPct: active?.atkHpPct || 0,
      critDmg: active?.critDmg || 0,
      startEnergy: active?.startEnergy || 0,
    };
  },

  // 装备强化费用（紧贴主 C 升级曲线）
  getEquipCost(level) {
    return Math.floor(18 * piecewisePow(level + 1, 1.050, 1.038, 1.032, 1.028, 90, 420, 1000));
  },

  // 装备批量强化精准预演（遇 100/200/400 门限自动停住并提示保鲜膜进阶）
  previewEquipUpgrade(lv = 0, tierVal = 0, salt = 0, wraps = 0, mode = 1) {
    const pendingGate = this.getEquipAscendGate(lv, tierVal);
    if (pendingGate) {
      return {
        needAscend: true,
        gate: pendingGate,
        steps: 0,
        totalSalt: 0,
        totalWraps: pendingGate.wrapCost,
        affordable: wraps >= pendingGate.wrapCost,
        nextLv: lv,
      };
    }
    const maxSteps = mode === 'max' ? 300 : Math.max(1, Number(mode) || 1);
    let curLv = Math.max(0, lv || 0);
    let remSalt = Math.max(0, salt || 0);
    let totalSalt = 0;
    let steps = 0;
    let plannedSalt = 0;

    for (let i = 0; i < maxSteps; i++) {
      if (this.getEquipAscendGate(curLv, tierVal)) break;
      const c = this.getEquipCost(curLv);
      if (i < (mode === 'max' ? 1 : maxSteps)) plannedSalt += c;
      if (remSalt >= c) {
        remSalt -= c;
        totalSalt += c;
        curLv += 1;
        steps += 1;
      } else {
        break;
      }
    }
    const singleCost = this.getEquipCost(Math.max(0, lv || 0));
    return {
      needAscend: false,
      gate: null,
      steps,
      totalSalt: steps > 0 ? totalSalt : (mode === 'max' ? singleCost : plannedSalt || singleCost),
      totalWraps: 0,
      affordable: steps > 0,
      nextLv: curLv,
    };
  },

  // 查询单件厨具当前已解锁的精炼词条槽位数（0 / 1 / 2 / 3）
  getEquipRefineSlotCount(lv = 0, tierVal = 0) {
    const safeLv = Math.max(0, lv || 0);
    const safeTier = Math.max(0, tierVal || 0);
    let count = 0;
    EQUIP_REFINE_UNLOCKS.forEach((u) => {
      if (safeLv >= u.minLv && safeTier >= u.minTier) count += 1;
    });
    return count;
  },

  // 计算单件厨具洗炼所需保鲜膜（基础 2 膜，每锁定 1 条额外 +2 膜）
  getEquipRefineCost(affixList = [], unlockedSlots = 0) {
    const safeSlots = Math.max(0, Math.min(3, unlockedSlots || 0));
    let lockedCount = 0;
    for (let i = 0; i < safeSlots; i++) {
      if (affixList?.[i]?.locked) lockedCount += 1;
    }
    const cost = REFINE_BASE_WRAP_COST + lockedCount * REFINE_LOCK_EXTRA_COST;
    const canRoll = safeSlots > 0 && lockedCount < safeSlots;
    return { cost, lockedCount, unlockedSlots: safeSlots, canRoll };
  },

  // 格式化单条精炼词条文本
  formatAffixText(affix) {
    if (!affix) return '未洗炼';
    const def = AFFIX_POOL.find((a) => a.key === affix.key);
    if (!def) return '未知词条';
    if (def.isPct) {
      return `${def.label}+${Math.round(affix.val * 100)}%`;
    }
    return `${def.label}+${Math.round(affix.val)}`;
  },

  // 汇总四件厨具已解锁槽位的精炼词条属性总和
  getEquipAffixBonuses(equip = {}, equipTier = null, equipAffixes = null) {
    const sum = { atkPct: 0, hpPct: 0, defPct: 0, crit: 0, critDmg: 0, spd: 0, dmgReduce: 0, startEnergy: 0 };
    if (!equipAffixes) return sum;
    ['knife', 'wrap', 'foil', 'icepack'].forEach((slot) => {
      const unlocked = this.getEquipRefineSlotCount(equip?.[slot] || 0, equipTier?.[slot] || 0);
      const list = equipAffixes?.[slot];
      if (!Array.isArray(list) || unlocked <= 0) return;
      for (let i = 0; i < unlocked; i++) {
        const af = list[i];
        if (af && af.key in sum && Number.isFinite(af.val)) {
          sum[af.key] += af.val;
        }
      }
    });
    return sum;
  },

  // 装备增益：固定数值 + 按角色等级缩放百分比 × 单件厨具品阶倍率 + 四件套共鸣 + 精炼词条
  getEquipBonus(equip = { knife: 0, wrap: 0, foil: 0, icepack: 0 }, heroLevel = 1, equipTier = null, equipAffixes = null) {
    const knifeLv = equip?.knife || 0;
    const wrapLv = equip?.wrap || 0;
    const foilLv = equip?.foil || 0;
    const iceLv = equip?.icepack || 0;
    const lvPctScale = 1 + Math.min(1.2, (Math.max(1, heroLevel) - 1) * 0.0025);

    const kMult = this.getEquipTierInfo('knife', knifeLv, equipTier?.knife || 0).mult;
    const wMult = this.getEquipTierInfo('wrap', wrapLv, equipTier?.wrap || 0).mult;
    const fMult = this.getEquipTierInfo('foil', foilLv, equipTier?.foil || 0).mult;
    const iMult = this.getEquipTierInfo('icepack', iceLv, equipTier?.icepack || 0).mult;
    const resonance = this.getEquipResonance(equip);
    const af = this.getEquipAffixBonuses(equip, equipTier, equipAffixes);

    return {
      atkFlat: Math.floor(knifeLv * 12 * kMult),
      atkPct: knifeLv * 0.015 * lvPctScale * kMult + iceLv * 0.006 * iMult + resonance.atkHpPct + af.atkPct,
      hpFlat: Math.floor(wrapLv * 90 * wMult),
      hpPct: wrapLv * 0.018 * lvPctScale * wMult + resonance.atkHpPct + af.hpPct,
      defFlat: Math.floor(foilLv * 8 * fMult),
      defPct: foilLv * 0.016 * lvPctScale * fMult + af.defPct,
      crit: Math.min(0.45, iceLv * 0.008 * Math.min(1.5, iMult)) + af.crit,
      spd: Math.min(0.8, iceLv * 0.012 * Math.min(1.35, iMult)) + af.spd,
      critDmg: resonance.critDmg + af.critDmg,
      startEnergy: resonance.startEnergy + af.startEnergy,
      dmgReduce: af.dmgReduce,
      resonance,
      affixes: af,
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

  // 角色/主角批量升级精准预演（动态显示实际可升几级与精准总食盐耗费）
  previewHeroUpgrade(level = 1, breakthrough = 0, salt = 0, wraps = 0, mode = 1) {
    const curLv = Math.max(1, level || 1);
    const curBt = Math.max(0, breakthrough || 0);
    if (this.needsBreakthrough(curLv, curBt)) {
      const wrapCost = this.getBreakthroughCost(curLv);
      return {
        needBt: true,
        steps: 0,
        totalSalt: 0,
        totalWraps: wrapCost,
        affordable: wraps >= wrapCost,
        nextLv: curLv,
      };
    }
    const maxSteps = mode === 'breakthrough'
      ? Math.max(1, this.getNextBreakthroughLevel(curLv) - curLv)
      : Math.max(1, Number(mode) || 1);
    let lv = curLv;
    let remSalt = Math.max(0, salt || 0);
    let totalSalt = 0;
    let steps = 0;
    for (let i = 0; i < maxSteps; i++) {
      if (this.needsBreakthrough(lv, curBt)) break;
      const c = this.getUpgradeCost(lv);
      if (remSalt >= c) {
        remSalt -= c;
        totalSalt += c;
        lv += 1;
        steps += 1;
      } else {
        break;
      }
    }
    const nextSingleCost = this.getUpgradeCost(curLv);
    return {
      needBt: false,
      steps,
      totalSalt: steps > 0 ? totalSalt : nextSingleCost,
      totalWraps: 0,
      affordable: steps > 0,
      nextLv: lv,
    };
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

  // 实时反算装备四件套从 0 级强化至当前等级消耗的全部食盐（保持旧函数返回数字向下兼容）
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

  // 实时反算装备四件套消耗的全部食盐 + 品阶突破保鲜膜（100% 无损重生）
  calcEquipRebirthRefundDetail(equip, equipTier = null) {
    const salt = this.calcEquipRebirthRefund(equip);
    let wraps = 0;
    if (equipTier) {
      ['knife', 'wrap', 'foil', 'icepack'].forEach((slot) => {
        const t = Math.max(0, equipTier?.[slot] || 0);
        EQUIP_ASCEND_GATES.forEach((gate) => {
          if (t >= gate.requiredTier) wraps += gate.wrapCost;
        });
      });
    }
    return { salt, wraps };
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

  // 食材觉醒天赋加成（Lv.50 / 150 / 300 已解锁且已选择的 A/B 分支汇总）
  getTalentBonuses(heroLevel = 1, talents = null) {
    const sum = { atkPct: 0, hpPct: 0, defPct: 0, crit: 0, critDmg: 0, spd: 0, dmgReduce: 0, startEnergy: 0, regenPct: 0 };
    if (!talents) return sum;
    const lv = Math.max(1, heroLevel || 1);
    HERO_TALENT_TIERS.forEach((tier) => {
      if (lv < tier.unlockLv) return;
      const choice = talents[tier.key];
      const branch = choice && tier.branches[choice];
      if (!branch?.effects) return;
      Object.entries(branch.effects).forEach(([k, v]) => {
        if (k in sum) sum[k] += v;
      });
    });
    return sum;
  },

  // 冰箱羁绊图鉴全局加成（8 组羁绊，解锁组合即永久生效，随最低星级升级 Lv.1/2/3）
  getBondBonuses(heroesSave = {}) {
    const sum = { atkPct: 0, hpPct: 0, defPct: 0, crit: 0, critDmg: 0, spd: 0, startEnergy: 0 };
    let activeCount = 0;

    const items = HERO_BONDS.map((bond) => {
      let unlockedNum = 0;
      let minStars = Infinity;
      bond.heroes.forEach((hid) => {
        const h = heroesSave?.[hid];
        if (h?.unlocked) {
          unlockedNum += 1;
          minStars = Math.min(minStars, Math.max(1, h.stars || 1));
        }
      });
      const allUnlocked = unlockedNum === bond.heroes.length;
      let level = 0;
      if (allUnlocked) {
        BOND_STAR_LEVELS.forEach((st) => {
          if (minStars >= st.minStars) level = st.level;
        });
      }
      const activeEff = level > 0 ? bond.tiers[level - 1] : null;
      const nextStarLevel = BOND_STAR_LEVELS.find((st) => st.level === level + 1) || null;
      if (activeEff) {
        activeCount += 1;
        Object.entries(activeEff).forEach(([k, v]) => {
          if (k in sum) sum[k] += v;
        });
      }
      return {
        ...bond,
        unlockedNum,
        totalNum: bond.heroes.length,
        minStars: allUnlocked ? minStars : 0,
        level,
        activeEff,
        nextEff: nextStarLevel ? bond.tiers[nextStarLevel.level - 1] : null,
        nextStarLevel,
        desc: bond.formatDesc(activeEff || bond.tiers[0]),
      };
    });

    return {
      ...sum,
      activeCount,
      totalCount: HERO_BONDS.length,
      items,
    };
  },

  // 主角实际砸蛋伤害：主角基础伤害 + 全队最高攻击力角色的 12%
  getEggTapDamage(save, bondBonusObj = null) {
    const base = this.getEggAtk(save.eggLevel, save.eggBreakthrough);
    const colBonus = this.getCollectionBonus(save.heroes).bonus;
    const bondBonus = bondBonusObj || this.getBondBonuses(save.heroes);
    let maxHeroAtk = 0;
    (save.team || []).forEach((id) => {
      const h = save.heroes?.[id];
      if (h && h.unlocked) {
        const st = this.getHeroStats(id, h, colBonus, bondBonus);
        if (st.atk > maxHeroAtk) maxHeroAtk = st.atk;
      }
    });
    const inherited = Math.floor(maxHeroAtk * 0.12);
    return { total: base + inherited, base, inherited };
  },

  // 角色核心属性：等级复利 × 突破 × 升星 × 彩色星阶 × 图鉴&羁绊全局加成 × 厨具品阶/共鸣/精炼 × 觉醒天赋
  getHeroStats(heroId, heroSave, collectionBonus = 0, bondBonus = null) {
    const cfg = HEROES.find((h) => h.id === heroId);
    if (!cfg || !heroSave) {
      return { atk: 0, hp: 100, def: 0, crit: 0.1, spd: 1.0, startEnergy: 25, critDmgBonus: 0, dmgReduce: 0, regenPct: 0 };
    }

    const lv = Math.max(1, heroSave.level || 1);
    const stars = Math.max(1, heroSave.stars || 1);
    const bt = Math.max(0, heroSave.breakthrough || 0);
    const starTier = this.getStarTierInfo(stars);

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

    const b = bondBonus || { atkPct: 0, hpPct: 0, defPct: 0, crit: 0, critDmg: 0, spd: 0, startEnergy: 0 };
    const tl = this.getTalentBonuses(lv, heroSave.talents);

    const rawAtk = cfg.baseAtk * rMult * lvMult * starMult * btMult * p300Atk * p500All * p500Atk * colMult * (1 + starTier.atkBonus + (b.atkPct || 0));
    const rawHp = cfg.baseHp * rMult * lvMult * starMult * btMult * p300Hp * p500All * colMult * (1 + starTier.hpBonus + (b.hpPct || 0));
    const rawDef = cfg.baseDef * rMult * Math.pow(1.022, lv - 1) * starMult * Math.pow(1.35, bt) * p500All * (1 + (b.defPct || 0));

    const eq = this.getEquipBonus(heroSave.equip, lv, heroSave.equipTier, heroSave.equipAffixes);
    const atk = Math.floor(rawAtk * (1 + eq.atkPct + tl.atkPct) + eq.atkFlat);
    const hp = Math.floor(rawHp * (1 + eq.hpPct + tl.hpPct) + eq.hpFlat);
    const def = Math.floor(rawDef * (1 + eq.defPct + tl.defPct) + eq.defFlat);

    return {
      atk,
      hp,
      def,
      crit: 0.12 + eq.crit + starTier.critBonus + tl.crit + (b.crit || 0),
      spd: cfg.speed * (1 + eq.spd + tl.spd + (b.spd || 0)) * p500Spd,
      startEnergy: Math.min(100, 25 + starTier.startEnergy + eq.startEnergy + tl.startEnergy + (b.startEnergy || 0)),
      critDmgBonus: eq.critDmg + tl.critDmg + (b.critDmg || 0),
      dmgReduce: Math.min(0.45, (eq.dmgReduce || 0) + (tl.dmgReduce || 0)),
      regenPct: tl.regenPct || 0,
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

  getTotalPower(save, platterBonus, collectionBonusObj = null, bondBonusObj = null) {
    const bonus = platterBonus ? platterBonus.bonus : this.getPlatterBonus(save.team).bonus;
    const colBonus = collectionBonusObj ? collectionBonusObj.bonus : this.getCollectionBonus(save.heroes).bonus;
    const bondBonus = bondBonusObj || this.getBondBonuses(save.heroes);
    let power = this.getEggTapDamage(save, bondBonus).total * 3;
    (save.team || []).forEach((id) => {
      const h = save.heroes[id];
      if (h && h.unlocked) {
        const st = this.getHeroStats(id, h, colBonus, bondBonus);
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
