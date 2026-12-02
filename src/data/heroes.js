// 四大阵营配置
export const FACTIONS = {
  overnight: { id: 'overnight', name: '隔夜派', color: 'text-purple-300', bg: 'bg-purple-900/60 border-purple-500/50', desc: '坦度/狂战/毒伤' },
  seasoning: { id: 'seasoning', name: '调料派', color: 'text-red-300', bg: 'bg-red-900/60 border-red-500/50', desc: '辅助/灼烧/控制' },
  fastfood: { id: 'fastfood', name: '速食派', color: 'text-amber-300', bg: 'bg-amber-900/60 border-amber-500/50', desc: '爆发/连击/削弱' },
  fresh: { id: 'fresh', name: '生鲜派', color: 'text-emerald-300', bg: 'bg-emerald-900/60 border-emerald-500/50', desc: '控制/献祭/速攻' },
};

// 稀有度样式与数值倍率
export const RARITY_STYLES = {
  red: { label: '红将', border: 'border-red-500', bg: 'from-red-950/90 to-rose-900/50', badge: 'bg-red-600 text-white', text: 'text-red-400', mult: 2.2 },
  orange: { label: '橙将', border: 'border-amber-400', bg: 'from-amber-950/90 to-orange-900/50', badge: 'bg-amber-500 text-slate-950', text: 'text-amber-400', mult: 1.55 },
  purple: { label: '紫将', border: 'border-purple-400', bg: 'from-purple-950/90 to-fuchsia-900/50', badge: 'bg-purple-500 text-white', text: 'text-purple-300', mult: 1.15 },
};

// 核心食材角色静态配置
export const HEROES = [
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

// 装备四件套槽位配置
export const EQUIP_SLOTS = [
  { id: 'knife', name: '菜刀', icon: '🔪', statLabel: '攻击', color: 'text-red-300', border: 'border-red-500/40' },
  { id: 'wrap', name: '保鲜膜', icon: '🎞️', statLabel: '生命', color: 'text-emerald-300', border: 'border-emerald-500/40' },
  { id: 'foil', name: '铝箔纸', icon: '🛡️', statLabel: '防御', color: 'text-sky-300', border: 'border-sky-500/40' },
  { id: 'icepack', name: '冰袋', icon: '🧊', statLabel: '暴击/攻速', color: 'text-cyan-300', border: 'border-cyan-500/40' },
];
