// ============================================================================
// 食材觉醒天赋树配置表（Lv.50 / Lv.150 / Lv.300 三层 A/B 流派二选一，免费随时切换）
// ============================================================================

export const HERO_TALENT_TIERS = [
  {
    key: 't1',
    unlockLv: 50,
    title: '一阶觉醒',
    branches: {
      a: {
        id: 'a',
        name: '狂热猛火',
        tag: '输出',
        desc: '攻击 +12% · 暴击 +5%',
        style: 'border-rose-500/70 bg-rose-950/60 text-rose-200',
        effects: { atkPct: 0.12, crit: 0.05 },
      },
      b: {
        id: 'b',
        name: '真空锁鲜',
        tag: '生存',
        desc: '生命 +16% · 防御 +12%',
        style: 'border-emerald-500/70 bg-emerald-950/60 text-emerald-200',
        effects: { hpPct: 0.16, defPct: 0.12 },
      },
    },
  },
  {
    key: 't2',
    unlockLv: 150,
    title: '二阶觉醒',
    branches: {
      a: {
        id: 'a',
        name: '闪电先手',
        tag: '速攻',
        desc: '攻速 +12% · 开局 +15怒',
        style: 'border-amber-400/75 bg-amber-950/60 text-amber-200',
        effects: { spd: 0.12, startEnergy: 15 },
      },
      b: {
        id: 'b',
        name: '极寒壁垒',
        tag: '反打',
        desc: '减伤 +10% · 暴伤 +18%',
        style: 'border-sky-400/75 bg-sky-950/60 text-sky-200',
        effects: { dmgReduce: 0.10, critDmg: 0.18 },
      },
    },
  },
  {
    key: 't3',
    unlockLv: 300,
    title: '三阶终极',
    branches: {
      a: {
        id: 'a',
        name: '冰箱霸主',
        tag: '核爆',
        desc: '攻击 +18% · 暴伤 +25% · 开局+15怒',
        style: 'border-fuchsia-400/80 bg-fuchsia-950/60 text-fuchsia-200',
        effects: { atkPct: 0.18, critDmg: 0.25, startEnergy: 15 },
      },
      b: {
        id: 'b',
        name: '不死冷链',
        tag: '续航',
        desc: '生命 +22% · 减伤 +12% · 每秒回血2%',
        style: 'border-teal-400/80 bg-teal-950/60 text-teal-200',
        effects: { hpPct: 0.22, dmgReduce: 0.12, regenPct: 0.02 },
      },
    },
  },
];
