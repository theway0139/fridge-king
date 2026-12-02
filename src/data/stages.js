// 冰箱五大温区关卡配置（含专属 9:16 手绘战斗场景图）
export const ZONES = [
  { id: 0, name: '门架调料区', bg: 'from-amber-950/90 via-slate-900 to-slate-950', bgImage: '/bg/zone-0.webp', accent: 'text-amber-300', mobs: ['散装番茄酱包', '干掉的耗油'], boss: '过期豆瓣酱' },
  { id: 1, name: '果蔬保鲜盒', bg: 'from-emerald-950/90 via-slate-900 to-slate-950', bgImage: '/bg/zone-1.webp', accent: 'text-emerald-300', mobs: ['发蔫生菜', '长毛草莓'], boss: '变异西蓝花' },
  { id: 2, name: '冷藏中层·剩菜区', bg: 'from-orange-950/90 via-slate-900 to-slate-950', bgImage: '/bg/zone-2.webp', accent: 'text-orange-300', mobs: ['隔夜米饭', '半碗清汤'], boss: '三天红烧肉' },
  { id: 3, name: '零度微冻层', bg: 'from-cyan-950/90 via-slate-900 to-slate-950', bgImage: '/bg/zone-3.webp', accent: 'text-cyan-300', mobs: ['速冻汤圆', '冻豆腐'], boss: '结霜速冻饺子王' },
  { id: 4, name: '极寒冷冻室', bg: 'from-blue-950/90 via-indigo-950 to-slate-950', bgImage: '/bg/zone-4.webp', accent: 'text-sky-300', mobs: ['冰渣子', '老冰棍'], boss: '三年陈年大冰坨' },
];

export const DUNGEON_BG_IMAGES = {
  tower: '/bg/tower.webp',
  dailyBoss: '/bg/daily-boss.webp',
};

// 每日 Boss（深夜饿死鬼）累计伤害阶梯奖励配置
export const DAILY_BOSS_TIERS = [
  { dmg: 5000, label: '试探一击', saltMult: 25, wraps: 10, vacuum: 0, gold: 0 },
  { dmg: 30000, label: '打痛宵夜胃', saltMult: 55, wraps: 20, vacuum: 1, gold: 0 },
  { dmg: 150000, label: '吓退饿死鬼', saltMult: 110, wraps: 35, vacuum: 2, gold: 0 },
  { dmg: 800000, label: '冰箱守护神', saltMult: 220, wraps: 60, vacuum: 2, gold: 1 },
];
