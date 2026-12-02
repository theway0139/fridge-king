import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Volume2, VolumeX, Flame, Shield, Swords, Package,
  Settings, Crown, Copy, Upload, Trash2, Star, Clock,
  Award, AlertTriangle, X, Sparkles, ArrowLeft, Layers,
  Ghost, Zap, RefreshCw, CheckCircle2, Lock, Wrench
} from 'lucide-react';

// ============================================================================
// 1. 工具函数 (UTILS)
// ============================================================================
const formatNum = (num) => {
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

const getTodayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// ============================================================================
// 2. WEB AUDIO API 合成音效引擎 (WEB AUDIO SYNTH)
// ============================================================================
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }
  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }
  playTone(freq, endFreq, duration, type = 'sine', vol = 0.12) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, this.ctx.currentTime + duration);
      }
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch (e) {}
  }
  tap() { this.playTone(460, 170, 0.055, 'triangle', 0.1); }
  crit() {
    this.playTone(220, 70, 0.14, 'sawtooth', 0.14);
    this.playTone(760, 320, 0.1, 'square', 0.07);
  }
  ult() {
    this.playTone(260, 880, 0.22, 'sine', 0.13);
    setTimeout(() => this.playTone(540, 1120, 0.22, 'triangle', 0.1), 70);
  }
  microwaveDing() {
    this.playTone(1318.5, 1318.5, 0.55, 'sine', 0.16);
    setTimeout(() => this.playTone(2637, 2637, 0.35, 'sine', 0.08), 20);
  }
  levelUp() {
    this.playTone(523, 659, 0.08, 'sine', 0.1);
    setTimeout(() => this.playTone(659, 784, 0.11, 'sine', 0.1), 60);
  }
  boxOpen() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.playTone(f, f * 1.04, 0.14, 'triangle', 0.1), i * 55);
    });
  }
  bossClear() {
    [440, 554, 659, 880].forEach((f, i) => {
      setTimeout(() => this.playTone(f, f, 0.16, 'square', 0.07), i * 75);
    });
  }
}
const SFX = new SoundEngine();

// ============================================================================
// 3. 游戏配置数据 (DATA CONFIGS)
// ============================================================================
const FACTIONS = {
  overnight: { id: 'overnight', name: '隔夜派', color: 'text-purple-300', bg: 'bg-purple-900/60 border-purple-500/50', desc: '坦度/狂战/毒伤' },
  seasoning: { id: 'seasoning', name: '调料派', color: 'text-red-300', bg: 'bg-red-900/60 border-red-500/50', desc: '辅助/灼烧/控制' },
  fastfood: { id: 'fastfood', name: '速食派', color: 'text-amber-300', bg: 'bg-amber-900/60 border-amber-500/50', desc: '爆发/连击/削弱' },
  fresh: { id: 'fresh', name: '生鲜派', color: 'text-emerald-300', bg: 'bg-emerald-900/60 border-emerald-500/50', desc: '控制/献祭/速攻' },
};

const RARITY_STYLES = {
  red: { label: '红将', border: 'border-red-500', bg: 'from-red-950/90 to-rose-900/50', badge: 'bg-red-600 text-white', text: 'text-red-400', mult: 2.2 },
  orange: { label: '橙将', border: 'border-amber-400', bg: 'from-amber-950/90 to-orange-900/50', badge: 'bg-amber-500 text-slate-950', text: 'text-amber-400', mult: 1.55 },
  purple: { label: '紫将', border: 'border-purple-400', bg: 'from-purple-950/90 to-fuchsia-900/50', badge: 'bg-purple-500 text-white', text: 'text-purple-300', mult: 1.15 },
};

const ZONES = [
  { id: 0, name: '门架调料区', bg: 'from-amber-950/90 via-slate-900 to-slate-950', accent: 'text-amber-300', mobs: ['散装番茄酱包', '干掉的耗油'], boss: '过期豆瓣酱' },
  { id: 1, name: '果蔬保鲜盒', bg: 'from-emerald-950/90 via-slate-900 to-slate-950', accent: 'text-emerald-300', mobs: ['发蔫生菜', '长毛草莓'], boss: '变异西蓝花' },
  { id: 2, name: '冷藏中层·剩菜区', bg: 'from-orange-950/90 via-slate-900 to-slate-950', accent: 'text-orange-300', mobs: ['隔夜米饭', '半碗清汤'], boss: '三天红烧肉' },
  { id: 3, name: '零度微冻层', bg: 'from-cyan-950/90 via-slate-900 to-slate-950', accent: 'text-cyan-300', mobs: ['速冻汤圆', '冻豆腐'], boss: '结霜速冻饺子王' },
  { id: 4, name: '极寒冷冻室', bg: 'from-blue-950/90 via-indigo-950 to-slate-950', accent: 'text-sky-300', mobs: ['冰渣子', '老冰棍'], boss: '三年陈年大冰坨' },
];

const HEROES = [
  {
    id: 'zombie_meat', name: '冻成砖的僵尸肉', rarity: 'red', faction: 'overnight', role: '主C / 狂战',
    baseAtk: 42, baseHp: 560, baseDef: 24, speed: 1.0, ultName: '彻底解冻',
    ultDesc: '血量首次低于30%触发狂暴(+100%攻/50%吸血)；大招造成340%爆发伤害',
    unlockShards: 10
  },
  {
    id: 'laoganma', name: '老干妈女帝', rarity: 'red', faction: 'seasoning', role: '核心辅助',
    baseAtk: 34, baseHp: 460, baseDef: 20, speed: 1.05, ultName: '红油洗地',
    ultDesc: '光环：全队+30%暴击/+25%攻击；大招造成220%伤害并附加3回合灼烧',
    unlockShards: 10
  },
  {
    id: 'half_onion', name: '半颗洋葱', rarity: 'red', faction: 'fresh', role: '全体控制',
    baseAtk: 32, baseHp: 420, baseDef: 18, speed: 1.15, ultName: '泪流满面',
    ultDesc: '大招造成200%伤害并眩晕敌人2.2秒；阵亡时自动再爆一次催泪弹眩晕',
    unlockShards: 10
  },
  {
    id: 'shaken_cola', name: '摇晃过的冰可乐', rarity: 'red', faction: 'fastfood', role: '单体爆发',
    baseAtk: 46, baseHp: 410, baseDef: 16, speed: 0.98, ultName: '开盖喷射',
    ultDesc: '每次攻击叠加1层气压，满3层自动触发420%超高倍率喷射爆发+溅射',
    unlockShards: 10
  },
  {
    id: 'sprouted_potato', name: '发芽土豆', rarity: 'orange', faction: 'overnight', role: 'Boss杀手',
    baseAtk: 28, baseHp: 440, baseDef: 19, speed: 1.0, ultName: '龙葵素蔓延',
    ultDesc: '普攻与大招挂微毒，每秒扣除敌人2.5%最大生命值(Boss上限为自身攻击15倍)',
    unlockShards: 8
  },
  {
    id: 'expired_yogurt', name: '过期酸奶', rarity: 'orange', faction: 'fastfood', role: '奶妈 / 削弱',
    baseAtk: 26, baseHp: 450, baseDef: 20, speed: 1.1, ultName: '益生菌护体',
    ultDesc: '治疗血量最低的2名队友，并给敌人挂「腹泻」降低40%防御力6秒',
    unlockShards: 8
  },
  {
    id: 'withered_scallion', name: '干瘪小葱', rarity: 'purple', faction: 'fresh', role: '献祭挂件',
    baseAtk: 20, baseHp: 320, baseDef: 14, speed: 1.25, ultName: '葱花提鲜',
    ultDesc: '阵亡时为全队永久增加+25%攻速与+20%减伤(本场战斗生效)',
    unlockShards: 5
  },
];

const EQUIP_SLOTS = [
  { id: 'knife', name: '菜刀', icon: '🔪', statLabel: '攻击', color: 'text-red-300', border: 'border-red-500/40' },
  { id: 'wrap', name: '保鲜膜', icon: '🎞️', statLabel: '生命', color: 'text-emerald-300', border: 'border-emerald-500/40' },
  { id: 'foil', name: '铝箔纸', icon: '🛡️', statLabel: '防御', color: 'text-sky-300', border: 'border-sky-500/40' },
  { id: 'icepack', name: '冰袋', icon: '🧊', statLabel: '暴击/攻速', color: 'text-cyan-300', border: 'border-cyan-500/40' },
];

const BOXES = {
  plastic: {
    id: 'plastic', name: '塑料保鲜盒', points: 1, color: 'from-slate-600 to-slate-700', border: 'border-slate-400',
    saltMult: 12, wrapChance: 0.3, wrapAmt: [1, 2],
    rarityWeights: { purple: 0.62, orange: 0.30, red: 0.08 }, shards: [1, 2]
  },
  glass: {
    id: 'glass', name: '玻璃保鲜盒', points: 10, color: 'from-sky-600 to-blue-700', border: 'border-sky-300',
    saltMult: 35, wrapChance: 0.7, wrapAmt: [2, 5],
    rarityWeights: { purple: 0.28, orange: 0.50, red: 0.22 }, shards: [2, 4]
  },
  vacuum: {
    id: 'vacuum', name: '真空保鲜盒', points: 20, color: 'from-purple-600 to-fuchsia-700', border: 'border-purple-300',
    saltMult: 85, wrapChance: 1.0, wrapAmt: [5, 10],
    rarityWeights: { purple: 0.10, orange: 0.45, red: 0.45 }, shards: [3, 6]
  },
  gold: {
    id: 'gold', name: '黄金保鲜盒', points: 50, color: 'from-amber-500 to-yellow-600', border: 'border-yellow-200',
    saltMult: 200, wrapChance: 1.0, wrapAmt: [12, 20],
    rarityWeights: { purple: 0.0, orange: 0.25, red: 0.75 }, shards: [5, 10]
  },
};

const BOX_MILESTONES = [
  { pts: 50, label: '50分', rewardText: '🧂食盐 + 🎞️x15', saltMult: 30, wraps: 15, vacuum: 0, gold: 0 },
  { pts: 150, label: '150分', rewardText: '📦真空盒 x1 + 🎞️x25', saltMult: 50, wraps: 25, vacuum: 1, gold: 0 },
  { pts: 300, label: '300分', rewardText: '📦真空盒 x2 + 🎞️x40', saltMult: 80, wraps: 40, vacuum: 2, gold: 0 },
  { pts: 500, label: '500分', rewardText: '🏆黄金盒 x1 + 🎞️x60', saltMult: 120, wraps: 60, vacuum: 0, gold: 1 },
];

const DAILY_BOSS_TIERS = [
  { dmg: 5000, label: '试探一击', saltMult: 25, wraps: 10, vacuum: 0, gold: 0 },
  { dmg: 30000, label: '打痛宵夜胃', saltMult: 55, wraps: 20, vacuum: 1, gold: 0 },
  { dmg: 150000, label: '吓退饿死鬼', saltMult: 110, wraps: 35, vacuum: 2, gold: 0 },
  { dmg: 800000, label: '冰箱守护神', saltMult: 220, wraps: 60, vacuum: 2, gold: 1 },
];

// ============================================================================
// 4. 数值公式模块 (FORMULAS)
// ============================================================================
const FORMULAS = {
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
  }
};

// ============================================================================
// 5. 自定义 SVG 角色与怪物图鉴 (INLINE SVG SPRITES)
// ============================================================================
const HeroAvatar = ({ id, size = 48, className = '' }) => {
  switch (id) {
    case 'egg':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <ellipse cx="32" cy="35" rx="20" ry="25" fill="#fef3c7" stroke="#d97706" strokeWidth="3" />
          <path d="M22 18 L28 24 L24 30" fill="none" stroke="#b45309" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="25" cy="34" r="3" fill="#1e293b" />
          <circle cx="39" cy="34" r="3" fill="#1e293b" />
          <path d="M27 42 Q32 46 37 42" fill="none" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="20" y="10" width="24" height="9" rx="3" fill="#ef4444" />
          <text x="32" y="17" fontSize="6.5" fill="white" textAnchor="middle" fontWeight="bold">临期</text>
        </svg>
      );
    case 'zombie_meat':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <rect x="10" y="14" width="44" height="38" rx="6" fill="#991b1b" stroke="#38bdf8" strokeWidth="3.5" />
          <path d="M14 22 L50 22 M14 38 L50 38" stroke="#fca5a5" strokeWidth="3" strokeDasharray="6 4" opacity="0.7" />
          <polygon points="10,14 22,14 10,26" fill="#bae6fd" opacity="0.85" />
          <polygon points="54,52 40,52 54,38" fill="#bae6fd" opacity="0.85" />
          <circle cx="24" cy="31" r="3.5" fill="#fef08a" />
          <circle cx="40" cy="31" r="3.5" fill="#fef08a" />
          <path d="M23 43 L28 40 L33 43 L38 40 L42 43" fill="none" stroke="#fff" strokeWidth="2" />
        </svg>
      );
    case 'laoganma':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <rect x="18" y="8" width="28" height="10" rx="2" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
          <rect x="14" y="18" width="36" height="38" rx="8" fill="#991b1b" stroke="#f59e0b" strokeWidth="2.5" />
          <rect x="17" y="25" width="30" height="22" rx="3" fill="#fef2f2" />
          <circle cx="32" cy="34" r="7" fill="#fde68a" stroke="#b91c1c" strokeWidth="1.5" />
          <circle cx="29.5" cy="33" r="1.2" fill="#1e293b" />
          <circle cx="34.5" cy="33" r="1.2" fill="#1e293b" />
          <path d="M29 37 Q32 39 35 37" fill="none" stroke="#1e293b" strokeWidth="1.5" />
          <text x="32" y="45" fontSize="6" fill="#dc2626" textAnchor="middle" fontWeight="bold">辣帝</text>
        </svg>
      );
    case 'half_onion':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <path d="M32 8 C16 18 12 36 16 50 C22 56 42 56 48 50 C52 36 48 18 32 8 Z" fill="#a855f7" stroke="#581c87" strokeWidth="2.5" />
          <path d="M32 14 C20 22 18 36 22 47 C26 51 38 51 42 47 C46 36 44 22 32 14 Z" fill="#f3e8ff" />
          <circle cx="25" cy="34" r="3" fill="#1e293b" />
          <circle cx="39" cy="34" r="3" fill="#1e293b" />
          <path d="M25 38 L24 46" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M39 38 L40 46" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'shaken_cola':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <rect x="20" y="14" width="24" height="42" rx="5" fill="#ef4444" stroke="#991b1b" strokeWidth="2.5" />
          <rect x="22" y="10" width="20" height="5" rx="2" fill="#cbd5e1" />
          <path d="M20 28 Q32 22 44 28 L44 36 Q32 30 20 36 Z" fill="#ffffff" />
          <circle cx="26" cy="43" r="2.5" fill="#1e293b" />
          <circle cx="38" cy="43" r="2.5" fill="#1e293b" />
          <path d="M24 7 L20 2 M32 6 L32 1 M40 7 L44 2" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'sprouted_potato':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <path d="M32 18 Q28 8 22 10 M32 18 Q36 6 43 9" fill="none" stroke="#84cc16" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="32" cy="38" rx="20" ry="16" fill="#ca8a04" stroke="#713f12" strokeWidth="2.5" />
          <circle cx="24" cy="36" r="3" fill="#1e293b" />
          <circle cx="40" cy="36" r="3" fill="#1e293b" />
          <circle cx="44" cy="44" r="3" fill="#a3e635" opacity="0.8" />
          <path d="M28 43 Q32 40 36 43" fill="none" stroke="#1e293b" strokeWidth="2" />
        </svg>
      );
    case 'expired_yogurt':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <polygon points="16,20 48,20 43,54 21,54" fill="#f8fafc" stroke="#38bdf8" strokeWidth="2.5" />
          <path d="M14 20 Q32 11 50 20 Z" fill="#38bdf8" />
          <circle cx="26" cy="36" r="2.8" fill="#0f172a" />
          <circle cx="38" cy="36" r="2.8" fill="#0f172a" />
          <path d="M28 44 Q32 48 36 44" fill="none" stroke="#0f172a" strokeWidth="2" />
          <circle cx="45" cy="14" r="3" fill="#a3e635" />
        </svg>
      );
    case 'withered_scallion':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <path d="M26 54 L28 24 Q28 12 18 10" fill="none" stroke="#22c55e" strokeWidth="6" strokeLinecap="round" />
          <path d="M36 54 L36 22 Q36 10 46 12" fill="none" stroke="#4ade80" strokeWidth="6" strokeLinecap="round" />
          <rect x="24" y="42" width="16" height="14" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
          <circle cx="29" cy="48" r="1.8" fill="#1e293b" />
          <circle cx="35" cy="48" r="1.8" fill="#1e293b" />
        </svg>
      );
    default:
      return null;
  }
};

const EnemyAvatar = ({ mode, zoneIdx, isBoss, size = 84 }) => {
  if (mode === 'dailyBoss') {
    return (
      <svg viewBox="0 0 96 96" width={size} height={size}>
        <defs>
          <radialGradient id="hungryGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="48" cy="48" r="46" fill="url(#hungryGlow)" />
        <path d="M20 76 C16 40 24 14 48 14 C72 14 80 40 76 76 L66 68 L56 78 L48 68 L40 78 L30 68 Z" fill="#312e81" stroke="#c084fc" strokeWidth="3" />
        <ellipse cx="35" cy="40" rx="6" ry="8" fill="#fef08a" />
        <ellipse cx="61" cy="40" rx="6" ry="8" fill="#fef08a" />
        <circle cx="35" cy="41" r="3" fill="#dc2626" />
        <circle cx="61" cy="41" r="3" fill="#dc2626" />
        <path d="M30 56 Q48 70 66 56 Q48 62 30 56 Z" fill="#ef4444" stroke="#fca5a5" strokeWidth="2" />
        <path d="M36 58 L38 63 M48 60 L48 65 M60 58 L58 63" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  const colors = mode === 'tower'
    ? ['#ec4899', '#8b5cf6', '#06b6d4', '#f59e0b', '#ef4444']
    : ['#f59e0b', '#10b981', '#f97316', '#06b6d4', '#38bdf8'];
  const c = colors[zoneIdx % colors.length];
  return (
    <svg viewBox="0 0 80 80" width={size} height={size}>
      {isBoss && (
        <path d="M22 18 L30 8 L40 16 L50 8 L58 18 Z" fill="#facc15" stroke="#b45309" strokeWidth="2.5" />
      )}
      <rect x="14" y="20" width="52" height="48" rx={isBoss ? 12 : 20} fill={c} stroke="#0f172a" strokeWidth="3.5" />
      <path d="M24 36 L34 40 M56 36 L46 40" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="30" cy="43" r="4" fill="#fff" />
      <circle cx="50" cy="43" r="4" fill="#fff" />
      <circle cx="30" cy="43" r="2" fill="#0f172a" />
      <circle cx="50" cy="43" r="2" fill="#0f172a" />
      <path d="M28 56 Q40 48 52 56" fill="none" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
      {zoneIdx >= 3 && <polygon points="14,20 30,20 14,36" fill="#e0f2fe" opacity="0.75" />}
    </svg>
  );
};

// ============================================================================
// 6. SAVE MANAGER v2 WITH MIGRATION
// ============================================================================
const SAVE_KEY = 'fridge_king_save_v1';
const defaultEquip = () => ({ knife: 0, wrap: 0, foil: 0, icepack: 0 });

const createInitialSave = () => ({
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

const migrateSave = (raw) => {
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

const loadSave = () => {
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

// ============================================================================
// 7. 主应用组件 (APP & 100ms TICK COMBAT ENGINE)
// ============================================================================
export default function App() {
  const initialLoad = useMemo(() => loadSave(), []);
  const [save, setSave] = useState(initialLoad.data);
  const saveRef = useRef(save);
  saveRef.current = save;

  // 导航与弹窗状态
  const [activeTab, setActiveTab] = useState('heroes'); // heroes | equip | boxes | dungeons
  const [selectedEquipHero, setSelectedEquipHero] = useState(initialLoad.data.team[0] || 'withered_scallion');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [boxResultModal, setBoxResultModal] = useState(null);
  const [dailyResultModal, setDailyResultModal] = useState(null);
  const [offlineModal, setOfflineModal] = useState(null);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [importText, setImportText] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // 战斗模式: 'main' | 'tower' | 'dailyBoss'
  const [battleMode, setBattleMode] = useState('main');
  const modeRef = useRef('main');

  // 战斗渲染快照
  const [battleUI, setBattleUI] = useState(() => {
    const hp = FORMULAS.getEnemyHp(initialLoad.data.stage);
    return {
      enemyHp: hp,
      enemyMaxHp: hp,
      timer: 30,
      dailyDamage: 0,
      microwaveEnergy: 40,
      microwaveActive: 0,
      heroStates: {},
      debuffs: { burn: 0, poison: 0, defDown: 0, stun: 0 },
      teamDeadBuff: false,
      enemyHit: false,
      eggBounce: false,
      screenShake: false,
      lungingHero: null,
    };
  });

  const [floaters, setFloaters] = useState([]);
  const floaterIdRef = useRef(0);

  // 战斗引擎可变状态
  const engineRef = useRef({
    enemyHp: FORMULAS.getEnemyHp(initialLoad.data.stage),
    enemyMaxHp: FORMULAS.getEnemyHp(initialLoad.data.stage),
    timer: 30,
    dailyDamage: 0,
    microwaveEnergy: 40,
    microwaveActive: 0,
    heroStates: {}, // { [id]: { hp, maxHp, atb, energy, alive, berserked, colaStacks } }
    debuffs: { burn: 0, poison: 0, defDown: 0, stun: 0 },
    burnDmg: 0,
    poisonCap: 0,
    scallionBuff: false, // 干瘪小葱阵亡永久光环
    enemyAtb: 0,
    tickCount: 0,
  });

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(prev => (prev === msg ? '' : prev)), 2200);
  }, []);

  const addFloater = useCallback((text, type = 'normal') => {
    const id = ++floaterIdRef.current;
    const x = 50 + (Math.random() * 38 - 19);
    const y = type === 'ult' ? 18 : 32 + (Math.random() * 14 - 7);
    setFloaters(prev => [...prev.slice(-14), { id, text, type, x, y }]);
    setTimeout(() => {
      setFloaters(prev => prev.filter(f => f.id !== id));
    }, type === 'ult' ? 1100 : 750);
  }, []);

  const triggerShake = useCallback(() => {
    setBattleUI(prev => ({ ...prev, screenShake: true }));
    setTimeout(() => setBattleUI(prev => ({ ...prev, screenShake: false })), 140);
  }, []);

  // 初始化当前队伍英雄战斗状态
  const resetHeroBattleStates = useCallback((s = saveRef.current) => {
    const platter = FORMULAS.getPlatterBonus(s.team);
    const states = {};
    s.team.forEach(hid => {
      const hSave = s.heroes[hid];
      if (!hSave || !hSave.unlocked) return;
      const stats = FORMULAS.getHeroStats(hid, hSave);
      const maxHp = Math.floor(stats.hp * (1 + platter.bonus));
      states[hid] = {
        hp: maxHp,
        maxHp,
        atb: Math.random() * 35,
        energy: 25,
        alive: true,
        berserked: false,
        colaStacks: 0,
      };
    });
    engineRef.current.heroStates = states;
    engineRef.current.scallionBuff = false;
    engineRef.current.enemyAtb = 0;
  }, []);

  // 切换战斗模式
  const startBattleMode = useCallback((mode, customStageOrFloor = null) => {
    const s = saveRef.current;
    modeRef.current = mode;
    setBattleMode(mode);
    const eng = engineRef.current;
    eng.debuffs = { burn: 0, poison: 0, defDown: 0, stun: 0 };
    eng.dailyDamage = 0;
    resetHeroBattleStates(s);

    if (mode === 'main') {
      const st = customStageOrFloor ?? s.stage;
      const hp = FORMULAS.getEnemyHp(st);
      eng.enemyHp = hp;
      eng.enemyMaxHp = hp;
      eng.timer = 30;
    } else if (mode === 'tower') {
      const fl = customStageOrFloor ?? s.towerFloor;
      const hp = FORMULAS.getTowerEnemyHp(fl);
      eng.enemyHp = hp;
      eng.enemyMaxHp = hp;
      eng.timer = 45;
    } else if (mode === 'dailyBoss') {
      eng.enemyHp = 999999999999;
      eng.enemyMaxHp = 999999999999;
      eng.timer = 30;
    }
  }, [resetHeroBattleStates]);

  // 首次加载初始化英雄血量
  useEffect(() => {
    resetHeroBattleStates(initialLoad.data);
  }, [initialLoad.data, resetHeroBattleStates]);

  // 同步音效开关
  useEffect(() => {
    SFX.enabled = save.soundEnabled;
  }, [save.soundEnabled]);

  // 离线收益弹窗（超过 60 秒触发，上限 8 小时）
  useEffect(() => {
    const sec = initialLoad.offlineSeconds;
    if (sec >= 60) {
      const cappedSec = Math.min(sec, 8 * 3600);
      const killsPerMin = 4;
      const saltGain = Math.floor((cappedSec / 60) * killsPerMin * FORMULAS.getEnemyRewardSalt(initialLoad.data.stage) * 0.65);
      const boxGain = Math.max(1, Math.floor(cappedSec / 600));
      setOfflineModal({ seconds: cappedSec, salt: saltGain, boxes: boxGain });
    }
  }, [initialLoad.offlineSeconds, initialLoad.data.stage]);

  // 自动存档
  const persistSave = useCallback(() => {
    try {
      const payload = { ...saveRef.current, lastActiveAt: Date.now() };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch (e) {}
  }, []);

  useEffect(() => {
    const timer = setInterval(persistSave, 5000);
    const onHide = () => persistSave();
    window.addEventListener('beforeunload', onHide);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      clearInterval(timer);
      window.removeEventListener('beforeunload', onHide);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [persistSave]);

  // 拼盘光环与总战力
  const platterBonus = useMemo(() => FORMULAS.getPlatterBonus(save.team), [save.team]);

  const totalPower = useMemo(() => {
    let power = FORMULAS.getEggAtk(save.eggLevel, save.eggBreakthrough) * 3;
    save.team.forEach(id => {
      const h = save.heroes[id];
      if (h && h.unlocked) {
        const st = FORMULAS.getHeroStats(id, h);
        power += st.atk * 5 + st.hp * 0.35 + st.def * 4;
      }
    });
    return Math.floor(power * (1 + platterBonus.bonus));
  }, [save.eggLevel, save.eggBreakthrough, save.team, save.heroes, platterBonus.bonus]);

  // 结算每日 Boss
  const finishDailyBoss = useCallback(() => {
    const s = saveRef.current;
    const dmg = Math.floor(engineRef.current.dailyDamage);
    const baseSalt = FORMULAS.getEnemyRewardSalt(s.stage);

    let bestTier = DAILY_BOSS_TIERS[0];
    DAILY_BOSS_TIERS.forEach(t => { if (dmg >= t.dmg) bestTier = t; });

    const saltGain = Math.floor(baseSalt * bestTier.saltMult);
    const wrapsGain = bestTier.wraps;
    const vacGain = bestTier.vacuum;
    const goldGain = bestTier.gold;

    setSave(prev => ({
      ...prev,
      salt: prev.salt + saltGain,
      wraps: prev.wraps + wrapsGain,
      boxes: {
        ...prev.boxes,
        vacuum: prev.boxes.vacuum + vacGain,
        gold: prev.boxes.gold + goldGain,
      },
      dailyBoss: {
        ...prev.dailyBoss,
        bestDamage: Math.max(prev.dailyBoss.bestDamage, dmg),
      }
    }));

    SFX.bossClear();
    setDailyResultModal({
      damage: dmg,
      tierLabel: bestTier.label,
      salt: saltGain,
      wraps: wrapsGain,
      vacuum: vacGain,
      gold: goldGain,
    });
    startBattleMode('main');
  }, [startBattleMode]);

  // 敌人死亡处理
  const handleEnemyDeath = useCallback(() => {
    const s = saveRef.current;
    const mode = modeRef.current;

    if (mode === 'tower') {
      const reward = FORMULAS.getTowerReward(s.towerFloor);
      SFX.bossClear();
      const nextFloor = s.towerFloor + 1;
      setSave(prev => ({
        ...prev,
        towerFloor: nextFloor,
        salt: prev.salt + reward.salt,
        wraps: prev.wraps + reward.wraps,
        boxes: { ...prev.boxes, vacuum: prev.boxes.vacuum + reward.vacuum },
      }));
      addFloater(`第${s.towerFloor}层通关!`, 'ult');
      if (reward.vacuum > 0) addFloater('🎁 真空保鲜盒 +1', 'box');

      if (s.autoTower) {
        startBattleMode('tower', nextFloor);
      } else {
        startBattleMode('main');
        showToast(`大扫除第 ${s.towerFloor} 层通关！`);
      }
      return;
    }

    if (mode === 'main') {
      const isBoss = s.stage % 10 === 0;
      const saltGain = FORMULAS.getEnemyRewardSalt(s.stage);
      const dropPlastic = isBoss ? 0 : (Math.random() < 0.28 ? 1 : 0);
      const dropGlass = isBoss ? 1 : 0;

      if (isBoss) SFX.bossClear();

      const nextStage = s.bossFailed ? s.stage : s.stage + 1;
      setSave(prev => ({
        ...prev,
        stage: nextStage,
        maxStage: Math.max(prev.maxStage, nextStage),
        salt: prev.salt + saltGain,
        boxes: {
          ...prev.boxes,
          plastic: prev.boxes.plastic + dropPlastic,
          glass: prev.boxes.glass + dropGlass,
        }
      }));

      const nextHp = FORMULAS.getEnemyHp(nextStage);
      const eng = engineRef.current;
      eng.enemyHp = nextHp;
      eng.enemyMaxHp = nextHp;
      eng.timer = 30;
      eng.debuffs = { burn: 0, poison: 0, defDown: 0, stun: 0 };
      resetHeroBattleStates({ ...s, stage: nextStage });

      if (dropGlass > 0) addFloater('掉落 玻璃保鲜盒!', 'ult');
      else if (dropPlastic > 0) addFloater('+1 塑料盒', 'box');
    }
  }, [addFloater, resetHeroBattleStates, showToast, startBattleMode]);

  // 造成伤害通用入口
  const applyDamage = useCallback((rawAtk, isClick = false, heroCrit = 0.12, customCritMult = 1.65) => {
    const s = saveRef.current;
    const eng = engineRef.current;
    const mode = modeRef.current;

    const hasLaoganma = s.team.includes('laoganma') && eng.heroStates.laoganma?.alive !== false;
    const platter = FORMULAS.getPlatterBonus(s.team);

    let atkMult = 1 + platter.bonus + (hasLaoganma ? 0.25 : 0);
    let critRate = heroCrit + (hasLaoganma ? 0.30 : 0);
    if (eng.microwaveActive > 0) critRate = 1.0;

    const scaleStage = mode === 'tower' ? s.towerFloor * 2 : s.stage;
    let def = mode === 'tower'
      ? FORMULAS.getTowerEnemyDef(s.towerFloor)
      : mode === 'dailyBoss'
      ? FORMULAS.getEnemyDef(s.stage) * 0.8
      : FORMULAS.getEnemyDef(s.stage);

    if (eng.debuffs.defDown > 0) def *= 0.6;

    const { dmg, isCrit } = FORMULAS.calcDamage(rawAtk * atkMult, def, scaleStage, critRate, customCritMult);

    if (mode === 'dailyBoss') {
      eng.dailyDamage += dmg;
    } else {
      eng.enemyHp = Math.max(0, eng.enemyHp - dmg);
    }

    if (eng.microwaveActive <= 0) {
      eng.microwaveEnergy = Math.min(100, eng.microwaveEnergy + (isClick ? 3.0 : 1.1));
    }

    addFloater((isCrit ? '暴击 ' : '') + formatNum(dmg), isCrit ? 'crit' : 'normal');
    if (isCrit) triggerShake();

    if (isClick) {
      isCrit ? SFX.crit() : SFX.tap();
    }

    if (mode !== 'dailyBoss' && eng.enemyHp <= 0) {
      handleEnemyDeath();
    }
    return dmg;
  }, [addFloater, handleEnemyDeath, triggerShake]);

  // 100ms 固定步长战斗主循环 (100ms TICK ENGINE)
  useEffect(() => {
    const interval = setInterval(() => {
      const s = saveRef.current;
      const eng = engineRef.current;
      const mode = modeRef.current;
      eng.tickCount += 1;
      const dt = 0.1;

      // 1. 状态衰减
      if (eng.microwaveActive > 0) eng.microwaveActive = Math.max(0, eng.microwaveActive - dt);
      ['burn', 'poison', 'defDown', 'stun'].forEach(k => {
        if (eng.debuffs[k] > 0) eng.debuffs[k] = Math.max(0, eng.debuffs[k] - dt);
      });

      // 2. 倒计时逻辑
      const needsTimer = mode === 'dailyBoss' || mode === 'tower' || (mode === 'main' && s.stage % 10 === 0 && !s.bossFailed);
      if (needsTimer) {
        if (mode === 'dailyBoss' || eng.debuffs.stun <= 0) {
          eng.timer = Math.max(0, eng.timer - dt);
        }
        if (eng.timer <= 0) {
          if (mode === 'dailyBoss') {
            finishDailyBoss();
            return;
          } else if (mode === 'tower') {
            addFloater('爬塔超时！', 'ult');
            startBattleMode('main');
            return;
          } else {
            const fallback = Math.max(1, s.stage - 1);
            setSave(prev => ({ ...prev, stage: fallback, bossFailed: true }));
            startBattleMode('main', fallback);
            addFloater('超时！退回刷小怪', 'ult');
            return;
          }
        }
      }

      // 3. 每秒结算持续伤害 (灼烧 / 微毒)
      if (eng.tickCount % 10 === 0 && (mode === 'dailyBoss' || eng.enemyHp > 0)) {
        if (eng.debuffs.burn > 0 && eng.burnDmg > 0) {
          if (mode === 'dailyBoss') eng.dailyDamage += eng.burnDmg;
          else eng.enemyHp = Math.max(0, eng.enemyHp - eng.burnDmg);
          addFloater(`灼烧 ${formatNum(eng.burnDmg)}`, 'dot');
        }
        if (eng.debuffs.poison > 0) {
          const pDmg = mode === 'dailyBoss'
            ? eng.poisonCap
            : Math.min(eng.poisonCap, Math.floor(eng.enemyMaxHp * 0.025));
          if (pDmg > 0) {
            if (mode === 'dailyBoss') eng.dailyDamage += pDmg;
            else eng.enemyHp = Math.max(0, eng.enemyHp - pDmg);
            addFloater(`剧毒 ${formatNum(pDmg)}`, 'poison');
          }
        }
        if (mode !== 'dailyBoss' && eng.enemyHp <= 0) {
          handleEnemyDeath();
          return;
        }
      }

      // 4. 敌人反击（每 2.2 秒攻击一名存活英雄，触发僵尸肉狂暴/洋葱亡语/小葱献祭/酸奶治疗）
      if (eng.debuffs.stun <= 0 && (mode === 'dailyBoss' || eng.enemyHp > 0)) {
        eng.enemyAtb += 4.5;
        if (eng.enemyAtb >= 100) {
          eng.enemyAtb = 0;
          const aliveIds = s.team.filter(id => eng.heroStates[id]?.alive);
          if (aliveIds.length > 0) {
            // 优先打干瘪小葱(嘲讽)，否则打一号位
            const targetId = aliveIds.includes('withered_scallion') ? 'withered_scallion' : aliveIds[0];
            const st = eng.heroStates[targetId];
            const hStats = FORMULAS.getHeroStats(targetId, s.heroes[targetId]);
            const rawEnemyAtk = mode === 'tower'
              ? FORMULAS.getTowerEnemyAtk(s.towerFloor)
              : FORMULAS.getEnemyAtk(s.stage);
            const dmgRed = eng.scallionBuff ? 0.8 : 1.0;
            const taken = Math.max(1, Math.floor((rawEnemyAtk * 100 / (100 + hStats.def)) * dmgRed));
            st.hp = Math.max(0, st.hp - taken);

            // 冻成砖的僵尸肉：<30% 触发彻底解冻狂暴
            if (targetId === 'zombie_meat' && !st.berserked && st.hp > 0 && st.hp / st.maxHp < 0.3) {
              st.berserked = true;
              addFloater('🥩 僵尸肉彻底解冻！攻+100%', 'ult');
              SFX.ult();
            }

            // 英雄阵亡触发亡语
            if (st.hp <= 0) {
              st.alive = false;
              if (targetId === 'half_onion') {
                eng.debuffs.stun = 2.5;
                addFloater('🧅 洋葱阵亡爆催泪弹！眩晕', 'ult');
              } else if (targetId === 'withered_scallion') {
                eng.scallionBuff = true;
                addFloater('🥬 葱花提鲜！全队+25%速/20%减伤', 'ult');
              }
            }
          }
        }
      }

      // 5. 我方上阵食材自动攻击与技能
      const globalSpd = (eng.microwaveActive > 0 ? 2.0 : 1.0) * (eng.scallionBuff ? 1.25 : 1.0);
      let lunged = null;

      s.team.forEach(heroId => {
        const hSave = s.heroes[heroId];
        const cfg = HEROES.find(h => h.id === heroId);
        if (!hSave || !hSave.unlocked || !cfg) return;

        if (!eng.heroStates[heroId]) {
          const stats = FORMULAS.getHeroStats(heroId, hSave);
          eng.heroStates[heroId] = { hp: stats.hp, maxHp: stats.hp, atb: 20, energy: 25, alive: true, berserked: false, colaStacks: 0 };
        }
        const st = eng.heroStates[heroId];
        if (!st.alive) return;

        const stats = FORMULAS.getHeroStats(heroId, hSave);
        st.atb += stats.spd * 10 * globalSpd;

        if (st.atb >= 100 && (mode === 'dailyBoss' || eng.enemyHp > 0)) {
          st.atb -= 100;
          lunged = heroId;
          const effAtk = st.berserked ? stats.atk * 2.0 : stats.atk;

          // 摇晃过的冰可乐：3层气压触发开盖喷射
          if (heroId === 'shaken_cola') {
            st.colaStacks = (st.colaStacks || 0) + 1;
            if (st.colaStacks >= 3) {
              st.colaStacks = 0;
              st.energy = 0;
              SFX.ult();
              triggerShake();
              addFloater('🥤【开盖喷射】420%爆发!', 'ult');
              applyDamage(effAtk * 4.2, false, stats.crit, 1.9);
              return;
            }
          }

          if (st.energy >= 100) {
            st.energy = 0;
            SFX.ult();
            triggerShake();
            addFloater(`【${cfg.ultName}】`, 'ult');

            if (heroId === 'zombie_meat') {
              const dealt = applyDamage(effAtk * 3.4, false, stats.crit, 1.8);
              if (st.berserked) {
                const heal = Math.floor(dealt * 0.5);
                st.hp = Math.min(st.maxHp, st.hp + heal);
                addFloater(`+${formatNum(heal)}`, 'heal');
              }
            } else if (heroId === 'laoganma') {
              eng.debuffs.burn = 6;
              eng.burnDmg = Math.floor(effAtk * 0.9);
              applyDamage(effAtk * 2.2, false, stats.crit);
            } else if (heroId === 'half_onion') {
              eng.debuffs.stun = 2.2;
              applyDamage(effAtk * 2.0, false, stats.crit);
            } else if (heroId === 'sprouted_potato') {
              eng.debuffs.poison = 6;
              eng.poisonCap = effAtk * 15;
              applyDamage(effAtk * 1.8, false, stats.crit);
            } else if (heroId === 'expired_yogurt') {
              eng.debuffs.defDown = 6;
              applyDamage(effAtk * 1.6, false, stats.crit);
              // 治疗血量最低的2名存活队友
              const targets = s.team
                .filter(id => eng.heroStates[id]?.alive)
                .sort((a, b) => (eng.heroStates[a].hp / eng.heroStates[a].maxHp) - (eng.heroStates[b].hp / eng.heroStates[b].maxHp))
                .slice(0, 2);
              targets.forEach(tid => {
                const tState = eng.heroStates[tid];
                const healAmt = Math.floor(tState.maxHp * 0.28);
                tState.hp = Math.min(tState.maxHp, tState.hp + healAmt);
              });
              addFloater('🥛 益生菌回血!', 'heal');
            } else {
              applyDamage(effAtk * 1.6, false, stats.crit);
            }
          } else {
            // 普攻
            st.energy = Math.min(100, st.energy + 34);
            const dealt = applyDamage(effAtk, false, stats.crit);
            if (heroId === 'zombie_meat' && st.berserked) {
              st.hp = Math.min(st.maxHp, st.hp + Math.floor(dealt * 0.5));
            }
            if (heroId === 'sprouted_potato') {
              eng.debuffs.poison = Math.max(eng.debuffs.poison, 4);
              eng.poisonCap = effAtk * 15;
            }
          }
        }
      });

      // 6. 同步 UI 快照
      setBattleUI(prev => ({
        ...prev,
        enemyHp: eng.enemyHp,
        enemyMaxHp: eng.enemyMaxHp,
        timer: eng.timer,
        dailyDamage: eng.dailyDamage,
        microwaveEnergy: eng.microwaveEnergy,
        microwaveActive: eng.microwaveActive,
        heroStates: { ...eng.heroStates },
        debuffs: { ...eng.debuffs },
        teamDeadBuff: eng.scallionBuff,
        lungingHero: lunged || (eng.tickCount % 2 === 0 ? null : prev.lungingHero),
      }));
    }, 100);

    return () => clearInterval(interval);
  }, [applyDamage, finishDailyBoss, handleEnemyDeath, addFloater, startBattleMode, triggerShake]);

  // 点击战场砸蛋
  const handleStageTap = () => {
    const eggAtk = FORMULAS.getEggAtk(save.eggLevel, save.eggBreakthrough);
    applyDamage(eggAtk, true, 0.15);
    setBattleUI(prev => ({ ...prev, enemyHit: true, eggBounce: true }));
    setTimeout(() => {
      setBattleUI(prev => ({ ...prev, enemyHit: false, eggBounce: false }));
    }, 105);
  };

  // 微波炉加热
  const activateMicrowave = () => {
    if (engineRef.current.microwaveEnergy < 100 || engineRef.current.microwaveActive > 0) return;
    engineRef.current.microwaveEnergy = 0;
    engineRef.current.microwaveActive = 10;
    SFX.microwaveDing();
    triggerShake();
    addFloater('叮！微波炉高火暴走 10s', 'ult');
  };

  // 一键最优布阵
  const autoBestTeam = () => {
    const unlocked = HEROES
      .filter(h => save.heroes[h.id]?.unlocked)
      .sort((a, b) => {
        const pA = FORMULAS.getHeroStats(a.id, save.heroes[a.id]).atk;
        const pB = FORMULAS.getHeroStats(b.id, save.heroes[b.id]).atk;
        return pB - pA;
      })
      .slice(0, 5)
      .map(h => h.id);
    if (unlocked.length === 0) return;
    setSave(prev => {
      const next = { ...prev, team: unlocked };
      resetHeroBattleStates(next);
      return next;
    });
    SFX.levelUp();
    showToast('已自动配置最强战力阵容！');
  };

  // 升级主角鸡蛋
  const upgradeEgg = (times = 1) => {
    setSave(prev => {
      let { salt, wraps, eggLevel, eggBreakthrough } = prev;
      if (FORMULAS.needsBreakthrough(eggLevel, eggBreakthrough)) {
        const cost = FORMULAS.getBreakthroughCost(eggLevel);
        if (wraps < cost) { showToast('保鲜膜不足'); return prev; }
        SFX.levelUp();
        return { ...prev, wraps: wraps - cost, eggBreakthrough: eggBreakthrough + 1 };
      }
      let up = 0;
      for (let i = 0; i < times; i++) {
        if (FORMULAS.needsBreakthrough(eggLevel, eggBreakthrough)) break;
        const cost = FORMULAS.getUpgradeCost(eggLevel);
        if (salt >= cost) { salt -= cost; eggLevel += 1; up++; } else break;
      }
      if (up > 0) SFX.levelUp();
      else showToast('食盐不足');
      return { ...prev, salt, eggLevel };
    });
  };

  // 升级食材
  const upgradeHero = (heroId, times = 1) => {
    setSave(prev => {
      const h = prev.heroes[heroId];
      if (!h || !h.unlocked) return prev;
      let { salt, wraps } = prev;
      let { level, breakthrough } = h;

      if (FORMULAS.needsBreakthrough(level, breakthrough)) {
        const cost = FORMULAS.getBreakthroughCost(level);
        if (wraps < cost) { showToast('保鲜膜不足'); return prev; }
        SFX.levelUp();
        return { ...prev, wraps: wraps - cost, heroes: { ...prev.heroes, [heroId]: { ...h, breakthrough: breakthrough + 1 } } };
      }
      let up = 0;
      for (let i = 0; i < times; i++) {
        if (FORMULAS.needsBreakthrough(level, breakthrough)) break;
        const cost = FORMULAS.getUpgradeCost(level);
        if (salt >= cost) { salt -= cost; level += 1; up++; } else break;
      }
      if (up > 0) SFX.levelUp();
      else showToast('食盐不足');
      return { ...prev, salt, heroes: { ...prev.heroes, [heroId]: { ...h, level } } };
    });
  };

  // 解锁/升星
  const starUpOrUnlockHero = (heroId) => {
    const cfg = HEROES.find(x => x.id === heroId);
    setSave(prev => {
      const h = prev.heroes[heroId] || { unlocked: false, level: 1, stars: 1, shards: 0, breakthrough: 0, equip: defaultEquip() };
      const need = h.unlocked ? FORMULAS.getStarUpShards(h.stars) : cfg.unlockShards;
      if (h.shards < need) { showToast(`碎片不足 (${h.shards}/${need})`); return prev; }
      SFX.boxOpen();
      const updated = h.unlocked
        ? { ...h, shards: h.shards - need, stars: h.stars + 1 }
        : { ...h, unlocked: true, shards: h.shards - need, level: 1, stars: 1, equip: h.equip || defaultEquip() };
      const nextTeam = (!h.unlocked && prev.team.length < 5) ? [...prev.team, heroId] : prev.team;
      const next = { ...prev, team: nextTeam, heroes: { ...prev.heroes, [heroId]: updated } };
      resetHeroBattleStates(next);
      return next;
    });
  };

  const toggleDeploy = (heroId) => {
    setSave(prev => {
      const inTeam = prev.team.includes(heroId);
      if (inTeam) {
        if (prev.team.length <= 1) { showToast('至少保留 1 名上阵食材'); return prev; }
        const next = { ...prev, team: prev.team.filter(id => id !== heroId) };
        resetHeroBattleStates(next);
        return next;
      } else {
        if (prev.team.length >= 5) { showToast('最多上阵 5 名食材'); return prev; }
        const next = { ...prev, team: [...prev.team, heroId] };
        resetHeroBattleStates(next);
        return next;
      }
    });
  };

  // 装备强化 (+1 / +10 / 一键平均强化)
  const upgradeEquipSlot = (heroId, slotId, times = 1) => {
    setSave(prev => {
      const h = prev.heroes[heroId];
      if (!h || !h.unlocked) return prev;
      let { salt } = prev;
      const eq = { ...defaultEquip(), ...(h.equip || {}) };
      let up = 0;
      for (let i = 0; i < times; i++) {
        const cost = FORMULAS.getEquipCost(eq[slotId]);
        if (salt >= cost) { salt -= cost; eq[slotId] += 1; up++; } else break;
      }
      if (up > 0) SFX.levelUp();
      else showToast('食盐不足');
      return { ...prev, salt, heroes: { ...prev.heroes, [heroId]: { ...h, equip: eq } } };
    });
  };

  const upgradeAllEquipEvenly = (heroId) => {
    setSave(prev => {
      const h = prev.heroes[heroId];
      if (!h || !h.unlocked) return prev;
      let { salt } = prev;
      const eq = { ...defaultEquip(), ...(h.equip || {}) };
      const keys = ['knife', 'wrap', 'foil', 'icepack'];
      let totalUp = 0;
      // 最多循环 40 次，每次优先强化等级最低的装备
      for (let step = 0; step < 40; step++) {
        keys.sort((a, b) => eq[a] - eq[b]);
        const lowest = keys[0];
        const cost = FORMULAS.getEquipCost(eq[lowest]);
        if (salt >= cost) {
          salt -= cost;
          eq[lowest] += 1;
          totalUp++;
        } else break;
      }
      if (totalUp > 0) {
        SFX.levelUp();
        showToast(`一键强化成功！共提升 ${totalUp} 级`);
      } else {
        showToast('食盐不足以强化任何装备');
      }
      return { ...prev, salt, heroes: { ...prev.heroes, [heroId]: { ...h, equip: eq } } };
    });
  };

  // 开保鲜盒 (1x / 10x / All)
  const openBoxes = (boxId, count) => {
    const cfg = BOXES[boxId];
    const available = save.boxes[boxId] || 0;
    const actualCount = Math.min(count, available);
    if (actualCount <= 0) { showToast('保鲜盒数量不足'); return; }

    let totalSalt = 0;
    let totalWraps = 0;
    const shardMap = {};
    const baseSalt = FORMULAS.getEnemyRewardSalt(save.stage);

    for (let i = 0; i < actualCount; i++) {
      totalSalt += Math.floor(baseSalt * cfg.saltMult * (0.85 + Math.random() * 0.3));
      if (Math.random() < cfg.wrapChance) {
        totalWraps += cfg.wrapAmt[0] + Math.floor(Math.random() * (cfg.wrapAmt[1] - cfg.wrapAmt[0] + 1));
      }
      const r = Math.random();
      let rarity = 'purple';
      if (r < cfg.rarityWeights.red) rarity = 'red';
      else if (r < cfg.rarityWeights.red + cfg.rarityWeights.orange) rarity = 'orange';

      const pool = HEROES.filter(h => h.rarity === rarity);
      const picked = pool[Math.floor(Math.random() * pool.length)];
      const amt = cfg.shards[0] + Math.floor(Math.random() * (cfg.shards[1] - cfg.shards[0] + 1));
      shardMap[picked.id] = (shardMap[picked.id] || 0) + amt;
    }

    const addedPoints = actualCount * cfg.points;
    setSave(prev => {
      const nextHeroes = { ...prev.heroes };
      Object.entries(shardMap).forEach(([hid, amt]) => {
        const cur = nextHeroes[hid] || { unlocked: false, level: 1, stars: 1, shards: 0, breakthrough: 0, equip: defaultEquip() };
        nextHeroes[hid] = { ...cur, shards: cur.shards + amt };
      });
      return {
        ...prev,
        salt: prev.salt + totalSalt,
        wraps: prev.wraps + totalWraps,
        boxes: { ...prev.boxes, [boxId]: prev.boxes[boxId] - actualCount },
        boxMilestonePts: prev.boxMilestonePts + addedPoints,
        heroes: nextHeroes,
      };
    });

    SFX.boxOpen();
    setBoxResultModal({ boxName: cfg.name, count: actualCount, salt: totalSalt, wraps: totalWraps, shards: shardMap, pts: addedPoints });
  };

  // 领取开盒积分里程碑（50/150/300/500 循环）
  const claimMilestone = (m) => {
    if (save.boxMilestonePts < m.pts || save.boxMilestoneClaimed.includes(m.pts)) return;
    const saltGain = Math.floor(FORMULAS.getEnemyRewardSalt(save.stage) * m.saltMult);
    setSave(prev => {
      const nextClaimed = [...prev.boxMilestoneClaimed, m.pts];
      const allClaimed = BOX_MILESTONES.every(x => nextClaimed.includes(x.pts));
      return {
        ...prev,
        salt: prev.salt + saltGain,
        wraps: prev.wraps + m.wraps,
        boxes: {
          ...prev.boxes,
          vacuum: prev.boxes.vacuum + m.vacuum,
          gold: prev.boxes.gold + m.gold,
        },
        boxMilestonePts: allClaimed ? Math.max(0, prev.boxMilestonePts - 500) : prev.boxMilestonePts,
        boxMilestoneClaimed: allClaimed ? [] : nextClaimed,
      };
    });
    SFX.boxOpen();
    showToast(`已领取 ${m.label} 积分奖励！`);
  };

  // 发起每日 Boss 挑战
  const launchDailyBoss = () => {
    if (save.dailyBoss.attemptsLeft <= 0) { showToast('今日挑战次数已用完'); return; }
    setSave(prev => ({
      ...prev,
      dailyBoss: { ...prev.dailyBoss, attemptsLeft: prev.dailyBoss.attemptsLeft - 1 }
    }));
    startBattleMode('dailyBoss');
  };

  // 存档导入/导出/重置
  const exportSaveCode = () => {
    try {
      const b64 = btoa(unescape(encodeURIComponent(JSON.stringify({ ...save, lastActiveAt: Date.now() }))));
      navigator.clipboard?.writeText(b64).catch(() => {});
      setImportText(b64);
      showToast('Base64 存档码已复制');
    } catch (e) { showToast('导出失败'); }
  };

  const importSaveCode = () => {
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(importText.trim()))));
      const migrated = migrateSave(parsed);
      setSave(migrated);
      localStorage.setItem(SAVE_KEY, JSON.stringify(migrated));
      startBattleMode('main', migrated.stage);
      showToast('存档导入成功！');
      setImportText('');
      setShowSettingsModal(false);
    } catch (e) { showToast('无效的存档码'); }
  };

  const confirmReset = () => {
    const fresh = createInitialSave();
    setSave(fresh);
    localStorage.setItem(SAVE_KEY, JSON.stringify(fresh));
    startBattleMode('main', 1);
    setResetConfirm(false);
    setShowSettingsModal(false);
    showToast('已重置进度');
  };

  // 计算当前战场显示信息
  const stageInfo = FORMULAS.getStageInfo(save.stage);
  const hpPct = battleMode === 'dailyBoss' ? 100 : Math.max(0, Math.min(100, (battleUI.enemyHp / battleUI.enemyMaxHp) * 100));
  const eggNeedsBt = FORMULAS.needsBreakthrough(save.eggLevel, save.eggBreakthrough);
  const eggCost = eggNeedsBt ? FORMULAS.getBreakthroughCost(save.eggLevel) : FORMULAS.getUpgradeCost(save.eggLevel);

  const unlockedHeroes = HEROES.filter(h => save.heroes[h.id]?.unlocked);
  const activeEquipHeroId = save.heroes[selectedEquipHero]?.unlocked ? selectedEquipHero : (unlockedHeroes[0]?.id || 'withered_scallion');
  const activeEquipHeroSave = save.heroes[activeEquipHeroId];
  const activeEquipHeroCfg = HEROES.find(h => h.id === activeEquipHeroId);
  const activeEquipHeroStats = FORMULAS.getHeroStats(activeEquipHeroId, activeEquipHeroSave);

  return (
    <div
      className="min-h-[100dvh] w-full bg-slate-950 flex items-center justify-center sm:p-3 text-slate-100 overflow-hidden"
      style={{ touchAction: 'manipulation', userSelect: 'none', overscrollBehavior: 'none', WebkitUserSelect: 'none' }}
    >
      {/* 9:16 移动端竖屏主容器 */}
      <div className="relative w-full h-[100dvh] sm:h-[94vh] sm:max-h-[880px] sm:max-w-[430px] bg-slate-900 sm:rounded-[32px] sm:border-4 sm:border-sky-900/80 shadow-2xl flex flex-col overflow-hidden">

        <style>{`
          @keyframes floatUp {
            0% { opacity: 1; transform: translate(-50%, 0) scale(0.9); }
            25% { opacity: 1; transform: translate(-50%, -18px) scale(1.15); }
            100% { opacity: 0; transform: translate(-50%, -48px) scale(0.95); }
          }
          @keyframes hitShake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-7px) rotate(-4deg); }
            75% { transform: translateX(7px) rotate(4deg); }
          }
          @keyframes arenaShake {
            0%, 100% { transform: translate(0, 0); }
            33% { transform: translate(-3px, 2px); }
            66% { transform: translate(3px, -2px); }
          }
          .animate-float { animation: floatUp 0.75s ease-out forwards; }
          .animate-float-ult { animation: floatUp 1.1s ease-out forwards; }
          .animate-hit { animation: hitShake 0.11s ease-in-out; filter: brightness(2); }
          .animate-arena-shake { animation: arenaShake 0.14s ease-in-out; }
        `}</style>

        {/* ================= 1. 顶部 HUD ================= */}
        <header className="px-3 pt-2.5 pb-2 bg-slate-950/95 border-b border-sky-900/50 flex items-center justify-between gap-2 shrink-0 z-20">
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className={`text-xs font-black truncate ${stageInfo.zone.accent}`}>{stageInfo.zone.name}</span>
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-sky-950 border border-sky-700/50 text-sky-200">
                {stageInfo.zoneIdx + 1}-{stageInfo.subStage}
              </span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-amber-400 font-black mt-0.5">
              <Swords className="w-3 h-3" />
              <span>战力 {formatNum(totalPower)}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-full border border-slate-700 text-xs font-bold">
              <span>🧂</span><span>{formatNum(save.salt)}</span>
            </div>
            <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-full border border-slate-700 text-xs font-bold">
              <span>🎞️</span><span>{formatNum(save.wraps)}</span>
            </div>
            <button
              onClick={() => setSave(p => ({ ...p, soundEnabled: !p.soundEnabled }))}
              className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 active:scale-90 text-slate-300"
            >
              {save.soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-sky-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
            </button>
            <button
              onClick={() => setShowSettingsModal(true)}
              className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 active:scale-90 text-slate-300"
            >
              <Settings className="w-3.5 h-3.5 text-slate-200" />
            </button>
          </div>
        </header>

        {/* ================= 2. 上半屏：核心挂机战场 (~39%) ================= */}
        <section
          onClick={handleStageTap}
          className={`relative h-[39%] shrink-0 bg-gradient-to-b ${
            battleMode === 'dailyBoss'
              ? 'from-indigo-950 via-purple-950 to-slate-950'
              : battleMode === 'tower'
              ? 'from-fuchsia-950 via-slate-900 to-slate-950'
              : stageInfo.zone.bg
          } flex flex-col justify-between p-2.5 cursor-pointer overflow-hidden select-none ${battleUI.screenShake ? 'animate-arena-shake' : ''}`}
        >
          {/* 微波炉加热暖橙色边框光效 */}
          {battleUI.microwaveActive > 0 && (
            <div className="absolute inset-0 bg-orange-500/20 border-4 border-orange-400/80 pointer-events-none animate-pulse z-10" />
          )}

          {/* 顶部光环 & 模式横幅 */}
          <div className="flex items-center justify-between gap-1 z-20 pointer-events-none">
            <div className={`text-[10px] px-2 py-0.5 rounded-full border font-bold truncate ${
              platterBonus.active ? 'bg-amber-500/20 border-amber-400/60 text-amber-200' : 'bg-slate-950/60 border-slate-700 text-slate-400'
            }`}>
              🍱 {platterBonus.label}
            </div>

            {battleMode !== 'main' ? (
              <button
                onClick={(e) => { e.stopPropagation(); startBattleMode('main'); }}
                className="pointer-events-auto px-2 py-0.5 rounded-full bg-slate-900/90 border border-sky-400/60 text-sky-200 text-[10px] font-black flex items-center gap-1 active:scale-95"
              >
                <ArrowLeft className="w-3 h-3" /> 返回主线
              </button>
            ) : save.bossFailed && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const bossStage = Math.ceil(save.stage / 10) * 10;
                  setSave(p => ({ ...p, stage: bossStage, bossFailed: false }));
                  startBattleMode('main', bossStage);
                }}
                className="pointer-events-auto px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black shadow flex items-center gap-1 animate-bounce"
              >
                <Crown className="w-3 h-3" /> 挑战 Boss
              </button>
            )}
          </div>

          {/* 敌人区域 */}
          <div className="flex flex-col items-center justify-center my-auto z-20 relative">
            {/* 计时器 / 模式标题 */}
            {(battleMode !== 'main' || (stageInfo.isBoss && !save.bossFailed)) && (
              <div className="mb-1 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-950/90 border border-red-500/80 text-red-200 text-[11px] font-black">
                <Clock className="w-3 h-3" />
                <span>
                  {battleMode === 'dailyBoss'
                    ? `深夜饿死鬼 · ${battleUI.timer.toFixed(1)}s`
                    : battleMode === 'tower'
                    ? `大扫除 第${save.towerFloor}层 · ${battleUI.timer.toFixed(1)}s`
                    : `BOSS 倒计时 ${battleUI.timer.toFixed(1)}s`}
                </span>
              </div>
            )}

            {/* 敌人名称 + Debuff */}
            <div className="flex items-center gap-1 mb-1">
              <span className="text-xs font-black text-white drop-shadow">
                {battleMode === 'dailyBoss'
                  ? '👻 深夜饿死鬼 (累计伤害模式)'
                  : battleMode === 'tower'
                  ? `🧹 过期杂物 第${save.towerFloor}层`
                  : `${stageInfo.isBoss ? '👑 ' : ''}${stageInfo.name}`}
              </span>
              {battleUI.debuffs.burn > 0 && <span className="text-[9px] bg-red-600 px-1 rounded">🔥</span>}
              {battleUI.debuffs.poison > 0 && <span className="text-[9px] bg-lime-600 px-1 rounded">☠️</span>}
              {battleUI.debuffs.defDown > 0 && <span className="text-[9px] bg-sky-600 px-1 rounded">💧</span>}
              {battleUI.debuffs.stun > 0 && <span className="text-[9px] bg-purple-600 px-1 rounded">💫</span>}
            </div>

            {/* 血条或累计伤害条 */}
            {battleMode === 'dailyBoss' ? (
              <div className="px-3 py-1 rounded-full bg-purple-950/90 border border-purple-400 text-amber-300 text-xs font-black mb-1.5">
                累计伤害: {formatNum(battleUI.dailyDamage)}
              </div>
            ) : (
              <div className="w-52 h-3.5 bg-slate-950/90 rounded-full border border-slate-700 overflow-hidden relative mb-1.5">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 to-amber-500 transition-all duration-100"
                  style={{ width: `${hpPct}%` }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[9px] font-black text-white drop-shadow">
                  {formatNum(battleUI.enemyHp)} / {formatNum(battleUI.enemyMaxHp)}
                </span>
              </div>
            )}

            {/* 敌人形象 */}
            <div className={`transition-transform ${battleUI.enemyHit ? 'animate-hit' : ''}`}>
              <EnemyAvatar
                mode={battleMode}
                zoneIdx={battleMode === 'tower' ? save.towerFloor : stageInfo.zoneIdx}
                isBoss={battleMode === 'dailyBoss' || stageInfo.isBoss || (battleMode === 'tower' && save.towerFloor % 10 === 0)}
                size={battleMode === 'dailyBoss' ? 86 : 70}
              />
            </div>

            {/* 飘字层 */}
            <div className="absolute inset-0 pointer-events-none overflow-visible">
              {floaters.map(f => (
                <div
                  key={f.id}
                  style={{ left: `${f.x}%`, top: `${f.y}%` }}
                  className={`absolute font-black whitespace-nowrap drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)] ${
                    f.type === 'ult'
                      ? 'animate-float-ult text-xs text-amber-300 bg-slate-950/85 px-2 py-0.5 rounded-full border border-amber-400/60'
                      : f.type === 'crit'
                      ? 'animate-float text-base text-amber-300'
                      : f.type === 'poison' || f.type === 'heal'
                      ? 'animate-float text-xs text-emerald-400'
                      : f.type === 'dot'
                      ? 'animate-float text-xs text-orange-400'
                      : f.type === 'box'
                      ? 'animate-float text-xs text-sky-300'
                      : 'animate-float text-xs text-white'
                  }`}
                >
                  {f.text}
                </div>
              ))}
            </div>
          </div>

          {/* 底部我方小队 + 主角鸡蛋 + 微波炉按钮 */}
          <div className="flex items-end justify-between gap-1.5 z-20">
            <div className="flex flex-col items-center">
              <div className={`transition-transform duration-100 ${battleUI.eggBounce ? '-translate-y-4 scale-110' : ''}`}>
                <HeroAvatar id="egg" size={42} />
              </div>
              <span className="text-[9px] font-bold bg-amber-500/20 text-amber-200 px-1 rounded border border-amber-400/40">
                狂点砸蛋
              </span>
            </div>

            <div className="flex items-center gap-1 flex-1 justify-center">
              {save.team.map(hid => {
                const cfg = HEROES.find(h => h.id === hid);
                const st = battleUI.heroStates[hid] || { hp: 100, maxHp: 100, energy: 0, alive: true, berserked: false };
                const rStyle = RARITY_STYLES[cfg.rarity];
                const isLunging = battleUI.lungingHero === hid;
                return (
                  <div key={hid} className={`flex flex-col items-center transition-transform duration-100 ${isLunging ? '-translate-y-2.5' : ''} ${!st.alive ? 'opacity-35 grayscale' : ''}`}>
                    <div className={`relative w-9 h-9 rounded-lg border-2 ${st.berserked ? 'border-orange-400 shadow-orange-500/60 shadow-md' : rStyle.border} bg-slate-900/90 flex items-center justify-center overflow-hidden`}>
                      <HeroAvatar id={hid} size={32} />
                    </div>
                    {/* 血条 */}
                    <div className="w-9 h-1 bg-slate-950 rounded-full mt-0.5 overflow-hidden">
                      <div className="h-full bg-emerald-400" style={{ width: `${Math.max(0, (st.hp / st.maxHp) * 100)}%` }} />
                    </div>
                    {/* 怒气条 */}
                    <div className="w-9 h-1 bg-slate-950 rounded-full mt-0.5 overflow-hidden">
                      <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, st.energy)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              onClick={(e) => { e.stopPropagation(); activateMicrowave(); }}
              disabled={battleUI.microwaveEnergy < 100 && battleUI.microwaveActive <= 0}
              className={`w-13 h-13 px-2 py-1.5 rounded-2xl border-2 flex flex-col items-center justify-center transition active:scale-95 shrink-0 ${
                battleUI.microwaveActive > 0
                  ? 'bg-orange-600 border-yellow-300 text-white animate-pulse shadow-lg shadow-orange-500/50'
                  : battleUI.microwaveEnergy >= 100
                  ? 'bg-gradient-to-br from-orange-500 to-red-600 border-amber-300 text-white shadow-lg shadow-orange-600/40'
                  : 'bg-slate-800/90 border-slate-700 text-slate-400'
              }`}
            >
              <Flame className="w-4 h-4" />
              <span className="text-[9px] font-black leading-tight mt-0.5">
                {battleUI.microwaveActive > 0
                  ? `${battleUI.microwaveActive.toFixed(0)}s`
                  : battleUI.microwaveEnergy >= 100
                  ? '微波炉!'
                  : `${Math.floor(battleUI.microwaveEnergy)}%`}
              </span>
            </button>
          </div>
        </section>

        {/* ================= 3. 下半屏：4 大功能面板 ================= */}
        <main className="flex-1 bg-slate-900 overflow-y-auto p-3 space-y-2.5">

          {/* ---------- TAB 1: 食材与布阵 ---------- */}
          {activeTab === 'heroes' && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-sky-300">已上阵 {save.team.length}/5</span>
                <button
                  onClick={autoBestTeam}
                  className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 active:scale-95 text-[11px] font-black flex items-center gap-1 shadow"
                >
                  <Sparkles className="w-3 h-3" /> 一键最优布阵
                </button>
              </div>

              {/* 主角临期鸡蛋 */}
              <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-950/60 to-slate-800/90 border border-amber-500/40 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-11 h-11 rounded-xl bg-slate-900 border-2 border-amber-400 flex items-center justify-center shrink-0">
                    <HeroAvatar id="egg" size={38} />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-black text-xs text-amber-200">临期鸡蛋 (主角)</span>
                      <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 rounded font-bold">Lv.{save.eggLevel}</span>
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5">
                      点击伤害: <span className="text-amber-400 font-bold">{formatNum(FORMULAS.getEggAtk(save.eggLevel, save.eggBreakthrough))}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => upgradeEgg(1)}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-black active:scale-95 ${
                      eggNeedsBt ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    <div>{eggNeedsBt ? '突破' : '升级'}</div>
                    <div className="text-[9px]">{eggNeedsBt ? `🎞️${eggCost}` : `🧂${formatNum(eggCost)}`}</div>
                  </button>
                  {!eggNeedsBt && (
                    <button onClick={() => upgradeEgg(10)} className="px-2 py-2.5 rounded-lg bg-slate-700 text-amber-300 text-[11px] font-black active:scale-95">
                      +10
                    </button>
                  )}
                </div>
              </div>

              {/* 7 名核心食材 */}
              <div className="space-y-2 pb-2">
                {HEROES.map(cfg => {
                  const h = save.heroes[cfg.id] || { unlocked: false, level: 1, stars: 1, shards: 0, breakthrough: 0, equip: defaultEquip() };
                  const inTeam = save.team.includes(cfg.id);
                  const rStyle = RARITY_STYLES[cfg.rarity];
                  const fStyle = FACTIONS[cfg.faction];
                  const needBt = h.unlocked && FORMULAS.needsBreakthrough(h.level, h.breakthrough);
                  const upCost = needBt ? FORMULAS.getBreakthroughCost(h.level) : FORMULAS.getUpgradeCost(h.level);
                  const shardNeed = h.unlocked ? FORMULAS.getStarUpShards(h.stars) : cfg.unlockShards;
                  const canShard = h.shards >= shardNeed;

                  return (
                    <div key={cfg.id} className={`p-2.5 rounded-xl bg-gradient-to-r ${rStyle.bg} border ${h.unlocked ? rStyle.border : 'border-slate-700/80 opacity-85'} space-y-1.5`}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className={`relative w-11 h-11 rounded-xl bg-slate-950/80 border-2 ${rStyle.border} flex items-center justify-center shrink-0`}>
                            <HeroAvatar id={cfg.id} size={38} className={h.unlocked ? '' : 'grayscale opacity-50'} />
                            {!h.unlocked && <Lock className="w-4 h-4 text-slate-300 absolute" />}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1 flex-wrap">
                              <span className={`text-[9px] px-1 rounded font-black ${rStyle.badge}`}>{rStyle.label}</span>
                              <span className="font-black text-xs text-white truncate">{cfg.name}</span>
                              {h.unlocked && <span className="text-[10px] text-amber-300 font-bold">Lv.{h.level}</span>}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5 text-[10px]">
                              <span className={`px-1 rounded border ${fStyle.bg} ${fStyle.color}`}>{fStyle.name}</span>
                              <span className="text-slate-300">{cfg.role}</span>
                              {h.unlocked && (
                                <span className="text-amber-400 flex items-center"><Star className="w-2.5 h-2.5 fill-amber-400 mr-0.5" />{h.stars}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {h.unlocked ? (
                            <>
                              <button
                                onClick={() => toggleDeploy(cfg.id)}
                                className={`px-2 py-1.5 rounded-lg text-[11px] font-black active:scale-95 ${inTeam ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300 border border-slate-600'}`}
                              >
                                {inTeam ? '下阵' : '上阵'}
                              </button>
                              <button
                                onClick={() => upgradeHero(cfg.id, 1)}
                                className={`px-2 py-1 rounded-lg text-[11px] font-black active:scale-95 ${needBt ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'}`}
                              >
                                <div>{needBt ? '突破' : '升级'}</div>
                                <div className="text-[9px]">{needBt ? `🎞️${upCost}` : `🧂${formatNum(upCost)}`}</div>
                              </button>
                              {!needBt && (
                                <button onClick={() => upgradeHero(cfg.id, 10)} className="px-1.5 py-2 rounded-lg bg-slate-800 text-amber-300 text-[10px] font-black active:scale-95">
                                  +10
                                </button>
                              )}
                            </>
                          ) : (
                            <button
                              onClick={() => starUpOrUnlockHero(cfg.id)}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-black active:scale-95 ${canShard ? 'bg-emerald-500 text-slate-950 animate-pulse' : 'bg-slate-800 text-slate-400'}`}
                            >
                              解锁 ({h.shards}/{shardNeed})
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[10px] bg-slate-950/55 px-2 py-1 rounded-lg">
                        <span className="text-slate-300 truncate"><strong className={rStyle.text}>【{cfg.ultName}】</strong>{cfg.ultDesc}</span>
                        {h.unlocked && (
                          <button
                            onClick={() => starUpOrUnlockHero(cfg.id)}
                            className={`shrink-0 px-1.5 py-0.5 rounded font-bold ${canShard ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-400'}`}
                          >
                            升星 {h.shards}/{shardNeed}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* ---------- TAB 2: 装备四件套 (Phase 2 NEW) ---------- */}
          {activeTab === 'equip' && (
            <div className="space-y-3 pb-2">
              {/* 顶部横向英雄选择器 */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {unlockedHeroes.map(cfg => {
                  const active = cfg.id === activeEquipHeroId;
                  const rStyle = RARITY_STYLES[cfg.rarity];
                  return (
                    <button
                      key={cfg.id}
                      onClick={() => setSelectedEquipHero(cfg.id)}
                      className={`shrink-0 flex flex-col items-center p-1.5 rounded-xl border-2 transition ${
                        active ? `${rStyle.border} bg-slate-800 scale-105` : 'border-slate-700 bg-slate-900/60 opacity-70'
                      }`}
                    >
                      <HeroAvatar id={cfg.id} size={36} />
                      <span className="text-[10px] font-bold mt-0.5 max-w-[56px] truncate">{cfg.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* 选中英雄面板 + 一键强化 */}
              {activeEquipHeroCfg && activeEquipHeroSave && (
                <>
                  <div className="p-3 rounded-xl bg-slate-800/80 border border-sky-800/50 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-black text-sm text-white">{activeEquipHeroCfg.name}</div>
                      <div className="flex items-center gap-2.5 text-[11px] text-slate-300 mt-1">
                        <span>攻 <strong className="text-red-300">{formatNum(activeEquipHeroStats.atk)}</strong></span>
                        <span>血 <strong className="text-emerald-300">{formatNum(activeEquipHeroStats.hp)}</strong></span>
                        <span>防 <strong className="text-sky-300">{formatNum(activeEquipHeroStats.def)}</strong></span>
                        <span>暴 <strong className="text-amber-300">{Math.round(activeEquipHeroStats.crit * 100)}%</strong></span>
                      </div>
                    </div>
                    <button
                      onClick={() => upgradeAllEquipEvenly(activeEquipHeroId)}
                      className="px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-xs active:scale-95 shadow-lg shrink-0"
                    >
                      ⚡ 一键强化
                    </button>
                  </div>

                  {/* 4 件装备卡片 */}
                  <div className="grid grid-cols-1 gap-2">
                    {EQUIP_SLOTS.map(slot => {
                      const lv = activeEquipHeroSave.equip?.[slot.id] || 0;
                      const cost = FORMULAS.getEquipCost(lv);
                      const eqBonus = FORMULAS.getEquipBonus(activeEquipHeroSave.equip);
                      const statVal = slot.id === 'knife' ? `+${formatNum(eqBonus.atk)}`
                        : slot.id === 'wrap' ? `+${formatNum(eqBonus.hp)}`
                        : slot.id === 'foil' ? `+${formatNum(eqBonus.def)}`
                        : `+${Math.round(eqBonus.crit * 100)}%暴 / +${Math.round(eqBonus.spd * 100)}%速`;

                      return (
                        <div key={slot.id} className={`p-2.5 rounded-xl bg-slate-800/70 border ${slot.border} flex items-center justify-between gap-2`}>
                          <div className="flex items-center gap-2.5">
                            <div className="w-11 h-11 rounded-xl bg-slate-950/80 border border-slate-700 flex items-center justify-center text-2xl">
                              {slot.icon}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-black text-sm text-white">{slot.name}</span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 font-bold">Lv.{lv}</span>
                              </div>
                              <div className={`text-xs font-bold mt-0.5 ${slot.color}`}>
                                {slot.statLabel} {statVal}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => upgradeEquipSlot(activeEquipHeroId, slot.id, 1)}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black active:scale-95"
                            >
                              <div>+1</div>
                              <div className="text-[9px]">🧂{formatNum(cost)}</div>
                            </button>
                            <button
                              onClick={() => upgradeEquipSlot(activeEquipHeroId, slot.id, 10)}
                              className="px-2 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-amber-300 text-xs font-black active:scale-95"
                            >
                              +10
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ---------- TAB 3: 保鲜盒与循环积分条 (Phase 2 Enhanced) ---------- */}
          {activeTab === 'boxes' && (
            <div className="space-y-3 pb-2">
              {/* 50 / 150 / 300 / 500 积分循环进度条 */}
              <div className="p-3 rounded-xl bg-slate-800/90 border border-sky-800/60 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-amber-300 flex items-center gap-1"><Award className="w-4 h-4" /> 开盒积分循环奖励</span>
                  <span className="text-sky-300">{save.boxMilestonePts} / 500 分</span>
                </div>
                <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-700">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 via-amber-400 to-yellow-300 transition-all duration-300"
                    style={{ width: `${Math.min(100, (save.boxMilestonePts / 500) * 100)}%` }}
                  />
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {BOX_MILESTONES.map(m => {
                    const claimed = save.boxMilestoneClaimed.includes(m.pts);
                    const canClaim = !claimed && save.boxMilestonePts >= m.pts;
                    return (
                      <button
                        key={m.pts}
                        onClick={() => claimMilestone(m)}
                        disabled={!canClaim}
                        className={`p-1.5 rounded-lg border text-center transition ${
                          claimed
                            ? 'bg-slate-900/60 border-slate-700 text-slate-500'
                            : canClaim
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200 animate-pulse active:scale-95'
                            : 'bg-slate-900/80 border-slate-700 text-slate-400'
                        }`}
                      >
                        <div className="text-[10px] font-black">{claimed ? '已领' : m.label}</div>
                        <div className="text-[9px] truncate mt-0.5">{m.rewardText.split(' ')[0]}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4 种保鲜盒 */}
              <div className="space-y-2">
                {Object.values(BOXES).map(box => {
                  const qty = save.boxes[box.id] || 0;
                  return (
                    <div key={box.id} className={`p-3 rounded-xl bg-gradient-to-r ${box.color} border ${box.border} flex items-center justify-between shadow`}>
                      <div className="flex items-center gap-2.5">
                        <div className="w-11 h-11 rounded-xl bg-slate-950/40 flex items-center justify-center text-2xl border border-white/20">📦</div>
                        <div>
                          <div className="font-black text-sm text-white flex items-center gap-1.5">
                            <span>{box.name}</span>
                            <span className="text-xs px-1.5 py-0.5 rounded bg-slate-950/60 text-amber-300">x{qty}</span>
                          </div>
                          <div className="text-[10px] text-white/85 mt-0.5">
                            +{box.points}积分 · 红将率 {Math.round(box.rarityWeights.red * 100)}%
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => openBoxes(box.id, 1)} disabled={qty < 1} className="px-2.5 py-2 rounded-lg bg-white text-slate-950 font-black text-xs active:scale-95 disabled:opacity-40">
                          开1个
                        </button>
                        <button onClick={() => openBoxes(box.id, 10)} disabled={qty < 1} className="px-2.5 py-2 rounded-lg bg-amber-300 text-slate-950 font-black text-xs active:scale-95 disabled:opacity-40">
                          {qty > 10 ? '十连' : '全开'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ---------- TAB 4: 副本 (Phase 2 NEW: 爬塔 + 每日 Boss) ---------- */}
          {activeTab === 'dungeons' && (
            <div className="space-y-3 pb-2">
              {/* 1. 主人的大扫除 (无尽爬塔) */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-fuchsia-950/80 to-slate-800/90 border border-fuchsia-500/50 space-y-2.5 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="w-5 h-5 text-fuchsia-300" />
                    <div>
                      <h3 className="font-black text-sm text-white">主人的大扫除 (无尽爬塔)</h3>
                      <p className="text-[11px] text-fuchsia-200/80">每层掉食盐+保鲜膜，每 10 层送真空保鲜盒！</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-fuchsia-600 text-white text-xs font-black">
                    第 {save.towerFloor} 层
                  </span>
                </div>

                <div className="flex items-center justify-between bg-slate-950/50 px-2.5 py-2 rounded-xl text-xs">
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-200">
                    <input
                      type="checkbox"
                      checked={save.autoTower}
                      onChange={e => setSave(p => ({ ...p, autoTower: e.target.checked }))}
                      className="accent-fuchsia-500 w-4 h-4"
                    />
                    自动连爬下一层
                  </label>
                  <span className="text-[11px] text-amber-300 font-bold">
                    下个真空盒: 第 {Math.ceil(save.towerFloor / 10) * 10} 层
                  </span>
                </div>

                <button
                  onClick={() => startBattleMode('tower', save.towerFloor)}
                  disabled={battleMode === 'tower'}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white font-black text-sm active:scale-95 disabled:opacity-50 shadow"
                >
                  {battleMode === 'tower' ? '正在挑战大扫除...' : `挑战第 ${save.towerFloor} 层`}
                </button>
              </div>

              {/* 2. 深夜饿死鬼 (每日 Boss 30s DPS 竞速) */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-950/90 to-slate-800/90 border border-indigo-400/50 space-y-2.5 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Ghost className="w-5 h-5 text-indigo-300" />
                    <div>
                      <h3 className="font-black text-sm text-white">深夜饿死鬼 (每日 Boss)</h3>
                      <p className="text-[11px] text-indigo-200/80">30秒极限输出竞速，按总伤害领阶梯大奖！</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-xs font-black">
                    次数 {save.dailyBoss.attemptsLeft}/3
                  </span>
                </div>

                <div className="flex items-center justify-between bg-slate-950/50 px-2.5 py-2 rounded-xl text-xs">
                  <span className="text-slate-300">历史最高伤害: <strong className="text-amber-300">{formatNum(save.dailyBoss.bestDamage)}</strong></span>
                  <button
                    onClick={() => {
                      setSave(p => ({ ...p, dailyBoss: { ...p.dailyBoss, attemptsLeft: 3 } }));
                      showToast('已刷新测试挑战次数 (3/3)');
                    }}
                    className="text-[10px] px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-sky-300 font-bold active:scale-95"
                  >
                    刷新测试次数
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  {DAILY_BOSS_TIERS.map(t => (
                    <div key={t.dmg} className="bg-slate-950/50 px-2 py-1 rounded-lg border border-slate-700/80 flex justify-between">
                      <span className="text-slate-300">{formatNum(t.dmg)}伤</span>
                      <span className="text-amber-300 font-bold">{t.gold > 0 ? '🏆黄金盒' : t.vacuum > 0 ? `📦真空x${t.vacuum}` : `🎞️x${t.wraps}`}</span>
                    </div>
                  ))}
                </div>

                <button
                  onClick={launchDailyBoss}
                  disabled={battleMode === 'dailyBoss' || save.dailyBoss.attemptsLeft <= 0}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white font-black text-sm active:scale-95 disabled:opacity-50 shadow"
                >
                  {battleMode === 'dailyBoss' ? '正在激战深夜饿死鬼...' : '开始 30秒 挑战'}
                </button>
              </div>
            </div>
          )}
        </main>

        {/* ================= 4. 底部 4 大导航栏 ================= */}
        <nav className="grid grid-cols-4 bg-slate-950 border-t border-sky-900/50 shrink-0 pb-[env(safe-area-inset-bottom)]">
          {[
            { id: 'heroes', label: '食材', icon: Swords },
            { id: 'equip', label: '装备', icon: Wrench },
            { id: 'boxes', label: '保鲜盒', icon: Package, badge: Object.values(save.boxes).reduce((a, b) => a + b, 0) },
            { id: 'dungeons', label: '副本', icon: Layers, dot: save.dailyBoss.attemptsLeft > 0 },
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-2.5 flex flex-col items-center justify-center gap-0.5 transition ${
                  active ? 'text-amber-400 bg-slate-900/80' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-black">{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="absolute top-1 right-3 min-w-[16px] h-[16px] px-1 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center">
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
                {tab.dot && (
                  <span className="absolute top-1.5 right-5 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                )}
              </button>
            );
          })}
        </nav>

        {/* ================= 弹窗 1：开保鲜盒结果 ================= */}
        {boxResultModal && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-xs bg-slate-900 border-2 border-amber-400 rounded-2xl p-4 space-y-3 shadow-2xl">
              <div className="text-center">
                <div className="text-base font-black text-amber-300">🎉 {boxResultModal.boxName} x{boxResultModal.count}</div>
                <div className="text-xs text-sky-300 font-bold mt-0.5">获得开盒积分 +{boxResultModal.pts}</div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <div className="bg-slate-800 p-2 rounded-lg text-center">🧂 食盐 +{formatNum(boxResultModal.salt)}</div>
                <div className="bg-slate-800 p-2 rounded-lg text-center">🎞️ 保鲜膜 +{boxResultModal.wraps}</div>
              </div>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {Object.entries(boxResultModal.shards).map(([hid, amt]) => {
                  const cfg = HEROES.find(h => h.id === hid);
                  const rStyle = RARITY_STYLES[cfg.rarity];
                  return (
                    <div key={hid} className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-800 border ${rStyle.border}`}>
                      <div className="flex items-center gap-2">
                        <HeroAvatar id={hid} size={26} />
                        <span className={`text-xs font-black ${rStyle.text}`}>{cfg.name}</span>
                      </div>
                      <span className="text-xs font-black text-white">碎片 +{amt}</span>
                    </div>
                  );
                })}
              </div>
              <button onClick={() => setBoxResultModal(null)} className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black text-sm active:scale-95">
                收下战利品
              </button>
            </div>
          </div>
        )}

        {/* ================= 弹窗 2：每日 Boss 结算 ================= */}
        {dailyResultModal && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-xs bg-slate-900 border-2 border-indigo-400 rounded-2xl p-4 space-y-3 text-center shadow-2xl">
              <div className="text-lg font-black text-indigo-300">👻 深夜饿死鬼结算</div>
              <div className="bg-slate-950/80 p-3 rounded-xl border border-indigo-500/40">
                <div className="text-xs text-slate-400">30秒累计伤害</div>
                <div className="text-2xl font-black text-amber-300 mt-0.5">{formatNum(dailyResultModal.damage)}</div>
                <div className="text-xs text-emerald-300 font-bold mt-1">达成评级：【{dailyResultModal.tierLabel}】</div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <div className="bg-slate-800 p-2 rounded-lg">🧂 +{formatNum(dailyResultModal.salt)}</div>
                <div className="bg-slate-800 p-2 rounded-lg">🎞️ +{dailyResultModal.wraps}</div>
                {dailyResultModal.vacuum > 0 && <div className="bg-purple-900/60 p-2 rounded-lg">📦 真空盒 +{dailyResultModal.vacuum}</div>}
                {dailyResultModal.gold > 0 && <div className="bg-amber-900/60 p-2 rounded-lg">🏆 黄金盒 +{dailyResultModal.gold}</div>}
              </div>
              <button onClick={() => setDailyResultModal(null)} className="w-full py-2.5 rounded-xl bg-indigo-500 text-white font-black text-sm active:scale-95">
                领取奖励
              </button>
            </div>
          </div>
        )}

        {/* ================= 弹窗 3：离线挂机收益 ================= */}
        {offlineModal && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-xs bg-slate-900 border-2 border-sky-400 rounded-2xl p-4 space-y-3 text-center shadow-2xl">
              <div className="text-lg font-black text-sky-300">🌙 离线挂机收益</div>
              <p className="text-xs text-slate-300">
                离开了 <span className="text-amber-300 font-bold">{Math.floor(offlineModal.seconds / 60)} 分钟</span>（上限 8 小时），食材小队为你搜刮了：
              </p>
              <div className="grid grid-cols-2 gap-2 text-sm font-black">
                <div className="bg-slate-800 p-2.5 rounded-xl">🧂 +{formatNum(offlineModal.salt)}</div>
                <div className="bg-slate-800 p-2.5 rounded-xl">📦 塑料盒 +{offlineModal.boxes}</div>
              </div>
              <button
                onClick={() => {
                  setSave(p => ({ ...p, salt: p.salt + offlineModal.salt, boxes: { ...p.boxes, plastic: p.boxes.plastic + offlineModal.boxes } }));
                  setOfflineModal(null);
                  SFX.boxOpen();
                }}
                className="w-full py-2.5 rounded-xl bg-sky-500 text-slate-950 font-black text-sm active:scale-95"
              >
                一键领取
              </button>
            </div>
          </div>
        )}

        {/* ================= 弹窗 4：存档设置 ================= */}
        {showSettingsModal && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-xs bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="font-black text-sm text-sky-300">⚙️ 存档与设置 (Save v{save.saveVersion})</span>
                <button onClick={() => setShowSettingsModal(false)} className="p-1 text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
              </div>
              <textarea
                value={importText}
                onChange={e => setImportText(e.target.value)}
                placeholder="粘贴 Base64 存档码导入，或点击下方导出..."
                className="w-full h-20 p-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-500"
              />
              <div className="grid grid-cols-2 gap-2">
                <button onClick={exportSaveCode} className="py-2 rounded-lg bg-sky-600 text-xs font-black flex items-center justify-center gap-1 active:scale-95">
                  <Copy className="w-3.5 h-3.5" /> 导出存档
                </button>
                <button onClick={importSaveCode} className="py-2 rounded-lg bg-emerald-600 text-xs font-black flex items-center justify-center gap-1 active:scale-95">
                  <Upload className="w-3.5 h-3.5" /> 导入存档
                </button>
              </div>
              <button
                onClick={() => setResetConfirm(true)}
                className="w-full py-2 rounded-lg bg-red-950/80 border border-red-700 text-red-300 text-xs font-black flex items-center justify-center gap-1 active:scale-95"
              >
                <Trash2 className="w-3.5 h-3.5" /> 重置所有进度
              </button>
            </div>
          </div>
        )}

        {/* ================= 弹窗 5：重置二次确认 ================= */}
        {resetConfirm && (
          <div className="absolute inset-0 bg-slate-950/90 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-xs bg-slate-900 border-2 border-red-500 rounded-2xl p-4 space-y-3 text-center">
              <AlertTriangle className="w-8 h-8 text-red-400 mx-auto" />
              <div className="font-black text-white">确定要重置所有游戏进度吗？</div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setResetConfirm(false)} className="py-2 rounded-xl bg-slate-700 text-xs font-black">取消</button>
                <button onClick={confirmReset} className="py-2 rounded-xl bg-red-600 text-xs font-black">确认重置</button>
              </div>
            </div>
          </div>
        )}

        {/* Toast 轻提示 */}
        {toastMsg && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-full bg-slate-950/95 border border-amber-400/60 text-amber-200 text-xs font-bold shadow-lg whitespace-nowrap">
            {toastMsg}
          </div>
        )}
      </div>
    </div>
  );
}