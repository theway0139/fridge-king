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

// 核心食材角色静态配置（含 100/300/500 级突破被动里程碑）
export const HEROES = [
  {
    id: 'zombie_meat', name: '冻成砖的僵尸肉', rarity: 'red', faction: 'overnight', role: '主C / 锁血狂战',
    baseAtk: 42, baseHp: 560, baseDef: 24, speed: 1.0, ultName: '彻底解冻',
    ultDesc: '首次血量低于30%防秒杀锁血10%并回血35%，触发狂暴(+80%攻/45%吸血/25%减伤)；大招340%爆发',
    unlockShards: 10,
    passives: [
      { lv: 100, name: '冻土锁血', desc: '狂暴大招额外+25%暴击伤害' },
      { lv: 300, name: '嗜血解冻', desc: '攻击力+18%，狂暴吸血+10%' },
      { lv: 500, name: '万年冰王', desc: '全属性+20%，狂暴攻击额外+25%' },
    ],
  },
  {
    id: 'laoganma', name: '老干妈女帝', rarity: 'red', faction: 'seasoning', role: '核心辅助',
    baseAtk: 34, baseHp: 460, baseDef: 20, speed: 1.05, ultName: '红油洗地',
    ultDesc: '光环：全队+30%暴击/+25%攻击；大招造成220%伤害并附加6秒灼烧',
    unlockShards: 10,
    passives: [
      { lv: 100, name: '秘制红油', desc: '灼烧伤害提升25%' },
      { lv: 300, name: '辣味威压', desc: '全队光环攻击额外+10%' },
      { lv: 500, name: '国民女帝', desc: '全属性+20%，灼烧时长+2秒' },
    ],
  },
  {
    id: 'half_onion', name: '半颗洋葱', rarity: 'red', faction: 'fresh', role: '全体控制 / 献祭',
    baseAtk: 32, baseHp: 420, baseDef: 18, speed: 1.15, ultName: '泪流满面',
    ultDesc: '大招200%伤害并眩晕2.2秒；1级阵亡即可100%爆催泪弹：眩晕2.5秒+全队易伤25%',
    unlockShards: 10,
    passives: [
      { lv: 100, name: '呛鼻辛素', desc: '大招附加易伤效果' },
      { lv: 300, name: '双层洋葱', desc: '控制时长+0.4秒' },
      { lv: 500, name: '催泪之王', desc: '全属性+20%，易伤提升至30%' },
    ],
  },
  {
    id: 'shaken_cola', name: '摇晃过的冰可乐', rarity: 'red', faction: 'fastfood', role: '单体爆发',
    baseAtk: 46, baseHp: 410, baseDef: 16, speed: 0.98, ultName: '开盖喷射',
    ultDesc: '每次攻击叠加1层气压，满3层自动触发420%超高倍率喷射爆发+顿帧重击',
    unlockShards: 10,
    passives: [
      { lv: 100, name: '剧烈摇晃', desc: '喷射暴击率额外+15%' },
      { lv: 300, name: '高压瓶盖', desc: '喷射倍率提升至460%' },
      { lv: 500, name: '冰镇核爆', desc: '全属性+20%，攻击速度+12%' },
    ],
  },
  {
    id: 'sprouted_potato', name: '发芽土豆', rarity: 'orange', faction: 'overnight', role: 'Boss杀手',
    baseAtk: 28, baseHp: 440, baseDef: 19, speed: 1.0, ultName: '龙葵素蔓延',
    ultDesc: '普攻与大招挂微毒，每秒扣除敌人2.5%最大生命(单跳上限为自身攻击600%)',
    unlockShards: 8,
    passives: [
      { lv: 100, name: '深层毒芽', desc: '中毒持续时间+2秒' },
      { lv: 300, name: '变异毒素', desc: '攻击力+18%，毒伤上限同步抬升' },
      { lv: 500, name: '剧毒块茎', desc: '全属性+20%，毒伤倍率+15%' },
    ],
  },
  {
    id: 'expired_yogurt', name: '过期酸奶', rarity: 'orange', faction: 'fastfood', role: '奶妈 / 破防',
    baseAtk: 26, baseHp: 450, baseDef: 20, speed: 1.1, ultName: '益生菌护体',
    ultDesc: '治疗血量最低的2名队友，并给敌人挂「腹泻」降低40%防御力6秒',
    unlockShards: 8,
    passives: [
      { lv: 100, name: '活性菌群', desc: '治疗量提升至32%最大生命' },
      { lv: 300, name: '强效发酵', desc: '降防效果提升至45%' },
      { lv: 500, name: '乳酸大师', desc: '全属性+20%，攻速+10%' },
    ],
  },
  {
    id: 'withered_scallion', name: '干瘪小葱', rarity: 'purple', faction: 'fresh', role: '献祭挂件',
    baseAtk: 20, baseHp: 320, baseDef: 14, speed: 1.25, ultName: '葱花提鲜',
    ultDesc: '1级阵亡即可100%触发献祭：全队本场永久+20%攻击、+25%攻速、+20%减伤',
    unlockShards: 5,
    passives: [
      { lv: 100, name: '浓香葱油', desc: '献祭攻击加成额外+5%' },
      { lv: 300, name: '翠绿余韵', desc: '全队减伤额外+5%' },
      { lv: 500, name: '点睛之葱', desc: '全属性+20%' },
    ],
  },
];

// 装备四件套槽位配置
export const EQUIP_SLOTS = [
  { id: 'knife', name: '菜刀', icon: '🔪', statLabel: '攻击', color: 'text-red-300', border: 'border-red-500/40' },
  { id: 'wrap', name: '保鲜膜', icon: '🎞️', statLabel: '生命', color: 'text-emerald-300', border: 'border-emerald-500/40' },
  { id: 'foil', name: '铝箔纸', icon: '🛡️', statLabel: '防御', color: 'text-sky-300', border: 'border-sky-500/40' },
  { id: 'icepack', name: '冰袋', icon: '🧊', statLabel: '暴击/攻速/攻%', color: 'text-cyan-300', border: 'border-cyan-500/40' },
];
