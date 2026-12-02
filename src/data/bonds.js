// ============================================================================
// 冰箱羁绊图鉴配置表（收集对应组合即永久全局生效，无需同时上阵，随组合最低星级升阶 Lv.1~Lv.3）
// 阶梯：Lv.1 全部解锁(1★) / Lv.2 全员≥3★ / Lv.3 全员≥6★(紫星)
// ============================================================================

export const BOND_STAR_LEVELS = [
  { level: 1, minStars: 1, label: 'Lv.1 初成' },
  { level: 2, minStars: 3, label: 'Lv.2 绝配' },
  { level: 3, minStars: 6, label: 'Lv.3 传世' },
];

export const HERO_BONDS = [
  {
    id: 'sichuan_hotpot',
    name: '川味红油锅',
    icon: '🌶️',
    heroes: ['laoganma', 'aged_douban', 'half_latiao'],
    tiers: [
      { atkPct: 0.08 },
      { atkPct: 0.14 },
      { atkPct: 0.22 },
    ],
    formatDesc: (eff) => `全队攻击 +${Math.round((eff.atkPct || 0) * 100)}%`,
  },
  {
    id: 'tear_board',
    name: '催泪切菜板',
    icon: '🧅',
    heroes: ['half_onion', 'withered_scallion', 'aged_garlic'],
    tiers: [
      { crit: 0.04, hpPct: 0.06 },
      { crit: 0.07, hpPct: 0.12 },
      { crit: 0.12, hpPct: 0.18 },
    ],
    formatDesc: (eff) => `全队暴击 +${Math.round((eff.crit || 0) * 100)}% · 生命 +${Math.round((eff.hpPct || 0) * 100)}%`,
  },
  {
    id: 'overnight_tanks',
    name: '隔夜硬汉团',
    icon: '🥩',
    heroes: ['zombie_meat', 'braised_trotter', 'cold_rice'],
    tiers: [
      { hpPct: 0.10, defPct: 0.08 },
      { hpPct: 0.18, defPct: 0.15 },
      { hpPct: 0.28, defPct: 0.24 },
    ],
    formatDesc: (eff) => `全队生命 +${Math.round((eff.hpPct || 0) * 100)}% · 防御 +${Math.round((eff.defPct || 0) * 100)}%`,
  },
  {
    id: 'happy_bucket',
    name: '肥宅快乐桶',
    icon: '🥤',
    heroes: ['shaken_cola', 'canned_spam', 'expired_yogurt'],
    tiers: [
      { critDmg: 0.12, atkPct: 0.06 },
      { critDmg: 0.22, atkPct: 0.12 },
      { critDmg: 0.35, atkPct: 0.18 },
    ],
    formatDesc: (eff) => `全队暴伤 +${Math.round((eff.critDmg || 0) * 100)}% · 攻击 +${Math.round((eff.atkPct || 0) * 100)}%`,
  },
  {
    id: 'ice_and_fire',
    name: '冰火两重天',
    icon: '🍉',
    heroes: ['iced_watermelon', 'laoganma'],
    tiers: [
      { atkPct: 0.07, hpPct: 0.07 },
      { atkPct: 0.13, hpPct: 0.13 },
      { atkPct: 0.20, hpPct: 0.20 },
    ],
    formatDesc: (eff) => `全队攻血 +${Math.round((eff.atkPct || 0) * 100)}%`,
  },
  {
    id: 'bioweapon_lab',
    name: '生化武器库',
    icon: '☢️',
    heroes: ['sprouted_potato', 'expired_yogurt', 'wasabi_tube'],
    tiers: [
      { atkPct: 0.09 },
      { atkPct: 0.16 },
      { atkPct: 0.24 },
    ],
    formatDesc: (eff) => `全队攻击 +${Math.round((eff.atkPct || 0) * 100)}%`,
  },
  {
    id: 'umami_kitchen',
    name: '酱香鲜味坊',
    icon: '🍶',
    heroes: ['half_soysauce', 'aged_douban', 'braised_trotter'],
    tiers: [
      { startEnergy: 5, hpPct: 0.08 },
      { startEnergy: 10, hpPct: 0.14 },
      { startEnergy: 15, hpPct: 0.20 },
    ],
    formatDesc: (eff) => `全队开局+${eff.startEnergy || 0}怒 · 生命 +${Math.round((eff.hpPct || 0) * 100)}%`,
  },
  {
    id: 'subzero_assassins',
    name: '零度刺客盟',
    icon: '⚡',
    heroes: ['wasabi_tube', 'iced_watermelon', 'shaken_cola'],
    tiers: [
      { spd: 0.05, crit: 0.04 },
      { spd: 0.09, crit: 0.07 },
      { spd: 0.14, crit: 0.10 },
    ],
    formatDesc: (eff) => `全队攻速 +${Math.round((eff.spd || 0) * 100)}% · 暴击 +${Math.round((eff.crit || 0) * 100)}%`,
  },
];
