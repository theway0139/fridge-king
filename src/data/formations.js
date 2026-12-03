import { STAGES_PER_ZONE, STAGES_PER_LOOP } from './stages.js';
import {
  ZONE_MONSTERS,
  TOWER_MONSTERS,
  MONSTER_TRAITS,
  getCycleTier,
} from './monsters.js';

// ============================================================================
// 冰箱层架透视梯形 2-3 阵型站位配置（全员落脚下方玻璃/冰面台面，近大远小、前排突出）
// slotIndex: 0,1 为前排（靠近中线，优先承伤，尺寸突出）；2,3,4 为后排（微弧错落，受前排保护）
// ============================================================================
export const ALLY_SLOTS = [
  { slot: 0, row: 'front', label: '前排上', shortLabel: '前1', xPct: 37, yPct: 55, scale: 1.04, zIndex: 16 },
  { slot: 1, row: 'front', label: '前排下', shortLabel: '前2', xPct: 38, yPct: 69, scale: 1.12, zIndex: 20 },
  { slot: 2, row: 'back', label: '后排上', shortLabel: '后3', xPct: 20, yPct: 49, scale: 0.84, zIndex: 12 },
  { slot: 3, row: 'back', label: '后排中', shortLabel: '后4', xPct: 15, yPct: 60, scale: 0.90, zIndex: 15 },
  { slot: 4, row: 'back', label: '后排下', shortLabel: '后5', xPct: 18, yPct: 71, scale: 0.96, zIndex: 18 },
];

export const ENEMY_SLOTS = [
  { slot: 0, row: 'front', label: '前排上', xPct: 63, yPct: 55, scale: 1.04, zIndex: 16 },
  { slot: 1, row: 'front', label: '前排下', xPct: 62, yPct: 69, scale: 1.12, zIndex: 20 },
  { slot: 2, row: 'back', label: '后排上', xPct: 80, yPct: 49, scale: 0.84, zIndex: 12 },
  { slot: 3, row: 'back', label: '后排中', xPct: 85, yPct: 60, scale: 0.90, zIndex: 15 },
  { slot: 4, row: 'back', label: '后排下', xPct: 82, yPct: 71, scale: 0.96, zIndex: 18 },
];

export const SOLO_BOSS_SLOT = {
  slot: 0,
  row: 'front',
  label: '中央主位',
  xPct: 73,
  yPct: 62,
  scale: 1.14,
  zIndex: 18,
};

// 全局 UI 缩放档位倍率（纯配置外置，供 html 根字号与战场精灵尺寸同步读取）
export const UI_SCALE_PRESETS = {
  normal: 1,
  large: 1.15,
  xlarge: 1.3,
};

// 战斗舞台渲染比例与多状态投影参数（纯配置外置，保障全屏/布阵/34%抽屉视窗完整无裁切）
export const BATTLE_STAGE_LAYOUT = {
  heroSpriteSize: 62,
  eggSpriteSize: 62,
  enemySpriteSizes: {
    soloBoss: 112,
    boss: 86,
    miniBoss: 72,
    mob: 58,
  },
  stageTransforms: {
    normal: {
      transform: 'translate3d(0, 0, 0) scale(1)',
      transformOrigin: '50% 60%',
    },
    formationEdit: {
      transform: 'translate3d(0, -5%, 0) scale(0.96)',
      transformOrigin: '50% 60%',
    },
    drawerOpen: {
      transform: 'translate3d(0, -38.5%, 0) scale(0.56)',
      transformOrigin: '50% 60%',
    },
    drawerFull: {
      opacity: 0,
      pointerEvents: 'none',
      transform: 'translate3d(0, 0, 0) scale(1)',
      transformOrigin: '50% 60%',
    },
  },
};

// ============================================================================
// 敌方阵型模板配置表（严格遵守总血量池 & 总攻击预算分配，绝不按人数倍增）
// ============================================================================
export const FORMATION_TEMPLATES = {
  // 新手引导：1只怪
  solo_intro: {
    id: 'solo_intro',
    name: '单兵巡逻',
    slots: [
      { slot: 0, role: 'mob', hpRatio: 1.0, atkRatio: 1.0 },
    ],
  },
  // 2前排
  duo_front: {
    id: 'duo_front',
    name: '双前排门神',
    slots: [
      { slot: 0, role: 'mob', hpRatio: 0.54, atkRatio: 0.56 },
      { slot: 1, role: 'mob', hpRatio: 0.54, atkRatio: 0.56 },
    ],
  },
  // 1前2后 锋矢阵
  trio_arrow: {
    id: 'trio_arrow',
    name: '一坦二后阵',
    slots: [
      { slot: 0, role: 'tank', hpRatio: 0.44, atkRatio: 0.42 },
      { slot: 2, role: 'mob', hpRatio: 0.33, atkRatio: 0.44 },
      { slot: 4, role: 'mob', hpRatio: 0.33, atkRatio: 0.44 },
    ],
  },
  // 2前2后 四方阵
  quad_squad: {
    id: 'quad_squad',
    name: '二前二后阵',
    slots: [
      { slot: 0, role: 'tank', hpRatio: 0.31, atkRatio: 0.35 },
      { slot: 1, role: 'tank', hpRatio: 0.31, atkRatio: 0.35 },
      { slot: 2, role: 'mob', hpRatio: 0.25, atkRatio: 0.35 },
      { slot: 4, role: 'mob', hpRatio: 0.25, atkRatio: 0.35 },
    ],
  },
  // 2前3后 满编5怪阵
  full_pack: {
    id: 'full_pack',
    name: '冰箱满编阵',
    slots: [
      { slot: 0, role: 'tank', hpRatio: 0.26, atkRatio: 0.29 },
      { slot: 1, role: 'tank', hpRatio: 0.26, atkRatio: 0.29 },
      { slot: 2, role: 'mob', hpRatio: 0.21, atkRatio: 0.28 },
      { slot: 3, role: 'mob', hpRatio: 0.21, atkRatio: 0.28 },
      { slot: 4, role: 'mob', hpRatio: 0.21, atkRatio: 0.28 },
    ],
  },
  // 每5关：精英小Boss（55%血）+ 2护卫（各22.5%血）
  mini_boss_escort: {
    id: 'mini_boss_escort',
    name: '精英护卫阵',
    slots: [
      { slot: 0, role: 'miniBoss', hpRatio: 0.55, atkRatio: 0.58 },
      { slot: 2, role: 'mob', hpRatio: 0.225, atkRatio: 0.32 },
      { slot: 4, role: 'mob', hpRatio: 0.225, atkRatio: 0.32 },
    ],
  },
  // 每10关：温区大Boss（65%血）+ 3随从（平分35%血）
  zone_boss_guard: {
    id: 'zone_boss_guard',
    name: '温区霸主阵',
    slots: [
      { slot: 0, role: 'boss', hpRatio: 0.65, atkRatio: 0.62 },
      { slot: 1, role: 'mob', hpRatio: 0.12, atkRatio: 0.24 },
      { slot: 2, role: 'mob', hpRatio: 0.115, atkRatio: 0.24 },
      { slot: 4, role: 'mob', hpRatio: 0.115, atkRatio: 0.24 },
    ],
  },
  // 每10关（早期10关）：1大Boss + 2随从
  zone_boss_early: {
    id: 'zone_boss_early',
    name: '温区首领阵',
    slots: [
      { slot: 0, role: 'boss', hpRatio: 0.65, atkRatio: 0.66 },
      { slot: 2, role: 'mob', hpRatio: 0.175, atkRatio: 0.28 },
      { slot: 4, role: 'mob', hpRatio: 0.175, atkRatio: 0.28 },
    ],
  },
  // 爬塔每10层：大扫除铁手 + 4清洁杂兵
  tower_boss_squad: {
    id: 'tower_boss_squad',
    name: '大扫除清剿阵',
    slots: [
      { slot: 0, role: 'boss', hpRatio: 0.54, atkRatio: 0.54 },
      { slot: 1, role: 'tank', hpRatio: 0.14, atkRatio: 0.22 },
      { slot: 2, role: 'mob', hpRatio: 0.12, atkRatio: 0.22 },
      { slot: 3, role: 'mob', hpRatio: 0.12, atkRatio: 0.22 },
      { slot: 4, role: 'mob', hpRatio: 0.12, atkRatio: 0.22 },
    ],
  },
};

const pickMobFromZone = (pool, idx, cycleIdx, preferTank = false) => {
  if (preferTank) {
    const tankMobs = pool.mobs.filter((m) => m.trait === 'armor' || m.trait === 'regen');
    if (tankMobs.length > 0) {
      return tankMobs[(idx + cycleIdx) % tankMobs.length];
    }
  }
  return pool.mobs[(idx + cycleIdx * 2) % pool.mobs.length];
};

// ============================================================================
// 主线关卡多波次多怪阵型解析（确定性哈希，保证同一关同波次阵型稳定一致）
// ============================================================================
export const getMainStageFormation = (stage, waveIndex = 0, totalWaves = 1) => {
  const safeStage = Math.max(1, Number(stage) || 1);
  const safeTotal = Math.max(1, Number(totalWaves) || 1);
  const safeWave = Math.max(0, Math.min(safeTotal - 1, Number(waveIndex) || 0));
  const isFinalWave = safeWave === safeTotal - 1;

  const zoneIdx = Math.floor((safeStage - 1) / STAGES_PER_ZONE) % ZONE_MONSTERS.length;
  const zoneStage = ((safeStage - 1) % STAGES_PER_ZONE) + 1;
  const subStage = ((safeStage - 1) % 10) + 1;
  const sectionIdx = Math.floor((zoneStage - 1) / 10);
  const cycleIdx = Math.floor((safeStage - 1) / STAGES_PER_LOOP);
  const cycleTier = getCycleTier(safeStage);
  const pool = ZONE_MONSTERS[zoneIdx];

  let template;
  if (isFinalWave && subStage === 10) {
    template = safeStage <= 10 ? FORMATION_TEMPLATES.zone_boss_early : FORMATION_TEMPLATES.zone_boss_guard;
  } else if (isFinalWave && subStage === 5) {
    template = FORMATION_TEMPLATES.mini_boss_escort;
  } else if (safeStage === 1 && safeWave === 0) {
    template = FORMATION_TEMPLATES.solo_intro;
  } else if (safeStage <= 2) {
    template = FORMATION_TEMPLATES.duo_front;
  } else if (!isFinalWave) {
    // 非压轴波：轻快先锋小队（随关卡与波次渐进至 2~4 怪）
    const vanguardPool = safeStage <= 5
      ? ['duo_front', 'trio_arrow']
      : safeStage <= 20
      ? ['duo_front', 'trio_arrow', 'quad_squad']
      : ['trio_arrow', 'quad_squad', 'quad_squad'];
    const key = vanguardPool[(safeStage * 5 + safeWave * 3 + cycleIdx) % vanguardPool.length];
    template = FORMATION_TEMPLATES[key];
  } else {
    // 普通关压轴波：更饱满的 3~5 怪阵型
    const regularPool = safeStage <= 5
      ? ['duo_front', 'trio_arrow']
      : safeStage <= 15
      ? ['trio_arrow', 'quad_squad']
      : ['trio_arrow', 'quad_squad', 'full_pack', 'quad_squad'];
    const key = regularPool[(safeStage * 7 + cycleIdx * 3) % regularPool.length];
    template = FORMATION_TEMPLATES[key];
  }

  const traitKeys = Object.keys(MONSTER_TRAITS);
  const units = template.slots.map((slotDef, idx) => {
    let baseMonster;
    const isBoss = slotDef.role === 'boss';
    const isMiniBoss = slotDef.role === 'miniBoss';

    if (isBoss) {
      baseMonster = zoneStage === STAGES_PER_ZONE
        ? (pool.bosses[1] || pool.bosses[0])
        : pool.bosses[(sectionIdx + cycleIdx) % pool.bosses.length];
    } else if (isMiniBoss) {
      baseMonster = pool.miniBosses[(sectionIdx + cycleIdx) % pool.miniBosses.length];
    } else {
      baseMonster = pickMobFromZone(pool, subStage - 1 + idx + safeWave * 2 + sectionIdx, cycleIdx, slotDef.role === 'tank');
    }

    // 仅主怪（Boss/小Boss）或高阶首怪自动赋予额外特性，避免小兵满屏乱触发干扰读屏
    let traitId = baseMonster.trait || null;
    if (!traitId && (zoneStage > 100 || cycleIdx >= 1) && (isBoss || isMiniBoss || (isFinalWave && idx === 0))) {
      traitId = traitKeys[(safeStage + cycleIdx + idx) % traitKeys.length];
    }
    // 普通随从仅保留被动型特性（armor/swift），避免5只怪同时放冰封/再生刷屏
    if (!isBoss && !isMiniBoss && idx > 0 && (traitId === 'freeze' || traitId === 'regen')) {
      traitId = null;
    }

    const trait = traitId ? MONSTER_TRAITS[traitId] : null;
    return {
      slot: slotDef.slot,
      role: slotDef.role,
      hpRatio: slotDef.hpRatio,
      atkRatio: slotDef.atkRatio,
      isBoss,
      isMiniBoss,
      monster: {
        ...baseMonster,
        displayName: `${cycleTier.prefix}${baseMonster.name}`,
        trait,
        cycleIdx,
        cycleTier,
      },
    };
  });

  return {
    templateId: template.id,
    formationName: template.name,
    units,
  };
};

// ============================================================================
// 爬塔「主人的大扫除」3~5 怪多变阵型解析
// ============================================================================
export const getTowerFloorFormation = (floor) => {
  const safeFloor = Math.max(1, floor || 1);
  const isBossFloor = safeFloor % 10 === 0;
  const cycleIdx = Math.floor((safeFloor - 1) / 20);

  let template;
  if (isBossFloor) {
    template = FORMATION_TEMPLATES.tower_boss_squad;
  } else {
    const towerPool = safeFloor <= 4
      ? ['trio_arrow', 'quad_squad']
      : ['trio_arrow', 'quad_squad', 'full_pack'];
    const key = towerPool[(safeFloor * 5 + cycleIdx) % towerPool.length];
    template = FORMATION_TEMPLATES[key];
  }

  const tankMobs = TOWER_MONSTERS.mobs.filter((m) => m.trait === 'armor' || m.trait === 'regen');
  const units = template.slots.map((slotDef, idx) => {
    const isBoss = slotDef.role === 'boss';
    let baseMonster;
    if (isBoss) {
      baseMonster = TOWER_MONSTERS.boss;
    } else if (slotDef.role === 'tank' && tankMobs.length > 0) {
      baseMonster = tankMobs[(safeFloor + idx) % tankMobs.length];
    } else {
      baseMonster = TOWER_MONSTERS.mobs[(safeFloor - 1 + idx * 2) % TOWER_MONSTERS.mobs.length];
    }

    let traitId = baseMonster.trait || null;
    if (!isBoss && idx > 0 && (traitId === 'freeze' || traitId === 'regen')) {
      traitId = null;
    }

    return {
      slot: slotDef.slot,
      role: slotDef.role,
      hpRatio: slotDef.hpRatio,
      atkRatio: slotDef.atkRatio,
      isBoss,
      isMiniBoss: false,
      monster: {
        ...baseMonster,
        displayName: baseMonster.name,
        trait: traitId ? MONSTER_TRAITS[traitId] : null,
        isBoss,
        cycleIdx,
      },
    };
  });

  return {
    templateId: template.id,
    formationName: template.name,
    units,
  };
};
