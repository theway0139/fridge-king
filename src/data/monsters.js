import { STAGES_PER_ZONE, STAGES_PER_LOOP } from './stages.js';

// ============================================================================
// 关卡与爬塔怪物静态配置表（纯数据驱动，零逻辑耦合）
// ============================================================================

// 5 大怪物特性配置（驱动战斗机制与战场克制提示）
export const MONSTER_TRAITS = {
  armor: {
    id: 'armor',
    icon: '🛡️',
    name: '硬壳高防',
    badgeClass: 'bg-sky-900/90 border-sky-400/70 text-sky-200',
    desc: '防御力 +60%',
    counterTip: '克制：上阵【过期酸奶】破防或【发芽土豆】百分比毒伤',
  },
  regen: {
    id: 'regen',
    icon: '💚',
    name: '油腻再生',
    badgeClass: 'bg-emerald-900/90 border-emerald-400/70 text-emerald-200',
    desc: '每5秒回复4%最大生命',
    counterTip: '克制：用【摇晃过的冰可乐】或开【微波炉】爆发秒杀',
  },
  spicy: {
    id: 'spicy',
    icon: '🔥',
    name: '辛辣反呛',
    badgeClass: 'bg-orange-900/90 border-orange-400/70 text-orange-200',
    desc: '攻击附带22%辛辣重击',
    counterTip: '克制：用【僵尸肉】锁血狂暴吸血硬刚或1号位放【干瘪小葱】减伤',
  },
  freeze: {
    id: 'freeze',
    icon: '❄️',
    name: '极寒冰封',
    badgeClass: 'bg-cyan-900/90 border-cyan-300/80 text-cyan-100',
    desc: '每6秒冰冻1名食材1.5秒',
    counterTip: '克制：【半颗洋葱】眩晕打断读条 + 1级挂件分摊冰冻',
  },
  swift: {
    id: 'swift',
    icon: '⚡',
    name: '狂躁速攻',
    badgeClass: 'bg-amber-900/90 border-amber-400/70 text-amber-200',
    desc: '攻击频率提升35%',
    counterTip: '克制：利用高频受击快速触发【僵尸肉】解冻狂暴反杀',
  },
};

// 高阶/无尽周目进化前缀（支撑每温区 1000 关 + 5000 关后无限轮回不重样）
export const CYCLE_TIERS = [
  { minSub: 1, prefix: '', badge: '', accent: '' },
  { minSub: 101, prefix: '隔夜变异·', badge: '变异', accent: 'text-purple-300' },
  { minSub: 301, prefix: '深冻结晶·', badge: '结晶', accent: 'text-cyan-300' },
  { minSub: 601, prefix: '陈年异化·', badge: '异化', accent: 'text-amber-300' },
  { minSub: 901, prefix: '温区霸主·', badge: '霸主', accent: 'text-rose-300' },
];

export const getCycleTier = (stage) => {
  const safeStage = Math.max(1, Number(stage) || 1);
  const loopNum = Math.floor((safeStage - 1) / STAGES_PER_LOOP) + 1;
  const zoneStage = ((safeStage - 1) % STAGES_PER_ZONE) + 1;
  let tier = CYCLE_TIERS[0];
  for (let i = 0; i < CYCLE_TIERS.length; i++) {
    if (zoneStage >= CYCLE_TIERS[i].minSub) tier = CYCLE_TIERS[i];
  }
  if (loopNum > 1) {
    return {
      ...tier,
      prefix: `${loopNum}周目·${tier.prefix || '深渊·'}`,
      badge: `无尽${loopNum}周`,
      accent: 'text-fuchsia-300',
    };
  }
  return tier;
};

// ============================================================================
// 5 大温区 50 种主线怪物（每区 6 普通怪 + 2 精英小Boss + 2 轮换大Boss）
// ============================================================================
export const ZONE_MONSTERS = [
  // 0: 门架调料区
  {
    zoneId: 0,
    mobs: [
      { id: 'ketchup_pouch', name: '散装番茄酱包', shape: 'pouch', primary: '#ef4444', secondary: '#fca5a5', accent: '#fef08a', mood: 'angry', accessory: 'chili' },
      { id: 'dry_oyster', name: '干掉的蚝油', shape: 'bottle', primary: '#78350f', secondary: '#b45309', accent: '#fde68a', mood: 'smug', accessory: 'crack' },
      { id: 'clumpy_msg', name: '结块鸡精', shape: 'pouch', primary: '#eab308', secondary: '#fef08a', accent: '#a16207', mood: 'angry', accessory: 'sparkles' },
      { id: 'dark_soy', name: '发黑生抽', shape: 'bottle', primary: '#292524', secondary: '#57534e', accent: '#f59e0b', mood: 'menacing', accessory: null },
      { id: 'leaky_chili', name: '漏油辣椒酱', shape: 'can', primary: '#dc2626', secondary: '#fb923c', accent: '#fef2f2', mood: 'angry', accessory: 'chili', trait: 'spicy' },
      { id: 'capless_vinegar', name: '失踪瓶盖的醋', shape: 'bottle', primary: '#451a03', secondary: '#92400e', accent: '#fed7aa', mood: 'dizzy', accessory: 'steam' },
    ],
    miniBosses: [
      { id: 'double_wasabi', name: '双倍芥末管', shape: 'pouch', primary: '#84cc16', secondary: '#d9f99d', accent: '#14532d', mood: 'menacing', accessory: 'horn', trait: 'spicy' },
      { id: 'curd_block', name: '凝固腐乳块', shape: 'can', primary: '#b91c1c', secondary: '#fecaca', accent: '#facc15', mood: 'smug', accessory: 'crown', trait: 'armor' },
    ],
    bosses: [
      { id: 'expired_douban', name: '过期豆瓣酱', shape: 'boss_douban', primary: '#991b1b', secondary: '#f97316', accent: '#fde047', mood: 'menacing', accessory: 'crown', trait: 'spicy' },
      { id: 'aged_vinegar_king', name: '百年老陈醋王', shape: 'boss_vinegar', primary: '#292524', secondary: '#d97706', accent: '#fef08a', mood: 'menacing', accessory: 'crown', trait: 'armor' },
    ],
  },
  // 1: 果蔬保鲜盒
  {
    zoneId: 1,
    mobs: [
      { id: 'wilted_lettuce', name: '发蔫生菜', shape: 'leaf', primary: '#22c55e', secondary: '#86efac', accent: '#14532d', mood: 'dizzy', accessory: null },
      { id: 'moldy_strawberry', name: '长毛草莓', shape: 'berry', primary: '#e11d48', secondary: '#84cc16', accent: '#d9f99d', mood: 'angry', accessory: 'mold', trait: 'swift' },
      { id: 'squishy_tomato', name: '流汁烂番茄', shape: 'berry', primary: '#dc2626', secondary: '#f87171', accent: '#4ade80', mood: 'dizzy', accessory: 'mold' },
      { id: 'dry_carrot', name: '干瘪胡萝卜', shape: 'leaf', primary: '#ea580c', secondary: '#fb923c', accent: '#22c55e', mood: 'angry', accessory: 'crack' },
      { id: 'spotted_banana', name: '黑斑香蕉', shape: 'berry', primary: '#eab308', secondary: '#713f12', accent: '#fef9c3', mood: 'smug', accessory: 'mold' },
      { id: 'soft_cucumber', name: '发软黄瓜', shape: 'leaf', primary: '#15803d', secondary: '#4ade80', accent: '#bbf7d0', mood: 'chill', accessory: null, trait: 'regen' },
    ],
    miniBosses: [
      { id: 'sprout_garlic', name: '发芽大蒜头', shape: 'berry', primary: '#f5f5f4', secondary: '#84cc16', accent: '#a8a29e', mood: 'menacing', accessory: 'horn', trait: 'swift' },
      { id: 'bearded_ginger', name: '长须老姜', shape: 'meat', primary: '#d97706', secondary: '#fde68a', accent: '#78350f', mood: 'angry', accessory: 'crown', trait: 'spicy' },
    ],
    bosses: [
      { id: 'mutant_broccoli', name: '变异西蓝花', shape: 'boss_broccoli', primary: '#15803d', secondary: '#4ade80', accent: '#a3e635', mood: 'menacing', accessory: 'crown', trait: 'regen' },
      { id: 'spiky_durian', name: '霸王带刺榴莲', shape: 'boss_durian', primary: '#ca8a04', secondary: '#fef08a', accent: '#65a30d', mood: 'menacing', accessory: 'crown', trait: 'armor' },
    ],
  },
  // 2: 冷藏中层·剩菜区
  {
    zoneId: 2,
    mobs: [
      { id: 'overnight_rice', name: '隔夜米饭', shape: 'bowl', primary: '#f8fafc', secondary: '#cbd5e1', accent: '#38bdf8', mood: 'chill', accessory: null },
      { id: 'half_soup', name: '半碗清汤', shape: 'bowl', primary: '#fb923c', secondary: '#fed7aa', accent: '#22c55e', mood: 'dizzy', accessory: 'steam', trait: 'regen' },
      { id: 'cold_greens', name: '凉透炒青菜', shape: 'bowl', primary: '#16a34a', secondary: '#86efac', accent: '#f59e0b', mood: 'angry', accessory: null },
      { id: 'half_sausage', name: '剩半根火腿肠', shape: 'meat', primary: '#f43f5e', secondary: '#fda4af', accent: '#fef08a', mood: 'smug', accessory: 'crack' },
      { id: 'stale_bun', name: '干巴馒头', shape: 'dumpling', primary: '#fef3c7', secondary: '#d6d3d1', accent: '#a8a29e', mood: 'angry', accessory: 'crack', trait: 'armor' },
      { id: 'skinned_milk', name: '结皮牛奶', shape: 'can', primary: '#f1f5f9', secondary: '#93c5fd', accent: '#1d4ed8', mood: 'dizzy', accessory: 'mold' },
    ],
    miniBosses: [
      { id: 'overnight_fish', name: '隔夜水煮鱼', shape: 'bowl', primary: '#dc2626', secondary: '#fb923c', accent: '#fef08a', mood: 'menacing', accessory: 'chili', trait: 'spicy' },
      { id: 'lard_jelly', name: '凝固猪油冻', shape: 'meat', primary: '#fef3c7', secondary: '#fcd34d', accent: '#d97706', mood: 'smug', accessory: 'crown', trait: 'regen' },
    ],
    bosses: [
      { id: 'three_day_pork', name: '三天红烧肉', shape: 'boss_pork', primary: '#9a3412', secondary: '#ea580c', accent: '#fde047', mood: 'menacing', accessory: 'crown', trait: 'regen' },
      { id: 'mystery_stew', name: '神秘黑锅剩炖菜', shape: 'boss_stew', primary: '#3f3f46', secondary: '#a855f7', accent: '#84cc16', mood: 'menacing', accessory: 'crown', trait: 'spicy' },
    ],
  },
  // 3: 零度微冻层
  {
    zoneId: 3,
    mobs: [
      { id: 'frozen_tangyuan', name: '速冻汤圆', shape: 'dumpling', primary: '#f8fafc', secondary: '#bae6fd', accent: '#0284c7', mood: 'chill', accessory: 'frost' },
      { id: 'frozen_tofu', name: '冻豆腐', shape: 'sponge', primary: '#fef3c7', secondary: '#bae6fd', accent: '#38bdf8', mood: 'angry', accessory: 'frost', trait: 'armor' },
      { id: 'icy_chicken', name: '冰碴鸡胸肉', shape: 'meat', primary: '#fecdd3', secondary: '#e0f2fe', accent: '#38bdf8', mood: 'angry', accessory: 'frost' },
      { id: 'stuck_pancake', name: '粘连手抓饼', shape: 'dumpling', primary: '#f59e0b', secondary: '#fef3c7', accent: '#7dd3fc', mood: 'dizzy', accessory: 'frost' },
      { id: 'semi_fishball', name: '半冻鱼丸', shape: 'berry', primary: '#f1f5f9', secondary: '#7dd3fc', accent: '#0ea5e9', mood: 'smug', accessory: 'frost', trait: 'swift' },
      { id: 'hard_bacon', name: '硬邦邦培根', shape: 'meat', primary: '#be123c', secondary: '#fda4af', accent: '#bae6fd', mood: 'menacing', accessory: 'frost', trait: 'armor' },
    ],
    miniBosses: [
      { id: 'twin_buns', name: '连体速冻包子', shape: 'dumpling', primary: '#f8fafc', secondary: '#7dd3fc', accent: '#0369a1', mood: 'menacing', accessory: 'frost', trait: 'regen' },
      { id: 'frost_steak', name: '冰甲牛排', shape: 'meat', primary: '#7f1d1d', secondary: '#38bdf8', accent: '#e0f2fe', mood: 'menacing', accessory: 'crown', trait: 'armor' },
    ],
    bosses: [
      { id: 'frost_dumpling_king', name: '结霜速冻饺子王', shape: 'boss_dumpling', primary: '#e0f2fe', secondary: '#38bdf8', accent: '#facc15', mood: 'menacing', accessory: 'crown', trait: 'freeze' },
      { id: 'frozen_hairtail', name: '万年冻带鱼领主', shape: 'boss_hairtail', primary: '#64748b', secondary: '#7dd3fc', accent: '#f8fafc', mood: 'menacing', accessory: 'crown', trait: 'swift' },
    ],
  },
  // 4: 极寒冷冻室
  {
    zoneId: 4,
    mobs: [
      { id: 'ice_shards', name: '冰渣子', shape: 'ice', primary: '#38bdf8', secondary: '#e0f2fe', accent: '#0284c7', mood: 'angry', accessory: 'frost', trait: 'swift' },
      { id: 'old_popsicle', name: '老冰棍', shape: 'ice', primary: '#bae6fd', secondary: '#f8fafc', accent: '#d97706', mood: 'chill', accessory: 'frost' },
      { id: 'cracked_tray', name: '冻裂冰格', shape: 'sponge', primary: '#0284c7', secondary: '#7dd3fc', accent: '#e0f2fe', mood: 'angry', accessory: 'crack', trait: 'armor' },
      { id: 'refrozen_cream', name: '化过又冻的雪糕', shape: 'ice', primary: '#f472b6', secondary: '#fbcfe8', accent: '#7dd3fc', mood: 'dizzy', accessory: 'frost', trait: 'regen' },
      { id: 'amnesia_bun', name: '失忆冷冻汤包', shape: 'dumpling', primary: '#e0f2fe', secondary: '#93c5fd', accent: '#1e3a8a', mood: 'dizzy', accessory: 'frost' },
      { id: 'fossil_shrimp', name: '石化虾仁', shape: 'berry', primary: '#fb923c', secondary: '#bae6fd', accent: '#f8fafc', mood: 'menacing', accessory: 'frost', trait: 'armor' },
    ],
    miniBosses: [
      { id: 'frozen_bone', name: '冰封大骨头', shape: 'meat', primary: '#e2e8f0', secondary: '#38bdf8', accent: '#0369a1', mood: 'menacing', accessory: 'frost', trait: 'armor' },
      { id: 'arctic_tub', name: '极寒冰激凌桶', shape: 'can', primary: '#818cf8', secondary: '#e0e7ff', accent: '#38bdf8', mood: 'smug', accessory: 'crown', trait: 'freeze' },
    ],
    bosses: [
      { id: 'three_year_ice', name: '三年陈年大冰坨', shape: 'boss_iceblock', primary: '#0ea5e9', secondary: '#bae6fd', accent: '#facc15', mood: 'menacing', accessory: 'crown', trait: 'freeze' },
      { id: 'abyss_icedragon', name: '深渊冷冻室冰龙', shape: 'boss_icedragon', primary: '#312e81', secondary: '#38bdf8', accent: '#c084fc', mood: 'menacing', accessory: 'crown', trait: 'freeze' },
    ],
  },
];

// ============================================================================
// 爬塔「主人的大扫除」10 种专属清洁/杂物怪池
// ============================================================================
export const TOWER_MONSTERS = {
  mobs: [
    { id: 'moldy_sponge', name: '发霉洗碗海绵', shape: 'sponge', primary: '#eab308', secondary: '#15803d', accent: '#a3e635', mood: 'angry', accessory: 'mold', trait: 'regen' },
    { id: 'tangled_wrap', name: '缠绕保鲜膜团', shape: 'dumpling', primary: '#e2e8f0', secondary: '#94a3b8', accent: '#38bdf8', mood: 'dizzy', accessory: 'sparkles', trait: 'armor' },
    { id: 'dead_charcoal', name: '失效竹炭包', shape: 'pouch', primary: '#1e293b', secondary: '#475569', accent: '#94a3b8', mood: 'menacing', accessory: null, trait: 'armor' },
    { id: 'expired_deodorizer', name: '过期除味盒', shape: 'can', primary: '#0d9488', secondary: '#5eead4', accent: '#f0fdfa', mood: 'smug', accessory: 'steam' },
    { id: 'sticky_magnet', name: '粘手冰箱贴', shape: 'berry', primary: '#ec4899', secondary: '#fbcfe8', accent: '#fde047', mood: 'smug', accessory: 'sparkles', trait: 'swift' },
    { id: 'angry_scraper', name: '暴躁除霜铲', shape: 'ice', primary: '#ef4444', secondary: '#cbd5e1', accent: '#38bdf8', mood: 'angry', accessory: 'horn', trait: 'swift' },
    { id: 'rusty_clip', name: '生锈铁夹', shape: 'meat', primary: '#9a3412', secondary: '#78716c', accent: '#fb923c', mood: 'angry', accessory: 'crack', trait: 'spicy' },
    { id: 'ripped_bag', name: '破洞塑料袋', shape: 'pouch', primary: '#f8fafc', secondary: '#cbd5e1', accent: '#f43f5e', mood: 'dizzy', accessory: null },
    { id: 'mystery_blob', name: '神秘不明物体', shape: 'bowl', primary: '#7e22ce', secondary: '#c084fc', accent: '#a3e635', mood: 'menacing', accessory: 'mold', trait: 'freeze' },
  ],
  boss: {
    id: 'master_iron_hand',
    name: '主人的大扫除铁手',
    shape: 'boss_ironhand',
    primary: '#f43f5e',
    secondary: '#fde047',
    accent: '#ffffff',
    mood: 'menacing',
    accessory: 'crown',
    trait: 'freeze',
  },
};

// ============================================================================
// 纯配置选择器：按关卡/层数解析具体怪物与周目进化前缀
// ============================================================================
export const getMainMonsterForStage = (stage) => {
  const safeStage = Math.max(1, Number(stage) || 1);
  const zoneIdx = Math.floor((safeStage - 1) / STAGES_PER_ZONE) % ZONE_MONSTERS.length;
  const zoneStage = ((safeStage - 1) % STAGES_PER_ZONE) + 1;
  const subStage = ((safeStage - 1) % 10) + 1;
  const sectionIdx = Math.floor((zoneStage - 1) / 10);
  const cycleIdx = Math.floor((safeStage - 1) / STAGES_PER_LOOP);
  const cycleTier = getCycleTier(safeStage);
  const pool = ZONE_MONSTERS[zoneIdx];

  let baseMonster;
  if (zoneStage === STAGES_PER_ZONE) {
    baseMonster = pool.bosses[1] || pool.bosses[0];
  } else if (subStage === 10) {
    baseMonster = pool.bosses[(sectionIdx + cycleIdx) % pool.bosses.length];
  } else if (subStage === 5) {
    baseMonster = pool.miniBosses[(sectionIdx + cycleIdx) % pool.miniBosses.length];
  } else {
    const mobIdx = ((subStage - 1) + sectionIdx * 2 + cycleIdx) % pool.mobs.length;
    baseMonster = pool.mobs[mobIdx];
  }

  let traitId = baseMonster.trait || null;
  if (!traitId && (zoneStage > 100 || cycleIdx >= 1) && (subStage === 5 || subStage === 10 || subStage % 3 === 0)) {
    const traitKeys = Object.keys(MONSTER_TRAITS);
    traitId = traitKeys[(safeStage + cycleIdx) % traitKeys.length];
  }

  const trait = traitId ? MONSTER_TRAITS[traitId] : null;
  const displayName = `${cycleTier.prefix}${baseMonster.name}`;

  return {
    ...baseMonster,
    displayName,
    trait,
    cycleIdx,
    cycleTier,
  };
};

export const getTowerMonsterForFloor = (floor) => {
  const safeFloor = Math.max(1, floor || 1);
  const isBoss = safeFloor % 10 === 0;
  const baseMonster = isBoss
    ? TOWER_MONSTERS.boss
    : TOWER_MONSTERS.mobs[(safeFloor - 1) % TOWER_MONSTERS.mobs.length];
  const trait = baseMonster.trait ? MONSTER_TRAITS[baseMonster.trait] : null;
  return {
    ...baseMonster,
    displayName: baseMonster.name,
    trait,
    isBoss,
    cycleIdx: Math.floor((safeFloor - 1) / 20),
  };
};
