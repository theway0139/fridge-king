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

// ============================================================================
// 核心食材角色静态配置表（一期 16 人：4 阵营 × 2红1橙1紫，含 shortName / vfxStyle / 100·300·500 被动）
// ============================================================================
export const HEROES = [
  // -------------------- 1. 隔夜派 (2红 + 1橙 + 1紫) --------------------
  {
    id: 'zombie_meat', name: '冻成砖的僵尸肉', shortName: '僵尸肉', rarity: 'red', faction: 'overnight', role: '主C / 锁血狂战',
    frontPref: true, vfxStyle: 'zombie', slashColor: '#f87171',
    baseAtk: 42, baseHp: 560, baseDef: 24, speed: 1.0, ultName: '彻底解冻',
    ultDesc: '首次血量低于30%防秒杀锁血10%并回血35%，触发狂暴(+80%攻/45%吸血/25%减伤)；大招310%横扫前排',
    unlockShards: 10,
    passives: [
      { lv: 100, name: '冻土锁血', desc: '狂暴大招额外+25%暴击伤害' },
      { lv: 300, name: '嗜血解冻', desc: '攻击力+18%，狂暴吸血+10%' },
      { lv: 500, name: '万年冰王', desc: '全属性+20%，狂暴攻击额外+25%' },
    ],
  },
  {
    id: 'braised_trotter', name: '三天老卤猪蹄', shortName: '老卤猪蹄', rarity: 'red', faction: 'overnight', role: '前排护盾 / 反伤坦',
    frontPref: true, vfxStyle: 'shield', slashColor: '#fbbf24',
    baseAtk: 30, baseHp: 640, baseDef: 30, speed: 0.92, ultName: '胶原肉冻盾',
    ultDesc: '大招砸击敌方前排造成180%伤害，为自身与我方前排套30%最大生命护盾(6s)并附加25%反伤(5s)',
    unlockShards: 10,
    passives: [
      { lv: 100, name: '浓稠肉冻', desc: '护盾量提升至38%最大生命' },
      { lv: 300, name: '硬皮弹甲', desc: '生命值+18%，反伤比例提升至35%' },
      { lv: 500, name: '百年老卤', desc: '全属性+20%，大招额外回复自身15%生命' },
    ],
  },
  {
    id: 'sprouted_potato', name: '发芽土豆', shortName: '发芽土豆', rarity: 'orange', faction: 'overnight', role: 'Boss杀手 / 剧毒',
    frontPref: false, vfxStyle: 'poison', slashColor: '#a3e635',
    baseAtk: 28, baseHp: 440, baseDef: 19, speed: 1.0, ultName: '龙葵素蔓延',
    ultDesc: '普攻与大招锁定最高血量目标挂剧毒，每秒扣除2.5%最大生命(单跳上限为自身攻击600%)',
    unlockShards: 8,
    passives: [
      { lv: 100, name: '深层毒芽', desc: '中毒持续时间+2秒' },
      { lv: 300, name: '变异毒素', desc: '攻击力+18%，毒伤上限同步抬升' },
      { lv: 500, name: '剧毒块茎', desc: '全属性+20%，毒伤上限倍率+15%' },
    ],
  },
  {
    id: 'cold_rice', name: '隔夜冷米饭', shortName: '冷米饭', rarity: 'purple', faction: 'overnight', role: '前排减伤 / 降攻',
    frontPref: true, vfxStyle: 'shield', slashColor: '#cbd5e1',
    baseAtk: 22, baseHp: 430, baseDef: 22, speed: 0.95, ultName: '结块硬扛',
    ultDesc: '常驻受到伤害降低20%；大招砸击敌方前排170%伤害并附加5秒「噎住」(目标攻击力-15%)',
    unlockShards: 5,
    passives: [
      { lv: 100, name: '紧实饭团', desc: '「噎住」降攻提升至22%' },
      { lv: 300, name: '干硬铁壳', desc: '常驻减伤提升至28%' },
      { lv: 500, name: '隔夜铁饭', desc: '全属性+20%' },
    ],
  },

  // -------------------- 2. 调料派 (2红 + 1橙 + 1紫) --------------------
  {
    id: 'laoganma', name: '老干妈女帝', shortName: '老干妈', rarity: 'red', faction: 'seasoning', role: '核心辅助 / 灼烧',
    frontPref: false, vfxStyle: 'fire', slashColor: '#f87171',
    baseAtk: 34, baseHp: 460, baseDef: 20, speed: 1.05, ultName: '红油洗地',
    ultDesc: '光环：全队+30%暴击/+25%攻击；大招全体200%伤害并附加6秒灼烧',
    unlockShards: 10,
    passives: [
      { lv: 100, name: '秘制红油', desc: '灼烧伤害提升25%' },
      { lv: 300, name: '辣味威压', desc: '全队光环攻击额外+10%' },
      { lv: 500, name: '国民女帝', desc: '全属性+20%，灼烧时长+2秒' },
    ],
  },
  {
    id: 'wasabi_tube', name: '特辣芥末管', shortName: '芥末管', rarity: 'red', faction: 'seasoning', role: '切后排刺客 / 沉默',
    frontPref: false, vfxStyle: 'backstab', slashColor: '#84cc16',
    baseAtk: 45, baseHp: 390, baseDef: 16, speed: 1.18, ultName: '直冲天灵盖',
    ultDesc: '绕过前排锁定敌方后排血量最低单位；大招320%爆发并附加2.2秒「呛鼻沉默」(禁特性/攻-25%)',
    unlockShards: 10,
    passives: [
      { lv: 100, name: '刺鼻偷袭', desc: '对后排目标暴击率额外+20%' },
      { lv: 300, name: '双倍辣根', desc: '攻击力+18%，沉默时长+0.8秒' },
      { lv: 500, name: '天灵核爆', desc: '全属性+20%，大招倍率提升至380%' },
    ],
  },
  {
    id: 'aged_douban', name: '陈年黑豆瓣', shortName: '黑豆瓣', rarity: 'orange', faction: 'seasoning', role: '灼烧引爆 / 副C',
    frontPref: false, vfxStyle: 'fire', slashColor: '#f97316',
    baseAtk: 34, baseHp: 430, baseDef: 18, speed: 1.02, ultName: '酱香爆燃',
    ultDesc: '大招打击敌方前排全体190%伤害；若目标带有灼烧，立即引爆额外造成180%烈焰伤害(不消灼烧)',
    unlockShards: 8,
    passives: [
      { lv: 100, name: '烈火红酱', desc: '灼烧引爆倍率提升至230%' },
      { lv: 300, name: '滚油浸透', desc: '普攻有40%概率附加4秒灼烧' },
      { lv: 500, name: '酱魂焚天', desc: '全属性+20%，攻击力额外+15%' },
    ],
  },
  {
    id: 'half_soysauce', name: '半瓶生抽', shortName: '半瓶生抽', rarity: 'purple', faction: 'seasoning', role: '怒气充电 / 提鲜辅',
    frontPref: false, vfxStyle: 'energy', slashColor: '#fbbf24',
    baseAtk: 21, baseHp: 370, baseDef: 16, speed: 1.15, ultName: '鲜味充能',
    ultDesc: '大招造成130%伤害，为我方攻击力最高的存活队友回复40怒气并附加5秒「提鲜」(攻击+15%)',
    unlockShards: 5,
    passives: [
      { lv: 100, name: '特级头抽', desc: '充能怒气提升至55点' },
      { lv: 300, name: '极致提鲜', desc: '提鲜攻击加成提升至22%' },
      { lv: 500, name: '鲜味永动', desc: '全属性+20%' },
    ],
  },

  // -------------------- 3. 生鲜派 (2红 + 1橙 + 1紫) --------------------
  {
    id: 'half_onion', name: '半颗洋葱', shortName: '半颗洋葱', rarity: 'red', faction: 'fresh', role: '全体控制 / 献祭',
    frontPref: true, vfxStyle: 'onion', slashColor: '#c084fc',
    baseAtk: 32, baseHp: 420, baseDef: 18, speed: 1.15, ultName: '泪流满面',
    ultDesc: '大招全体185%伤害并眩晕2.2秒；1级阵亡即可100%爆催泪弹：敌方全体眩晕2.5秒+易伤25%',
    unlockShards: 10,
    passives: [
      { lv: 100, name: '呛鼻辛素', desc: '大招附加易伤效果' },
      { lv: 300, name: '双层洋葱', desc: '控制时长+0.4秒' },
      { lv: 500, name: '催泪之王', desc: '全属性+20%，易伤提升至30%' },
    ],
  },
  {
    id: 'iced_watermelon', name: '冰镇半个西瓜', shortName: '冰镇西瓜', rarity: 'red', faction: 'fresh', role: '全体冰冻 / 控场法核',
    frontPref: false, vfxStyle: 'ice', slashColor: '#38bdf8',
    baseAtk: 40, baseHp: 430, baseDef: 19, speed: 1.04, ultName: '冰沙弹幕',
    ultDesc: '大招冰沙弹幕轰击敌方全体(185%)，40%概率冰冻1.8秒；对已晕/冻目标额外造成+40%碎冰伤害',
    unlockShards: 10,
    passives: [
      { lv: 100, name: '透心凉透', desc: '对已控目标碎冰增伤提升至+60%' },
      { lv: 300, name: '极寒瓜瓤', desc: '冰冻概率提升至55%，时长2.2秒' },
      { lv: 500, name: '盛夏冰王', desc: '全属性+20%，攻击力额外+15%' },
    ],
  },
  {
    id: 'aged_garlic', name: '独头老蒜王', shortName: '独头老蒜', rarity: 'orange', faction: 'fresh', role: '重伤克奶 / 副坦',
    frontPref: true, vfxStyle: 'poison', slashColor: '#a7f3d0',
    baseAtk: 29, baseHp: 490, baseDef: 22, speed: 1.0, ultName: '蒜香镇压',
    ultDesc: '大招冲击敌方前排全体(175%)，附加6秒「重伤」(敌方回血-60%)，并回复自身18%最大生命',
    unlockShards: 8,
    passives: [
      { lv: 100, name: '烈蒜抑菌', desc: '重伤降疗提升至75%' },
      { lv: 300, name: '独头强体', desc: '生命值+15%，自身回血提升至26%' },
      { lv: 500, name: '镇宅蒜皇', desc: '全属性+20%' },
    ],
  },
  {
    id: 'withered_scallion', name: '干瘪小葱', shortName: '干瘪小葱', rarity: 'purple', faction: 'fresh', role: '献祭挂件',
    frontPref: true, vfxStyle: 'scallion', slashColor: '#4ade80',
    baseAtk: 20, baseHp: 320, baseDef: 14, speed: 1.25, ultName: '葱花提鲜',
    ultDesc: '1级阵亡即可100%触发献祭：全队本场永久+20%攻击、+25%攻速、+20%减伤',
    unlockShards: 5,
    passives: [
      { lv: 100, name: '浓香葱油', desc: '献祭攻击加成额外+5%' },
      { lv: 300, name: '翠绿余韵', desc: '全队减伤额外+5%' },
      { lv: 500, name: '点睛之葱', desc: '全属性+20%' },
    ],
  },

  // -------------------- 4. 速食派 (2红 + 1橙 + 1紫) --------------------
  {
    id: 'shaken_cola', name: '摇晃过的冰可乐', shortName: '冰可乐', rarity: 'red', faction: 'fastfood', role: '单体爆发 / 核爆',
    frontPref: false, vfxStyle: 'cola', slashColor: '#f59e0b',
    baseAtk: 46, baseHp: 410, baseDef: 16, speed: 0.98, ultName: '开盖喷射',
    ultDesc: '锁定Boss/高血目标；每次攻击叠1层气压，满3层自动触发420%超高倍率喷射核爆+顿帧重击',
    unlockShards: 10,
    passives: [
      { lv: 100, name: '剧烈摇晃', desc: '喷射暴击率额外+15%' },
      { lv: 300, name: '高压瓶盖', desc: '喷射倍率提升至460%' },
      { lv: 500, name: '冰镇核爆', desc: '全属性+20%，攻击速度+12%' },
    ],
  },
  {
    id: 'canned_spam', name: '铁皮午餐肉', shortName: '午餐肉', rarity: 'red', faction: 'fastfood', role: '叠攻战神 / 持久核心',
    frontPref: false, vfxStyle: 'slash', slashColor: '#fb7185',
    baseAtk: 41, baseHp: 470, baseDef: 21, speed: 1.06, ultName: '铁皮连切',
    ultDesc: '每次出手永久为全队叠+6%攻击(上限10层)；大招随机连斩3段(每段140%，单体Boss可吃满)',
    unlockShards: 10,
    passives: [
      { lv: 100, name: '高能肉脂', desc: '单层全队加攻提升至+8%(上限+80%)' },
      { lv: 300, name: '四片连切', desc: '大招切片连斩升级为4段' },
      { lv: 500, name: '罐头战神', desc: '全属性+20%，攻击速度+12%' },
    ],
  },
  {
    id: 'expired_yogurt', name: '过期酸奶', shortName: '过期酸奶', rarity: 'orange', faction: 'fastfood', role: '奶妈 / 群体破防',
    frontPref: false, vfxStyle: 'yogurt', slashColor: '#38bdf8',
    baseAtk: 26, baseHp: 450, baseDef: 20, speed: 1.1, ultName: '益生菌护体',
    ultDesc: '治疗血量最低的2名队友，并给敌方全体挂「腹泻」降低40%防御力6秒',
    unlockShards: 8,
    passives: [
      { lv: 100, name: '活性菌群', desc: '治疗量提升至32%最大生命' },
      { lv: 300, name: '强效发酵', desc: '降防效果提升至45%' },
      { lv: 500, name: '乳酸大师', desc: '全属性+20%，攻速+10%' },
    ],
  },
  {
    id: 'half_latiao', name: '剩半包辣条', shortName: '半包辣条', rarity: 'purple', faction: 'fastfood', role: '高速连击 / 暴击辅',
    frontPref: false, vfxStyle: 'fire', slashColor: '#ef4444',
    baseAtk: 25, baseHp: 350, baseDef: 15, speed: 1.32, ultName: '麻辣狂嚼',
    ultDesc: '全场最高攻速，普攻35%概率触发75%二连击；大招打击前排185%并提升同排队友+20%暴击(5s)',
    unlockShards: 5,
    passives: [
      { lv: 100, name: '停不下来', desc: '普攻二连击概率提升至50%' },
      { lv: 300, name: '重辣上头', desc: '同排暴击增益提升至+30%' },
      { lv: 500, name: '国民辣条', desc: '全属性+20%' },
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
