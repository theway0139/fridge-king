// 冰箱五大温区关卡配置（每温区 1000 关，5 温区共 5000 关一轮，5000 关后无限周目轮回）
export const ZONES = [
  { id: 0, name: '门架调料区', bg: 'from-amber-950/90 via-slate-900 to-slate-950', bgImage: '/bg/zone-0.webp', accent: 'text-amber-300', mobs: ['散装番茄酱包', '干掉的耗油'], boss: '过期豆瓣酱', finalBoss: '百年老陈醋王' },
  { id: 1, name: '果蔬保鲜盒', bg: 'from-emerald-950/90 via-slate-900 to-slate-950', bgImage: '/bg/zone-1.webp', accent: 'text-emerald-300', mobs: ['发蔫生菜', '长毛草莓'], boss: '变异西蓝花', finalBoss: '霸王带刺榴莲' },
  { id: 2, name: '冷藏中层·剩菜区', bg: 'from-orange-950/90 via-slate-900 to-slate-950', bgImage: '/bg/zone-2.webp', accent: 'text-orange-300', mobs: ['隔夜米饭', '半碗清汤'], boss: '三天红烧肉', finalBoss: '神秘黑锅剩炖菜' },
  { id: 3, name: '零度微冻层', bg: 'from-cyan-950/90 via-slate-900 to-slate-950', bgImage: '/bg/zone-3.webp', accent: 'text-cyan-300', mobs: ['速冻汤圆', '冻豆腐'], boss: '结霜速冻饺子王', finalBoss: '万年冻带鱼领主' },
  { id: 4, name: '极寒冷冻室', bg: 'from-blue-950/90 via-indigo-950 to-slate-950', bgImage: '/bg/zone-4.webp', accent: 'text-sky-300', mobs: ['冰渣子', '老冰棍'], boss: '三年陈年大冰坨', finalBoss: '深渊冷冻室冰龙' },
];

export const STAGES_PER_ZONE = 1000;
export const STAGES_PER_LOOP = STAGES_PER_ZONE * ZONES.length; // 5000 关一轮，之后无上限轮回

export const DUNGEON_BG_IMAGES = {
  tower: '/bg/tower.webp',
  dailyBoss: '/bg/daily-boss.webp',
};

// 单关多波次配置（按总血量池分摊，保证过关爽感且不拉爆数值）
export const WAVE_CONFIGS = {
  intro: { kind: 'intro', weights: [0.42, 0.58] },         // 第 1~3 关新手引导：2 波
  normal: { kind: 'normal', weights: [0.25, 0.30, 0.45] }, // 常规小怪关：3 波
  miniBoss: { kind: 'miniBoss', weights: [0.22, 0.28, 0.50] }, // 每 5 关精英：2 波护卫 + 第 3 波精英小 Boss
  boss: { kind: 'boss', weights: [0.30, 0.70] },           // 每 10/100/1000 关 Boss：1 波先锋 + 第 2 波大 Boss
};

export const getWaveConfigForStage = (stage) => {
  const s = Math.max(1, Number(stage) || 1);
  if (s % 10 === 0) return { ...WAVE_CONFIGS.boss, totalWaves: WAVE_CONFIGS.boss.weights.length };
  if (s % 5 === 0) return { ...WAVE_CONFIGS.miniBoss, totalWaves: WAVE_CONFIGS.miniBoss.weights.length };
  if (s <= 3) return { ...WAVE_CONFIGS.intro, totalWaves: WAVE_CONFIGS.intro.weights.length };
  return { ...WAVE_CONFIGS.normal, totalWaves: WAVE_CONFIGS.normal.weights.length };
};

// ============================================================================
// 主线首通里程碑礼盒（前期密集引导 + 100 关起每 50/100/500/1000 关无限生成）
// ============================================================================
export const EARLY_STAGE_MILESTONES = [5, 10, 20, 30, 50, 75, 100];

export const buildStageMilestone = (targetStage) => {
  const s = Math.max(5, Math.floor(targetStage));
  if (s % 1000 === 0) {
    const zoneNum = (((s / 1000) - 1) % ZONES.length);
    const loopNum = Math.floor((s - 1) / STAGES_PER_LOOP) + 1;
    const zName = ZONES[zoneNum]?.name || '温区';
    return {
      stage: s,
      tier: 'mythic',
      label: loopNum > 1 ? `征服${loopNum}周目·${zName}` : `征服【${zName}】终极礼盒`,
      gold: 2,
      vacuum: 2,
      glass: 0,
      plastic: 0,
      wraps: 60,
      saltMult: 80,
      redShards: 15,
      orangeShards: 0,
    };
  }
  if (s % 500 === 0) {
    return {
      stage: s,
      tier: 'legendary',
      label: `第 ${s} 关·半区豪华礼盒`,
      gold: 1,
      vacuum: 2,
      glass: 0,
      plastic: 0,
      wraps: 40,
      saltMult: 55,
      redShards: 10,
      orangeShards: 0,
    };
  }
  if (s % 100 === 0) {
    return {
      stage: s,
      tier: 'epic',
      label: `第 ${s} 关·百关领主大礼盒`,
      gold: 0,
      vacuum: 2,
      glass: 2,
      plastic: 0,
      wraps: 25,
      saltMult: 35,
      redShards: 0,
      orangeShards: 10,
    };
  }
  if (s === 5) {
    return {
      stage: s,
      tier: 'common',
      label: '第 5 关·新手首通礼盒',
      gold: 0,
      vacuum: 0,
      glass: 0,
      plastic: 3,
      wraps: 10,
      saltMult: 15,
      redShards: 0,
      orangeShards: 0,
    };
  }
  if (s === 10) {
    return {
      stage: s,
      tier: 'rare',
      label: '第 10 关·十关首通礼盒',
      gold: 0,
      vacuum: 0,
      glass: 2,
      plastic: 0,
      wraps: 15,
      saltMult: 20,
      redShards: 0,
      orangeShards: 6,
    };
  }
  if (s === 20 || s === 30) {
    return {
      stage: s,
      tier: 'rare',
      label: `第 ${s} 关·突破首通礼盒`,
      gold: 0,
      vacuum: 0,
      glass: 2,
      plastic: 3,
      wraps: 15,
      saltMult: 22,
      redShards: 0,
      orangeShards: 0,
    };
  }
  // 50 / 75 / 150 / 250 / ...
  return {
    stage: s,
    tier: 'rare',
    label: `第 ${s} 关·进阶首通礼盒`,
    gold: 0,
    vacuum: 1,
    glass: 1,
    plastic: 0,
    wraps: 18,
    saltMult: 28,
    redShards: 0,
    orangeShards: 0,
  };
};

// 生成截至 clearedStage（已通关数）的所有未领里程碑（支持无限关数）
export const getClaimableStageMilestones = (maxStage = 1, claimedList = []) => {
  const cleared = Math.max(0, (Number(maxStage) || 1) - 1);
  if (cleared < 5) return [];
  const claimedSet = new Set(Array.isArray(claimedList) ? claimedList : []);
  const stages = [];
  EARLY_STAGE_MILESTONES.forEach((s) => {
    if (s <= cleared && !claimedSet.has(s)) stages.push(s);
  });
  for (let s = 150; s <= cleared; s += 50) {
    if (!claimedSet.has(s)) stages.push(s);
  }
  return stages.map(buildStageMilestone);
};

// 获取战场快捷入口展示的「当前最优先里程碑」（有可领则优先显示最早可领的，否则显示下一档未达标）
export const getNextBannerStageMilestone = (maxStage = 1, claimedList = []) => {
  const claimable = getClaimableStageMilestones(maxStage, claimedList);
  if (claimable.length > 0) {
    return { milestone: claimable[0], claimable: true, claimableCount: claimable.length };
  }
  const cleared = Math.max(0, (Number(maxStage) || 1) - 1);
  const claimedSet = new Set(Array.isArray(claimedList) ? claimedList : []);
  for (let i = 0; i < EARLY_STAGE_MILESTONES.length; i++) {
    const s = EARLY_STAGE_MILESTONES[i];
    if (s > cleared && !claimedSet.has(s)) {
      return { milestone: buildStageMilestone(s), claimable: false, claimableCount: 0 };
    }
  }
  const next50 = Math.max(150, (Math.floor(cleared / 50) + 1) * 50);
  return { milestone: buildStageMilestone(next50), claimable: false, claimableCount: 0 };
};

// 获取温区地图弹窗内要展示的里程碑窗口（全部可领 + 未来 8 档预览）
export const getStageMilestoneDisplayList = (maxStage = 1, claimedList = []) => {
  const cleared = Math.max(0, (Number(maxStage) || 1) - 1);
  const claimedSet = new Set(Array.isArray(claimedList) ? claimedList : []);
  const claimable = getClaimableStageMilestones(maxStage, claimedList);
  const upcomingStages = [];

  EARLY_STAGE_MILESTONES.forEach((s) => {
    if (s > cleared && upcomingStages.length < 8) upcomingStages.push(s);
  });
  let cursor = Math.max(150, (Math.floor(Math.max(cleared, 100) / 50) + 1) * 50);
  while (upcomingStages.length < 8) {
    upcomingStages.push(cursor);
    cursor += 50;
  }

  // 额外附上当前所处温区的 1000 关终极里程碑预告（若不在前 8 档内）
  const nextZoneEnd = (Math.floor(cleared / STAGES_PER_ZONE) + 1) * STAGES_PER_ZONE;
  if (!upcomingStages.includes(nextZoneEnd) && nextZoneEnd > cleared) {
    upcomingStages.push(nextZoneEnd);
  }

  return [
    ...claimable.map((m) => ({ ...m, status: 'claimable' })),
    ...upcomingStages
      .filter((s) => !claimedSet.has(s))
      .map((s) => ({ ...buildStageMilestone(s), status: 'locked' })),
  ];
};

// 每日 Boss（深夜饿死鬼）累计伤害阶梯奖励配置
export const DAILY_BOSS_TIERS = [
  { dmg: 5000, label: '试探一击', saltMult: 25, wraps: 10, vacuum: 0, gold: 0 },
  { dmg: 30000, label: '打痛宵夜胃', saltMult: 55, wraps: 20, vacuum: 1, gold: 0 },
  { dmg: 150000, label: '吓退饿死鬼', saltMult: 110, wraps: 35, vacuum: 2, gold: 0 },
  { dmg: 800000, label: '冰箱守护神', saltMult: 220, wraps: 60, vacuum: 2, gold: 1 },
];
