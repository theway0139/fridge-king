// 四色保鲜盒奖池与积分权重配置
export const BOXES = {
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

// 开盒积分循环里程碑（50 / 150 / 300 / 500）
export const BOX_MILESTONES = [
  { pts: 50, label: '50分', rewardText: '🧂食盐 + 🎞️x15', saltMult: 30, wraps: 15, vacuum: 0, gold: 0 },
  { pts: 150, label: '150分', rewardText: '📦真空盒 x1 + 🎞️x25', saltMult: 50, wraps: 25, vacuum: 1, gold: 0 },
  { pts: 300, label: '300分', rewardText: '📦真空盒 x2 + 🎞️x40', saltMult: 80, wraps: 40, vacuum: 2, gold: 0 },
  { pts: 500, label: '500分', rewardText: '🏆黄金盒 x1 + 🎞️x60', saltMult: 120, wraps: 60, vacuum: 0, gold: 1 },
];
