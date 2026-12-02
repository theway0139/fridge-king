// ============================================================================
// 角色彩色星阶、厨具 6 大品阶进化 & 四件套共鸣配置表（纯数据驱动）
// ============================================================================

// 1. 彩色星阶（每 5 星跨一大阶，赋予质变属性与开局初始怒气）
export const STAR_TIERS = [
  {
    id: 'bronze',
    minStars: 1,
    maxStars: 5,
    name: '黄星',
    icon: '★',
    badgeClass: 'bg-amber-500/20 border-amber-400/50 text-amber-300',
    atkBonus: 0,
    hpBonus: 0,
    critBonus: 0,
    startEnergy: 0,
    desc: '基础星阶',
  },
  {
    id: 'purple',
    minStars: 6,
    maxStars: 10,
    name: '紫星',
    icon: '★',
    badgeClass: 'bg-purple-500/25 border-purple-400/70 text-purple-200',
    atkBonus: 0,
    hpBonus: 0,
    critBonus: 0.05,
    startEnergy: 10,
    desc: '暴击+5% · 开局+10怒',
  },
  {
    id: 'orange',
    minStars: 11,
    maxStars: 15,
    name: '橙星',
    icon: '★',
    badgeClass: 'bg-orange-500/25 border-orange-400/75 text-orange-200',
    atkBonus: 0.1,
    hpBonus: 0,
    critBonus: 0.08,
    startEnergy: 20,
    desc: '攻+10% · 暴+8% · 开局+20怒',
  },
  {
    id: 'red',
    minStars: 16,
    maxStars: 20,
    name: '红星',
    icon: '★',
    badgeClass: 'bg-rose-600/30 border-rose-400/80 text-rose-200',
    atkBonus: 0.15,
    hpBonus: 0.15,
    critBonus: 0.12,
    startEnergy: 30,
    desc: '攻血+15% · 暴+12% · 开局+30怒',
  },
  {
    id: 'crown',
    minStars: 21,
    maxStars: Infinity,
    name: '皇冠',
    icon: '👑',
    badgeClass: 'bg-gradient-to-r from-amber-500/35 via-rose-500/35 to-purple-500/35 border-yellow-300 text-yellow-200',
    atkBonus: 0.25,
    hpBonus: 0.25,
    critBonus: 0.15,
    startEnergy: 50,
    desc: '攻血+25% · 暴+15% · 开局+50怒',
  },
];

// 2. 厨具 6 大品阶配置（25/50 自动进化；100/200/400 需消耗保鲜膜完成大进阶）
export const EQUIP_ASCEND_GATES = [
  { level: 100, requiredTier: 1, wrapCost: 8, targetTierName: '史诗·紫' },
  { level: 200, requiredTier: 2, wrapCost: 18, targetTierName: '传说·橙' },
  { level: 400, requiredTier: 3, wrapCost: 35, targetTierName: '神话·红' },
];

export const EQUIP_TIERS = [
  {
    id: 'common',
    tierIdx: 0,
    minLv: 0,
    label: '凡品',
    mult: 1.0,
    border: 'border-slate-600/80',
    badge: 'bg-slate-700 text-slate-200',
    glow: '',
    names: { knife: '塑料水果刀', wrap: '散装保鲜袋', foil: '皱巴锡纸', icepack: '化水冰袋' },
  },
  {
    id: 'good',
    tierIdx: 1,
    minLv: 25,
    label: '良品',
    mult: 1.15,
    border: 'border-emerald-500/60',
    badge: 'bg-emerald-600 text-white',
    glow: 'shadow-[0_0_10px_rgba(16,185,129,0.2)]',
    names: { knife: '不锈钢菜刀', wrap: '加厚保鲜膜', foil: '烧烤铝箔', icepack: '凝胶冰袋' },
  },
  {
    id: 'rare',
    tierIdx: 2,
    minLv: 50,
    label: '精良',
    mult: 1.35,
    border: 'border-sky-400/70',
    badge: 'bg-sky-600 text-white',
    glow: 'shadow-[0_0_12px_rgba(56,189,248,0.25)]',
    names: { knife: '斩骨大菜刀', wrap: '抗菌保鲜膜', foil: '航天隔热箔', icepack: '速冻蓝冰' },
  },
  {
    id: 'epic',
    tierIdx: 3,
    minLv: 100,
    ascendGateTier: 1,
    label: '史诗',
    mult: 1.65,
    border: 'border-purple-400/80',
    badge: 'bg-purple-600 text-white',
    glow: 'shadow-[0_0_14px_rgba(168,85,247,0.3)]',
    names: { knife: '主厨三德刀', wrap: '真空锁鲜膜', foil: '钛金隔温甲', icepack: '干冰制冷芯' },
  },
  {
    id: 'legendary',
    tierIdx: 4,
    minLv: 200,
    ascendGateTier: 2,
    label: '传说',
    mult: 2.1,
    border: 'border-amber-400/85',
    badge: 'bg-amber-500 text-slate-950',
    glow: 'shadow-[0_0_16px_rgba(245,158,11,0.35)]',
    names: { knife: '德国双立人', wrap: '纳米保鲜盾', foil: '极地反光甲', icepack: '液氮速冷盒' },
  },
  {
    id: 'mythic',
    tierIdx: 5,
    minLv: 400,
    ascendGateTier: 3,
    label: '神话',
    mult: 2.8,
    border: 'border-rose-500/90',
    badge: 'bg-gradient-to-r from-rose-600 to-amber-500 text-white',
    glow: 'shadow-[0_0_18px_rgba(244,63,94,0.45)]',
    names: { knife: '冰箱王屠龙刀', wrap: '时空冻龄膜', foil: '绝对零度甲', icepack: '永恒冰核' },
  },
];

// 3. 四件套「厨具共鸣」套装光环（四件装备全部达到阈值自动激活）
export const EQUIP_RESONANCE_TIERS = [
  {
    minLv: 25,
    name: '厨房入门套装',
    atkHpPct: 0.06,
    critDmg: 0,
    startEnergy: 0,
    desc: '全属性攻血 +6%',
    badgeClass: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200',
  },
  {
    minLv: 50,
    name: '冷链精良套装',
    atkHpPct: 0.12,
    critDmg: 0.05,
    startEnergy: 0,
    desc: '攻血 +12% · 暴伤 +5%',
    badgeClass: 'bg-sky-500/20 border-sky-400/60 text-sky-200',
  },
  {
    minLv: 100,
    name: '主厨史诗套装',
    atkHpPct: 0.25,
    critDmg: 0.12,
    startEnergy: 10,
    desc: '攻血 +25% · 暴伤 +12% · 开局+10怒',
    badgeClass: 'bg-purple-500/25 border-purple-400/70 text-purple-200',
  },
  {
    minLv: 200,
    name: '米其林传说套装',
    atkHpPct: 0.45,
    critDmg: 0.22,
    startEnergy: 20,
    desc: '攻血 +45% · 暴伤 +22% · 开局+20怒',
    badgeClass: 'bg-amber-500/25 border-amber-400/80 text-amber-200',
  },
  {
    minLv: 400,
    name: '冰箱之王神话套装',
    atkHpPct: 0.75,
    critDmg: 0.35,
    startEnergy: 35,
    desc: '攻血 +75% · 暴伤 +35% · 开局+35怒',
    badgeClass: 'bg-rose-600/30 border-rose-400/90 text-rose-100',
  },
];

// 4. 厨具精炼洗炼词条系统（Lv.50 / 史诗Lv.100 / 传说Lv.200 分别解锁 1/2/3 号词条槽）
export const EQUIP_REFINE_UNLOCKS = [
  { slotIdx: 0, minLv: 50, minTier: 0, label: 'Lv.50 精良解锁' },
  { slotIdx: 1, minLv: 100, minTier: 1, label: '史诗 Lv.100 解锁' },
  { slotIdx: 2, minLv: 200, minTier: 2, label: '传说 Lv.200 解锁' },
];

export const REFINE_BASE_WRAP_COST = 2;
export const REFINE_LOCK_EXTRA_COST = 2;

export const AFFIX_RARITIES = [
  { id: 'rare', label: '蓝', weight: 45, rangeMult: [0.35, 0.55], pillClass: 'bg-sky-950/90 border-sky-500/60 text-sky-200' },
  { id: 'epic', label: '紫', weight: 32, rangeMult: [0.56, 0.75], pillClass: 'bg-purple-950/90 border-purple-400/70 text-purple-200' },
  { id: 'legendary', label: '橙', weight: 17, rangeMult: [0.76, 0.90], pillClass: 'bg-amber-950/90 border-amber-400/80 text-amber-200' },
  { id: 'mythic', label: '红', weight: 6, rangeMult: [0.91, 1.0], pillClass: 'bg-rose-950/95 border-rose-400 text-rose-200 shadow-[0_0_8px_rgba(244,63,94,0.35)]' },
];

export const AFFIX_POOL = [
  { key: 'atkPct', label: '攻击', maxVal: 0.18, isPct: true },
  { key: 'hpPct', label: '生命', maxVal: 0.22, isPct: true },
  { key: 'defPct', label: '防御', maxVal: 0.25, isPct: true },
  { key: 'crit', label: '暴击', maxVal: 0.10, isPct: true },
  { key: 'critDmg', label: '暴伤', maxVal: 0.28, isPct: true },
  { key: 'spd', label: '攻速', maxVal: 0.12, isPct: true },
  { key: 'dmgReduce', label: '减伤', maxVal: 0.10, isPct: true },
  { key: 'startEnergy', label: '初怒', maxVal: 16, isPct: false },
];
