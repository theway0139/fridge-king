import { HEROES } from '../data/heroes.js';
import { AFFIX_POOL, AFFIX_RARITIES } from '../data/equipment.js';
import { HERO_TALENT_TIERS } from '../data/talents.js';
import {
  DAILY_BOSS_TIERS,
  STAGES_PER_ZONE,
  buildStageMilestone,
  getClaimableStageMilestones,
} from '../data/stages.js';
import { BOXES, BOX_MILESTONES } from '../data/boxes.js';
import { FORMULAS, formatNum, getTodayKey } from './formulas.js';
import {
  defaultEquip,
  defaultEquipTier,
  defaultEquipAffixes,
  defaultTalents,
  normalizeEquipAffixes,
  normalizeTalents,
  formationToTeam,
  normalizeFormation,
  normalizeWishlist,
  DAILY_QUICK_IDLE_LIMIT,
  QUICK_IDLE_SECONDS,
} from './saveManager.js';

// ============================================================================
// 通用阵型索敌规则（前排 slot 0,1 优先；支持切后排与随机多段斩击）
// ============================================================================
export const pickTargets = (units, rule = 'front_single') => {
  const alive = units.filter((u) => u && u.alive);
  if (alive.length === 0) return [];

  const front = alive.filter((u) => u.slot <= 1).sort((a, b) => a.slot - b.slot);
  const back = alive.filter((u) => u.slot >= 2).sort((a, b) => a.slot - b.slot);

  switch (rule) {
    case 'all':
      return [...front, ...back];
    case 'front_all':
      return front.length > 0 ? front : back.slice(0, 2);
    case 'backLowest': {
      const pool = back.length > 0 ? back : front;
      const sorted = [...pool].sort((a, b) => a.hp - b.hp || a.slot - b.slot);
      return [sorted[0]];
    }
    case 'random3':
    case 'random4': {
      const hits = rule === 'random4' ? 4 : 3;
      const picked = [];
      for (let i = 0; i < hits; i++) {
        picked.push(alive[Math.floor(Math.random() * alive.length)]);
      }
      return picked;
    }
    case 'boss_or_highest_hp': {
      const boss = alive.find((u) => u.isBoss || u.isMiniBoss);
      if (boss) return [boss];
      const sorted = [...alive].sort((a, b) => b.hp - a.hp || a.slot - b.slot);
      return [sorted[0]];
    }
    case 'highest_max_hp': {
      const sorted = [...alive].sort((a, b) => b.maxHp - a.maxHp || a.slot - b.slot);
      return [sorted[0]];
    }
    case 'front_single':
    default:
      return front.length > 0 ? [front[0]] : [back[0]];
  }
};

// 出手顺序机制参数：开局行动条按速度排名错开；行动条排队上限防止无限溢出
const OPENING_ATB_BASE = 36;
const OPENING_ATB_STEP = 7;
const ACTION_ATB_CAP = 200;

const createHeroBattleState = (hid, slotIdx, maxHp, startEnergy = 25, critDmgBonus = 0, startAtb = 0) => ({
  id: hid,
  slot: slotIdx,
  hp: maxHp,
  maxHp,
  shield: 0,
  shieldTimer: 0,
  reflectTimer: 0,
  reflectRatio: 0,
  atkBuffTimer: 0,
  atkBuffRatio: 0,
  critBuffTimer: 0,
  critBuffRatio: 0,
  critDmgBonus,
  atb: startAtb,
  atbRate: 0,
  energy: Math.min(100, Math.max(0, startEnergy)),
  alive: true,
  berserked: false,
  colaStacks: 0,
  frozen: 0,
});

// ============================================================================
// 战败智能诊断生成（引导前排布阵献祭、护盾坦、极限单核与特性克制）
// ============================================================================
export const buildBossFailHint = (save, reason = 'timeout', monsterTrait = null) => {
  if (monsterTrait?.counterTip) {
    return `💡 Boss特性【${monsterTrait.icon}${monsterTrait.name}】：${monsterTrait.counterTip}`;
  }

  const formation = normalizeFormation(save.formation, save.team, save.heroes);
  const frontSlots = [formation[0], formation[1]];
  const highLvHeroes = Object.entries(save.heroes || {})
    .filter(([, h]) => h && h.unlocked && (h.level || 1) >= 15);
  const hasSacrificeInFront = frontSlots.includes('half_onion') || frontSlots.includes('withered_scallion');

  if (reason === 'wipe') {
    if (save.heroes?.braised_trotter?.unlocked && !frontSlots.includes('braised_trotter')) {
      return '💡 前排扛不住：点右下角【布阵】把【三天老卤猪蹄】放前排开护盾+反伤稳住战线！';
    }
    if (save.heroes?.half_onion?.unlocked && !frontSlots.includes('half_onion')) {
      return '💡 前排扛不住：点右下角【布阵】把【半颗洋葱】放到前排1号位，阵亡群体眩晕+易伤保护主C！';
    }
    if (save.heroes?.withered_scallion?.unlocked && !frontSlots.includes('withered_scallion')) {
      return '💡 前排扛不住：点【布阵】把1级【干瘪小葱】放到前排1号位献祭，全队+25%攻速与20%减伤！';
    }
    if (highLvHeroes.length >= 2) {
      return '💡 资源太分散：试试【无损重生】其他食材，把食盐全灌给主C（如僵尸肉）放前排锁血反杀！';
    }
    return '💡 前排扛不住：优先强化主C的「保鲜膜/铝箔纸」或挂机5分钟提升主C等级！';
  }

  if (highLvHeroes.length >= 2) {
    return '💡 输出不足：检测到多角色分散升级，点击【无损重生】收回资源，极限单养主C可瞬间破关！';
  }
  if (!hasSacrificeInFront && (save.heroes?.half_onion?.unlocked || save.heroes?.withered_scallion?.unlocked)) {
    return '💡 输出差一点：点【布阵】把1级【干瘪小葱】或【半颗洋葱】放前排献祭，给主C叠满攻速与易伤！';
  }
  return '💡 输出不足：可去「装备」页极限强化主C菜刀，或挂机/开保鲜盒攒一波升级再战！';
};

// ============================================================================
// 模块化 16 名食材大招处理器表（与 100ms Tick 循环解耦，易于无限扩展）
// ============================================================================
const HERO_ULT_HANDLERS = {
  // 1. 僵尸肉：横扫敌方前排全体 + 狂暴高额吸血
  zombie_meat({ engine, save, st, stats, effAtk, heroLv, hooks }) {
    const targets = pickTargets(engine.state.enemies, 'front_all');
    const ultCritMult = (st.berserked && heroLv >= 100) ? 2.05 : 1.8;
    const zombieLifesteal = heroLv >= 300 ? 0.55 : 0.45;
    let totalDealt = 0;
    targets.forEach((t) => {
      hooks.onEvent({
        type: 'vfx',
        vfxType: st.berserked ? 'zombie_berserk_slash' : 'zombie_slash',
        heroId: 'zombie_meat',
        targetEnemyUid: t.uid,
        heavy: true,
      });
      totalDealt += engine.applyDamageToEnemy(save, t, effAtk * 3.1, false, stats.crit, ultCritMult, hooks, st);
    });
    if (st.berserked && totalDealt > 0) {
      const heal = Math.floor(totalDealt * zombieLifesteal);
      st.hp = Math.min(st.maxHp, st.hp + heal);
      hooks.onEvent({ type: 'floater', text: `+${formatNum(heal)}`, floaterType: 'heal', heroId: 'zombie_meat' });
    }
  },

  // 2. 三天老卤猪蹄：砸击前排 + 自身与我方前排护盾(6s) + 反伤(5s)
  braised_trotter({ engine, save, st, stats, effAtk, heroLv, hooks }) {
    const targets = pickTargets(engine.state.enemies, 'front_all');
    targets.forEach((t) => {
      hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'braised_trotter', targetEnemyUid: t.uid, color: '#fbbf24', heavy: true });
      engine.applyDamageToEnemy(save, t, effAtk * 1.8, false, stats.crit, 1.65, hooks, st);
    });

    const shieldRatio = heroLv >= 100 ? 0.38 : 0.30;
    const reflectRatio = heroLv >= 300 ? 0.35 : 0.25;
    const shieldAmt = Math.floor(st.maxHp * shieldRatio);
    const frontAllies = Object.values(engine.state.heroStates).filter(
      (h) => h.alive && (h.slot <= 1 || h.id === 'braised_trotter')
    );
    frontAllies.forEach((ally) => {
      ally.shield = Math.min(ally.maxHp, Math.max(ally.shield || 0, shieldAmt));
      ally.shieldTimer = Math.max(ally.shieldTimer || 0, 6);
      ally.reflectTimer = Math.max(ally.reflectTimer || 0, 5);
      ally.reflectRatio = Math.max(ally.reflectRatio || 0, reflectRatio);
    });
    if (heroLv >= 500) {
      const selfHeal = Math.floor(st.maxHp * 0.15);
      st.hp = Math.min(st.maxHp, st.hp + selfHeal);
      hooks.onEvent({ type: 'floater', text: `+${formatNum(selfHeal)}`, floaterType: 'heal', heroId: 'braised_trotter' });
    }
    hooks.onEvent({
      type: 'vfx',
      vfxType: 'shield_aura',
      heroId: 'braised_trotter',
      targetHeroIds: frontAllies.map((h) => h.id),
    });
    hooks.onEvent({ type: 'floater', text: `🛡️ 肉冻护盾+反伤${Math.round(reflectRatio * 100)}%`, floaterType: 'heal', heroId: 'braised_trotter' });
  },

  // 3. 发芽土豆：锁定最高最大生命目标挂剧毒
  sprouted_potato({ engine, save, st, stats, effAtk, heroLv, hooks }) {
    const target = pickTargets(engine.state.enemies, 'highest_max_hp')[0];
    if (target) {
      target.debuffs.poison = Math.max(target.debuffs.poison, heroLv >= 100 ? 8 : 6);
      target.poisonCap = Math.floor(effAtk * (heroLv >= 500 ? 6.9 : 6.0));
      hooks.onEvent({ type: 'vfx', vfxType: 'potato_poison', heroId: 'sprouted_potato', targetEnemyUid: target.uid, heavy: true });
      engine.applyDamageToEnemy(save, target, effAtk * 1.8, false, stats.crit, 1.65, hooks, st);
    }
  },

  // 4. 隔夜冷米饭：砸击前排 + 5s「噎住」降攻
  cold_rice({ engine, save, st, stats, effAtk, heroLv, hooks }) {
    const targets = pickTargets(engine.state.enemies, 'front_all');
    const atkDownVal = heroLv >= 100 ? 0.22 : 0.15;
    targets.forEach((t) => {
      t.debuffs.atkDown = Math.max(t.debuffs.atkDown || 0, 5);
      t.atkDownRatio = Math.max(t.atkDownRatio || 0, atkDownVal);
      hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'cold_rice', targetEnemyUid: t.uid, color: '#cbd5e1', heavy: true });
      engine.applyDamageToEnemy(save, t, effAtk * 1.7, false, stats.crit, 1.65, hooks, st);
    });
    hooks.onEvent({ type: 'floater', text: `🍚 噎住降攻-${Math.round(atkDownVal * 100)}%`, floaterType: 'box', heroId: 'cold_rice' });
  },

  // 5. 老干妈女帝：全体红油洗地 + 灼烧
  laoganma({ engine, save, st, stats, effAtk, heroLv, hooks }) {
    const targets = pickTargets(engine.state.enemies, 'all');
    hooks.onEvent({
      type: 'vfx',
      vfxType: 'laoganma_ult',
      heroId: 'laoganma',
      targetEnemyUids: targets.map((t) => t.uid),
    });
    const burnDur = heroLv >= 500 ? 8 : 6;
    const burnVal = Math.floor(effAtk * (heroLv >= 100 ? 1.125 : 0.9));
    targets.forEach((t) => {
      t.debuffs.burn = Math.max(t.debuffs.burn, burnDur);
      t.burnDmg = Math.max(t.burnDmg || 0, burnVal);
      engine.applyDamageToEnemy(save, t, effAtk * 2.0, false, stats.crit, 1.65, hooks, st);
    });
  },

  // 6. 特辣芥末管：切后排血量最低目标 + 呛鼻沉默
  wasabi_tube({ engine, save, st, stats, effAtk, heroLv, hooks }) {
    const target = pickTargets(engine.state.enemies, 'backLowest')[0];
    if (!target) return;
    const ultMult = heroLv >= 500 ? 3.8 : 3.2;
    const silenceDur = heroLv >= 300 ? 3.0 : 2.2;
    const backCritBonus = (heroLv >= 100 && target.slot >= 2) ? 0.20 : 0;
    target.debuffs.silence = Math.max(target.debuffs.silence || 0, silenceDur);
    hooks.onEvent({
      type: 'vfx',
      vfxType: 'backstab_strike',
      heroId: 'wasabi_tube',
      targetEnemyUid: target.uid,
      heavy: true,
    });
    hooks.onEvent({ type: 'floater', text: '🔇 呛鼻沉默!', floaterType: 'box', targetEnemyUid: target.uid });
    engine.applyDamageToEnemy(save, target, effAtk * ultMult, false, stats.crit + backCritBonus, 1.85, hooks, st);
  },

  // 7. 陈年黑豆瓣：打敌方前排 + 引爆灼烧（不消灼烧）
  aged_douban({ engine, save, st, stats, effAtk, heroLv, hooks }) {
    const targets = pickTargets(engine.state.enemies, 'front_all');
    const detonateMult = heroLv >= 100 ? 2.3 : 1.8;
    let detonatedAny = false;
    targets.forEach((t) => {
      const hasBurn = (t.debuffs.burn || 0) > 0;
      hooks.onEvent({
        type: 'vfx',
        vfxType: hasBurn ? 'laoganma_ult' : 'normal_slash',
        heroId: 'aged_douban',
        targetEnemyUid: t.uid,
        targetEnemyUids: hasBurn ? [t.uid] : undefined,
        color: '#f97316',
        heavy: true,
      });
      engine.applyDamageToEnemy(save, t, effAtk * 1.9, false, stats.crit, 1.65, hooks, st);
      if (hasBurn && t.alive) {
        detonatedAny = true;
        engine.applyDamageToEnemy(save, t, effAtk * detonateMult, false, stats.crit + 0.15, 1.75, hooks, st);
        hooks.onEvent({ type: 'floater', text: '🔥 灼烧爆燃!', floaterType: 'ult', targetEnemyUid: t.uid });
      }
    });
    if (detonatedAny) engine.emitShake(hooks, false);
  },

  // 8. 半瓶生抽：打前排 + 给全队攻击力最高的存活队友充能与提鲜加攻
  half_soysauce({ engine, save, st, stats, effAtk, heroLv, hooks }) {
    const target = pickTargets(engine.state.enemies, 'front_single')[0];
    if (target) {
      hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'half_soysauce', targetEnemyUid: target.uid, color: '#fbbf24' });
      engine.applyDamageToEnemy(save, target, effAtk * 1.3, false, stats.crit, 1.65, hooks, st);
    }
    const colBonus = FORMULAS.getCollectionBonus(save.heroes).bonus;
    const bondBonus = FORMULAS.getBondBonuses(save.heroes);
    const aliveAllies = Object.values(engine.state.heroStates).filter((h) => h.alive);
    const others = aliveAllies.filter((h) => h.id !== 'half_soysauce');
    const pool = others.length > 0 ? others : aliveAllies;
    if (pool.length > 0) {
      pool.sort((a, b) => {
        const atkA = FORMULAS.getHeroStats(a.id, save.heroes[a.id], colBonus, bondBonus).atk;
        const atkB = FORMULAS.getHeroStats(b.id, save.heroes[b.id], colBonus, bondBonus).atk;
        return atkB - atkA;
      });
      const ally = pool[0];
      const energyGain = heroLv >= 100 ? 55 : 40;
      const atkGain = heroLv >= 300 ? 0.22 : 0.15;
      ally.energy = Math.min(100, (ally.energy || 0) + energyGain);
      ally.atkBuffTimer = Math.max(ally.atkBuffTimer || 0, 5);
      ally.atkBuffRatio = Math.max(ally.atkBuffRatio || 0, atkGain);
      hooks.onEvent({
        type: 'vfx',
        vfxType: 'energy_link',
        heroId: 'half_soysauce',
        targetHeroIds: [ally.id],
      });
      hooks.onEvent({ type: 'floater', text: `⚡ +${energyGain}怒/+${Math.round(atkGain * 100)}%攻`, floaterType: 'heal', heroId: ally.id });
    }
  },

  // 9. 半颗洋葱：敌方全体催泪眩晕 + 100级易伤
  half_onion({ engine, save, st, stats, effAtk, heroLv, hooks }) {
    const targets = pickTargets(engine.state.enemies, 'all');
    hooks.onEvent({
      type: 'vfx',
      vfxType: 'onion_ult',
      heroId: 'half_onion',
      targetEnemyUids: targets.map((t) => t.uid),
    });
    const stunDur = heroLv >= 300 ? 2.6 : 2.2;
    const vulnVal = heroLv >= 500 ? 0.30 : 0.25;
    targets.forEach((t) => {
      t.debuffs.stun = Math.max(t.debuffs.stun, stunDur);
      if (heroLv >= 100) {
        t.debuffs.vuln = Math.max(t.debuffs.vuln, 5);
        t.vulnBonus = vulnVal;
      }
      engine.applyDamageToEnemy(save, t, effAtk * 1.85, false, stats.crit, 1.65, hooks, st);
    });
  },

  // 10. 冰镇半个西瓜：全体冰沙弹幕 + 冰冻 + 对已控目标碎冰增伤
  iced_watermelon({ engine, save, st, stats, effAtk, heroLv, hooks }) {
    const targets = pickTargets(engine.state.enemies, 'all');
    const freezeChance = heroLv >= 300 ? 0.55 : 0.40;
    const freezeDur = heroLv >= 300 ? 2.2 : 1.8;
    const shatterMult = heroLv >= 100 ? 1.60 : 1.40;
    hooks.onEvent({
      type: 'vfx',
      vfxType: 'ice_barrage',
      heroId: 'iced_watermelon',
      targetEnemyUids: targets.map((t) => t.uid),
    });
    targets.forEach((t) => {
      const wasControlled = (t.debuffs.stun || 0) > 0 || (t.debuffs.freeze || 0) > 0;
      const mult = 1.85 * (wasControlled ? shatterMult : 1.0);
      engine.applyDamageToEnemy(save, t, effAtk * mult, false, stats.crit, 1.65, hooks, st);
      if (t.alive && Math.random() < freezeChance) {
        t.debuffs.freeze = Math.max(t.debuffs.freeze || 0, freezeDur);
        hooks.onEvent({ type: 'floater', text: '❄️ 冰冻!', floaterType: 'box', targetEnemyUid: t.uid });
      }
    });
  },

  // 11. 独头老蒜王：冲击敌方前排 + 重伤降疗(6s) + 自身回血
  aged_garlic({ engine, save, st, stats, effAtk, heroLv, hooks }) {
    const targets = pickTargets(engine.state.enemies, 'front_all');
    const antiHealRatio = heroLv >= 100 ? 0.75 : 0.60;
    targets.forEach((t) => {
      t.debuffs.antiHeal = Math.max(t.debuffs.antiHeal || 0, 6);
      t.antiHealRatio = Math.max(t.antiHealRatio || 0, antiHealRatio);
      hooks.onEvent({ type: 'vfx', vfxType: 'potato_poison', heroId: 'aged_garlic', targetEnemyUid: t.uid, heavy: true });
      engine.applyDamageToEnemy(save, t, effAtk * 1.75, false, stats.crit, 1.65, hooks, st);
    });
    const healPct = heroLv >= 300 ? 0.26 : 0.18;
    const healAmt = Math.floor(st.maxHp * healPct);
    st.hp = Math.min(st.maxHp, st.hp + healAmt);
    hooks.onEvent({ type: 'floater', text: `🧄 重伤+${formatNum(healAmt)}`, floaterType: 'heal', heroId: 'aged_garlic' });
  },

  // 12. 过期酸奶：治疗血量最低 2 名队友 + 敌方全体降防
  expired_yogurt({ engine, save, st, stats, effAtk, heroLv, hooks }) {
    const targets = pickTargets(engine.state.enemies, 'all');
    const defRedRatio = heroLv >= 300 ? 0.45 : 0.40;
    targets.forEach((t) => {
      t.debuffs.defDown = Math.max(t.debuffs.defDown, 6);
      t.defDownRatio = defRedRatio;
      engine.applyDamageToEnemy(save, t, effAtk * 1.35, false, stats.crit, 1.65, hooks, st);
    });
    const healPct = heroLv >= 100 ? 0.32 : 0.28;
    const healTargets = Object.values(engine.state.heroStates)
      .filter((h) => h.alive)
      .sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))
      .slice(0, 2);
    healTargets.forEach((tState) => {
      const healAmt = Math.floor(tState.maxHp * healPct);
      tState.hp = Math.min(tState.maxHp, tState.hp + healAmt);
    });
    hooks.onEvent({
      type: 'vfx',
      vfxType: 'yogurt_ult',
      heroId: 'expired_yogurt',
      targetEnemyUid: targets[0]?.uid || null,
      targetHeroIds: healTargets.map((h) => h.id),
    });
    hooks.onEvent({ type: 'floater', text: '🥛 益生菌回血+群体破防!', floaterType: 'heal', heroId: 'expired_yogurt' });
  },

  // 13. 铁皮午餐肉：随机 3/4 段切片连斩（可重复命中单体 Boss）
  canned_spam({ engine, save, st, stats, effAtk, heroLv, hooks }) {
    const rule = heroLv >= 300 ? 'random4' : 'random3';
    const targets = pickTargets(engine.state.enemies, rule);
    targets.forEach((t) => {
      if (!t.alive && engine.mode !== 'dailyBoss') return;
      hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'canned_spam', targetEnemyUid: t.uid, color: '#fb7185', heavy: true });
      engine.applyDamageToEnemy(save, t, effAtk * 1.4, false, stats.crit, 1.75, hooks, st);
    });
  },

  // 14. 剩半包辣条：打前排 + 提升自身与同排队友暴击率(5s)
  half_latiao({ engine, save, st, stats, effAtk, heroLv, hooks }) {
    const target = pickTargets(engine.state.enemies, 'front_single')[0];
    if (target) {
      hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'half_latiao', targetEnemyUid: target.uid, color: '#ef4444', heavy: true });
      engine.applyDamageToEnemy(save, target, effAtk * 1.85, false, stats.crit, 1.7, hooks, st);
    }
    const isFront = st.slot <= 1;
    const critGain = heroLv >= 300 ? 0.30 : 0.20;
    const rowAllies = Object.values(engine.state.heroStates).filter(
      (h) => h.alive && ((h.slot <= 1) === isFront)
    );
    rowAllies.forEach((ally) => {
      ally.critBuffTimer = Math.max(ally.critBuffTimer || 0, 5);
      ally.critBuffRatio = Math.max(ally.critBuffRatio || 0, critGain);
    });
    hooks.onEvent({ type: 'floater', text: `🌶️ 同排暴击+${Math.round(critGain * 100)}%`, floaterType: 'heal', heroId: 'half_latiao' });
  },
};

// 角色普攻目标选择规则（配置化映射）
const HERO_BASIC_TARGET_RULE = {
  shaken_cola: 'boss_or_highest_hp',
  sprouted_potato: 'highest_max_hp',
  wasabi_tube: 'backLowest',
};

// ============================================================================
// 1. 纯 JS 100ms 固定步长多单位战斗引擎 (无 DOM / React 依赖)
// ============================================================================
export class BattleEngine {
  constructor(initialStage = 1) {
    const squad = FORMULAS.buildEnemySquad('main', initialStage, initialStage, 0);
    this.mode = 'main'; // 'main' | 'tower' | 'dailyBoss'
    this.state = {
      formationName: squad.formationName,
      waveIndex: squad.waveIndex || 0,
      totalWaves: squad.totalWaves || 1,
      waveCooldownTicks: 0,
      pendingWaveStage: null,
      pendingWaveIdx: null,
      enemies: squad.enemies,
      timer: 30,
      dailyDamage: 0,
      microwaveEnergy: 40,
      microwaveActive: 0,
      heroStates: {},
      scallionBuff: false,
      scallionLv: 1,
      teamAtkStacks: 0,
      teamAtkPerStack: 0.06,
      tickCount: 0,
    };
  }

  getTotalEnemyHp() {
    let hp = 0;
    let maxHp = 0;
    let aliveCount = 0;
    this.state.enemies.forEach((e) => {
      maxHp += e.maxHp;
      if (e.alive) {
        hp += e.hp;
        aliveCount += 1;
      }
    });
    return { hp, maxHp: Math.max(1, maxHp), aliveCount };
  }

  getPrimaryBossTrait() {
    const boss = this.state.enemies.find((e) => (e.isBoss || e.isMiniBoss) && e.monster?.trait);
    if (boss) return boss.monster.trait;
    const firstWithTrait = this.state.enemies.find((e) => e.alive && e.monster?.trait);
    return firstWithTrait?.monster?.trait || null;
  }

  getSnapshot() {
    const heroStatesCopy = {};
    Object.keys(this.state.heroStates).forEach((hid) => {
      heroStatesCopy[hid] = { ...this.state.heroStates[hid] };
    });
    const enemiesCopy = this.state.enemies.map((e) => ({
      uid: e.uid,
      slot: e.slot,
      centered: Boolean(e.centered),
      monster: e.monster,
      hp: e.hp,
      maxHp: e.maxHp,
      alive: e.alive,
      isBoss: e.isBoss,
      isMiniBoss: e.isMiniBoss,
      debuffs: { ...e.debuffs },
    }));
    const totals = this.getTotalEnemyHp();
    // 预测接下来的出手顺序（按行动条到达 100 所需时间升序）
    const nextActors = Object.values(this.state.heroStates)
      .filter((st) => st && st.alive && (st.frozen || 0) <= 0)
      .map((st) => ({ id: st.id, slot: st.slot, eta: Math.max(0, 100 - st.atb) / Math.max(0.1, st.atbRate || 10) }))
      .sort((a, b) => (a.eta - b.eta) || (a.slot - b.slot))
      .slice(0, 3)
      .map((x) => x.id);
    return {
      mode: this.mode,
      formationName: this.state.formationName,
      waveIndex: this.state.waveIndex || 0,
      totalWaves: this.state.totalWaves || 1,
      waveCooldownTicks: this.state.waveCooldownTicks || 0,
      enemies: enemiesCopy,
      totalEnemyHp: totals.hp,
      totalEnemyMaxHp: totals.maxHp,
      aliveEnemyCount: totals.aliveCount,
      // 向下兼容汇总字段
      enemyHp: totals.hp,
      enemyMaxHp: totals.maxHp,
      timer: this.state.timer,
      dailyDamage: this.state.dailyDamage,
      microwaveEnergy: this.state.microwaveEnergy,
      microwaveActive: this.state.microwaveActive,
      heroStates: heroStatesCopy,
      monsterTrait: this.getPrimaryBossTrait(),
      teamDeadBuff: this.state.scallionBuff,
      teamAtkStacks: this.state.teamAtkStacks,
      nextActors,
    };
  }

  // 根据 5 格 formation 初始化我方上阵英雄战斗状态
  resetHeroBattleStates(save) {
    const formation = normalizeFormation(save.formation, save.team, save.heroes);
    const activeTeam = formationToTeam(formation);
    const platter = FORMULAS.getPlatterBonus(activeTeam);
    const colBonus = FORMULAS.getCollectionBonus(save.heroes).bonus;
    const bondBonus = FORMULAS.getBondBonuses(save.heroes);
    const states = {};
    const rankList = [];

    formation.forEach((hid, slotIdx) => {
      if (!hid) return;
      const hSave = save.heroes[hid];
      if (!hSave || !hSave.unlocked) return;
      const stats = FORMULAS.getHeroStats(hid, hSave, colBonus, bondBonus);
      const maxHp = Math.floor(stats.hp * (1 + platter.bonus));
      states[hid] = createHeroBattleState(hid, slotIdx, maxHp, stats.startEnergy, stats.critDmgBonus);
      rankList.push({ hid, slotIdx, spd: stats.spd });
    });

    // 确定性开局出手顺序：速度↓ → 站位↑，依次错开初始行动条
    rankList
      .sort((a, b) => (b.spd - a.spd) || (a.slotIdx - b.slotIdx))
      .forEach((r, rank) => {
        states[r.hid].atb = Math.max(0, OPENING_ATB_BASE - rank * OPENING_ATB_STEP);
      });

    this.state.heroStates = states;
    this.state.scallionBuff = false;
    this.state.scallionLv = save.heroes?.withered_scallion?.level || 1;
    this.state.teamAtkStacks = 0;
    const spamLv = save.heroes?.canned_spam?.level || 1;
    this.state.teamAtkPerStack = spamLv >= 100 ? 0.08 : 0.06;
  }

  // 切换战斗模式 / 生成敌方多怪阵型
  startBattleMode(mode, save, customStageOrFloor = null, emit = null) {
    this.mode = mode;
    const eng = this.state;
    eng.dailyDamage = 0;
    eng.waveCooldownTicks = 0;
    eng.pendingWaveStage = null;
    eng.pendingWaveIdx = null;
    this.resetHeroBattleStates(save);

    if (mode === 'main') {
      const st = customStageOrFloor ?? save.stage;
      const squad = FORMULAS.buildEnemySquad('main', st, st, 0);
      eng.formationName = squad.formationName;
      eng.waveIndex = squad.waveIndex || 0;
      eng.totalWaves = squad.totalWaves || 1;
      eng.enemies = squad.enemies;
      eng.timer = 30;
    } else if (mode === 'tower') {
      const fl = customStageOrFloor ?? save.towerFloor;
      const squad = FORMULAS.buildEnemySquad('tower', fl, save.stage);
      eng.formationName = squad.formationName;
      eng.waveIndex = 0;
      eng.totalWaves = 1;
      eng.enemies = squad.enemies;
      eng.timer = 45;
    } else if (mode === 'dailyBoss') {
      const squad = FORMULAS.buildEnemySquad('dailyBoss', save.stage, save.stage);
      eng.formationName = squad.formationName;
      eng.waveIndex = 0;
      eng.totalWaves = 1;
      eng.enemies = squad.enemies;
      eng.timer = 30;
    }

    if (emit) emit({ type: 'modeChange', mode });
    return this.getSnapshot();
  }

  // 结算每日 Boss
  finishDailyBoss(save, hooks) {
    const dmg = Math.floor(this.state.dailyDamage);
    const baseSalt = FORMULAS.getEnemyRewardSalt(save.stage);

    let bestTier = DAILY_BOSS_TIERS[0];
    DAILY_BOSS_TIERS.forEach((t) => {
      if (dmg >= t.dmg) bestTier = t;
    });

    const saltGain = Math.floor(baseSalt * bestTier.saltMult);
    const wrapsGain = bestTier.wraps;
    const vacGain = bestTier.vacuum;
    const goldGain = bestTier.gold;

    hooks.onSaveUpdate((prev) => ({
      ...prev,
      salt: prev.salt + saltGain,
      wraps: prev.wraps + wrapsGain,
      boxes: {
        ...prev.boxes,
        vacuum: prev.boxes.vacuum + vacGain,
        gold: prev.boxes.gold + goldGain,
      },
      dailyBoss: {
        ...prev.dailyBoss,
        bestDamage: Math.max(prev.dailyBoss.bestDamage, dmg),
      },
    }));

    hooks.onEvent({ type: 'sfx', sound: 'bossClear' });
    hooks.onEvent({
      type: 'dailyResult',
      result: {
        damage: dmg,
        tierLabel: bestTier.label,
        salt: saltGain,
        wraps: wrapsGain,
        vacuum: vacGain,
        gold: goldGain,
      },
    });
    this.startBattleMode('main', save, null, hooks.onEvent);
  }

  // 敌方全灭结算
  handleSquadVictory(save, hooks) {
    const mode = this.mode;

    if (mode === 'tower') {
      const reward = FORMULAS.getTowerReward(save.towerFloor);
      hooks.onEvent({ type: 'sfx', sound: 'bossClear' });
      const nextFloor = save.towerFloor + 1;
      hooks.onSaveUpdate((prev) => ({
        ...prev,
        towerFloor: nextFloor,
        salt: prev.salt + reward.salt,
        wraps: prev.wraps + reward.wraps,
        boxes: { ...prev.boxes, vacuum: prev.boxes.vacuum + reward.vacuum },
      }));
      hooks.onEvent({ type: 'floater', text: `第${save.towerFloor}层全清!`, floaterType: 'ult' });
      if (reward.vacuum > 0) {
        hooks.onEvent({ type: 'floater', text: '🎁 真空保鲜盒 +1', floaterType: 'box' });
      }

      if (save.autoTower) {
        this.startBattleMode('tower', save, nextFloor, hooks.onEvent);
      } else {
        this.startBattleMode('main', save, null, hooks.onEvent);
        hooks.onEvent({ type: 'toast', message: `大扫除第 ${save.towerFloor} 层通关！` });
      }
      return true;
    }

    if (mode === 'main') {
      const eng = this.state;

      // 还有下一波怪：进入 0.5 秒（5 Tick）波次平滑过渡，保留怒气/层数并全队回血 15%
      if ((eng.waveIndex || 0) + 1 < (eng.totalWaves || 1)) {
        const nextWave = (eng.waveIndex || 0) + 1;
        Object.values(eng.heroStates).forEach((st) => {
          if (st && st.alive && st.hp < st.maxHp) {
            const heal = Math.max(1, Math.floor(st.maxHp * 0.15));
            st.hp = Math.min(st.maxHp, st.hp + heal);
          }
        });
        eng.waveCooldownTicks = 5;
        eng.pendingWaveStage = save.stage;
        eng.pendingWaveIdx = nextWave;
        eng.enemies = [];
        hooks.onEvent({
          type: 'floater',
          text: `⚡ 第 ${nextWave + 1}/${eng.totalWaves} 波来袭`,
          floaterType: 'box',
        });
        return true;
      }

      // 最后一波清空 → 正式通关结算！
      const curStage = save.stage;
      const isZoneFinal = curStage % STAGES_PER_ZONE === 0;
      const isHundred = curStage % 100 === 0;
      const isBoss = curStage % 10 === 0;
      const isMiniBoss = curStage % 5 === 0 && !isBoss;
      const saltGain = FORMULAS.getEnemyRewardSalt(curStage);
      const dropPlastic = isBoss ? 0 : (Math.random() < (isMiniBoss ? 0.55 : 0.30) ? 1 : 0);
      const dropGlass = isBoss ? 1 : 0;
      const dropVacuum = isZoneFinal ? 2 : isHundred ? 1 : 0;
      const dropGold = isZoneFinal ? 1 : 0;

      if (isBoss) {
        hooks.onEvent({ type: 'sfx', sound: 'bossClear' });
        hooks.onEvent({ type: 'bossFailDiag', tip: '' });
      }

      const nextStage = save.bossFailed ? curStage : curStage + 1;
      const curInfo = FORMULAS.getStageInfo(curStage);
      const nextInfo = FORMULAS.getStageInfo(nextStage);

      hooks.onSaveUpdate((prev) => ({
        ...prev,
        stage: nextStage,
        maxStage: Math.max(prev.maxStage, nextStage),
        salt: prev.salt + saltGain,
        boxes: {
          ...prev.boxes,
          plastic: prev.boxes.plastic + dropPlastic,
          glass: prev.boxes.glass + dropGlass,
          vacuum: prev.boxes.vacuum + dropVacuum,
          gold: prev.boxes.gold + dropGold,
        },
      }));

      // 发射非阻塞过关爽感横幅事件
      if (!save.bossFailed) {
        if (isZoneFinal) {
          hooks.onEvent({
            type: 'stageBanner',
            kind: 'zoneClear',
            title: `🏆 征服【${curInfo.zone.name}】！`,
            subtitle: nextInfo.loopNum > curInfo.loopNum
              ? `全温区制霸！踏入无尽第 ${nextInfo.loopNum} 周目 · 第 ${nextStage} 关`
              : `解锁新温区【${nextInfo.zone.name}】· 第 ${nextStage} 关`,
          });
        } else if (isHundred) {
          hooks.onEvent({
            type: 'stageBanner',
            kind: 'hundredClear',
            title: `🔥 第 ${curStage} 关 百关领主斩杀！`,
            subtitle: `额外掉落 真空盒 +1 · 进入第 ${nextStage} 关`,
          });
        } else {
          hooks.onEvent({
            type: 'stageBanner',
            kind: 'stageClear',
            title: `✅ 第 ${curStage} 关 通过！`,
            subtitle: `进入第 ${nextStage} 关 (${nextInfo.zone.name} ${nextInfo.zoneStage}/${nextInfo.stagesPerZone})`,
          });
        }
      }

      const nextSquad = FORMULAS.buildEnemySquad('main', nextStage, nextStage, 0);
      eng.formationName = nextSquad.formationName;
      eng.waveIndex = nextSquad.waveIndex || 0;
      eng.totalWaves = nextSquad.totalWaves || 1;
      eng.waveCooldownTicks = 0;
      eng.pendingWaveStage = null;
      eng.pendingWaveIdx = null;
      eng.enemies = nextSquad.enemies;
      eng.timer = 30;
      this.resetHeroBattleStates({ ...save, stage: nextStage });

      if (dropGold > 0) hooks.onEvent({ type: 'floater', text: '🏆 掉落 黄金盒 + 真空盒×2!', floaterType: 'ult' });
      else if (dropVacuum > 0) hooks.onEvent({ type: 'floater', text: '🎁 掉落 真空保鲜盒!', floaterType: 'ult' });
      else if (dropGlass > 0) hooks.onEvent({ type: 'floater', text: '掉落 玻璃保鲜盒!', floaterType: 'ult' });
      else if (dropPlastic > 0) hooks.onEvent({ type: 'floater', text: '+1 塑料盒', floaterType: 'box' });
      return true;
    }
    return false;
  }

  checkSquadVictory(save, hooks) {
    if (this.mode === 'dailyBoss') return false;
    if ((this.state.waveCooldownTicks || 0) > 0) return false;
    const anyAlive = this.state.enemies.some((e) => e.alive);
    if (!anyAlive) {
      return this.handleSquadVictory(save, hooks);
    }
    return false;
  }

  // 对指定单只敌方单位造成伤害（含阵营/女帝/小葱/午餐肉叠攻/个人增益乘区）
  applyDamageToEnemy(save, targetEnemy, rawAtk, isClick = false, heroCrit = 0.12, customCritMult = 1.65, hooks, attackerState = null) {
    if (!targetEnemy || !targetEnemy.alive) return 0;
    const eng = this.state;
    const mode = this.mode;
    const activeTeam = formationToTeam(normalizeFormation(save.formation, save.team, save.heroes));

    const hasLaoganma = activeTeam.includes('laoganma') && eng.heroStates.laoganma?.alive !== false;
    const laoganmaLv = save.heroes?.laoganma?.level || 1;
    const laoganmaAtkBonus = hasLaoganma ? (laoganmaLv >= 300 ? 0.35 : 0.25) : 0;
    const scallionAtkBonus = eng.scallionBuff ? (eng.scallionLv >= 100 ? 0.25 : 0.20) : 0;
    const spamAtkBonus = (eng.teamAtkStacks || 0) * (eng.teamAtkPerStack || 0.06);
    const selfAtkBuff = (attackerState && attackerState.atkBuffTimer > 0) ? (attackerState.atkBuffRatio || 0) : 0;
    const platter = FORMULAS.getPlatterBonus(activeTeam);

    const atkMult = 1 + platter.bonus + laoganmaAtkBonus + scallionAtkBonus + spamAtkBonus + selfAtkBuff;
    const selfCritBuff = (attackerState && attackerState.critBuffTimer > 0) ? (attackerState.critBuffRatio || 0) : 0;
    let critRate = heroCrit + (hasLaoganma ? 0.30 : 0) + selfCritBuff;
    if (eng.microwaveActive > 0) critRate = 1.0;

    let def = targetEnemy.def;
    if (targetEnemy.debuffs.defDown > 0) def *= (1 - (targetEnemy.defDownRatio || 0.4));

    const dmgMult = 1 + (targetEnemy.debuffs.vuln > 0 ? (targetEnemy.vulnBonus || 0.25) : 0);
    const effCritMult = customCritMult + (attackerState?.critDmgBonus || 0);
    const { dmg, isCrit } = FORMULAS.calcDamage(rawAtk * atkMult, def, critRate, effCritMult, dmgMult);

    if (mode === 'dailyBoss') {
      eng.dailyDamage += dmg;
    } else {
      targetEnemy.hp = Math.max(0, targetEnemy.hp - dmg);
      if (targetEnemy.hp <= 0) {
        targetEnemy.alive = false;
      }
    }

    if (eng.microwaveActive <= 0) {
      eng.microwaveEnergy = Math.min(100, eng.microwaveEnergy + (isClick ? 3.0 : 0.85));
    }

    hooks.onEvent({ type: 'enemyHit', targetEnemyUid: targetEnemy.uid, isCrit, isClick });
    hooks.onEvent({
      type: 'floater',
      targetEnemyUid: targetEnemy.uid,
      text: formatNum(dmg),
      floaterType: isCrit ? 'crit' : 'normal',
    });
    if (isCrit) this.emitShake(hooks, false);

    if (isClick) {
      hooks.onEvent({ type: 'sfx', sound: isCrit ? 'crit' : 'tap' });
    }
    return dmg;
  }

  // 仅在微波炉暴走期间触发战场微震屏
  emitShake(hooks, heavy = false) {
    if (this.state.microwaveActive > 0) {
      hooks.onEvent({ type: 'shake', heavy, duringMicrowave: true });
    }
  }

  // 点击战场砸蛋：支持点中具体某只怪物，或点击空白处砸前排首位存活怪
  tapStage(save, hooks, clickPos = null, targetEnemyUid = null) {
    const eng = this.state;
    let target = targetEnemyUid
      ? eng.enemies.find((e) => e.uid === targetEnemyUid && e.alive)
      : null;
    if (!target) {
      target = pickTargets(eng.enemies, 'front_single')[0] || null;
    }

    hooks.onEvent({ type: 'eggBounce' });
    hooks.onEvent({
      type: 'vfx',
      vfxType: 'egg_tap',
      clickPos,
      targetEnemyUid: target?.uid || null,
    });

    if (target) {
      const tapInfo = FORMULAS.getEggTapDamage(save);
      const microwaveBoost = eng.microwaveActive > 0 ? 2.0 : 1.0;
      const tapCrit = eng.microwaveActive > 0 ? 1.0 : 0.15;
      this.applyDamageToEnemy(save, target, tapInfo.total * microwaveBoost, true, tapCrit, 1.65, hooks);
      this.checkSquadVictory(save, hooks);
    }
    return this.getSnapshot();
  }

  // 微波炉加热
  activateMicrowave(hooks) {
    const eng = this.state;
    if (eng.microwaveEnergy < 100 || eng.microwaveActive > 0) return false;
    eng.microwaveEnergy = 0;
    eng.microwaveActive = 10;
    hooks.onEvent({ type: 'sfx', sound: 'microwaveDing' });
    this.emitShake(hooks, true);
    hooks.onEvent({ type: 'floater', text: '叮！微波炉高火暴走 10s', floaterType: 'ult' });
    return true;
  }

  // Boss 战败统一处理（退回刷小怪 + 智能诊断引导）
  handleMainBossFailure(save, hooks, reason) {
    const fallback = Math.max(1, save.stage - 1);
    const tip = buildBossFailHint(save, reason, this.getPrimaryBossTrait());
    hooks.onSaveUpdate((prev) => ({ ...prev, stage: fallback, bossFailed: true }));
    this.startBattleMode('main', save, fallback, hooks.onEvent);
    hooks.onEvent({
      type: 'floater',
      text: reason === 'wipe' ? '全队阵亡！退回刷小怪' : '超时！退回刷小怪',
      floaterType: 'ult',
    });
    hooks.onEvent({ type: 'bossFailDiag', reason, tip });
  }

  // 100ms 固定步长 Tick
  stepTick(save, hooks) {
    const eng = this.state;
    const mode = this.mode;
    eng.tickCount += 1;
    const dt = 0.1;

    // 0. 同关波次间 0.5 秒（5 Tick）平滑过渡，期间暂停倒计时不扣玩家 Boss 时间
    if (mode === 'main' && (eng.waveCooldownTicks || 0) > 0) {
      eng.waveCooldownTicks -= 1;
      if (eng.waveCooldownTicks <= 0) {
        const targetStage = eng.pendingWaveStage ?? save.stage;
        const targetWaveIdx = eng.pendingWaveIdx ?? ((eng.waveIndex || 0) + 1);
        const squad = FORMULAS.buildEnemySquad('main', targetStage, targetStage, targetWaveIdx);
        eng.formationName = squad.formationName;
        eng.waveIndex = squad.waveIndex || targetWaveIdx;
        eng.totalWaves = squad.totalWaves || eng.totalWaves || 1;
        eng.enemies = squad.enemies;
        eng.pendingWaveStage = null;
        eng.pendingWaveIdx = null;

        // 压轴大 Boss 波登场时触发警示横幅
        const hasBossUnit = squad.enemies.some((e) => e.isBoss);
        if (hasBossUnit) {
          const sInfo = FORMULAS.getStageInfo(targetStage);
          hooks.onEvent({
            type: 'stageBanner',
            kind: 'bossWarning',
            title: sInfo.isZoneFinalBoss
              ? `👑 温区终极霸主来袭！`
              : sInfo.isHundredBoss
              ? `🔥 百关领主降临！`
              : `⚠️ BOSS 来袭！`,
            subtitle: `第 ${targetStage} 关 · ${sInfo.name}`,
          });
        }
      }
      return this.getSnapshot();
    }

    const colBonus = FORMULAS.getCollectionBonus(save.heroes).bonus;
    const bondBonus = FORMULAS.getBondBonuses(save.heroes);

    // 1. 状态衰减（微波炉 + 我方状态/护盾/增益 + 敌方全套 Debuff）
    if (eng.microwaveActive > 0) eng.microwaveActive = Math.max(0, eng.microwaveActive - dt);
    Object.values(eng.heroStates).forEach((st) => {
      if (!st) return;
      if (st.frozen > 0) st.frozen = Math.max(0, st.frozen - dt);
      if (st.shieldTimer > 0) {
        st.shieldTimer = Math.max(0, st.shieldTimer - dt);
        if (st.shieldTimer <= 0) st.shield = 0;
      }
      if (st.reflectTimer > 0) {
        st.reflectTimer = Math.max(0, st.reflectTimer - dt);
        if (st.reflectTimer <= 0) st.reflectRatio = 0;
      }
      if (st.atkBuffTimer > 0) {
        st.atkBuffTimer = Math.max(0, st.atkBuffTimer - dt);
        if (st.atkBuffTimer <= 0) st.atkBuffRatio = 0;
      }
      if (st.critBuffTimer > 0) {
        st.critBuffTimer = Math.max(0, st.critBuffTimer - dt);
        if (st.critBuffTimer <= 0) st.critBuffRatio = 0;
      }
    });
    eng.enemies.forEach((enemy) => {
      if (!enemy.alive) return;
      ['burn', 'poison', 'defDown', 'stun', 'vuln', 'freeze', 'silence', 'antiHeal', 'atkDown'].forEach((k) => {
        if (enemy.debuffs[k] > 0) enemy.debuffs[k] = Math.max(0, enemy.debuffs[k] - dt);
      });
    });

    // 2. 倒计时逻辑（全员被眩晕或冰冻时 Boss/爬塔倒计时暂停）
    const needsTimer = mode === 'dailyBoss' || mode === 'tower' || (mode === 'main' && save.stage % 10 === 0 && !save.bossFailed);
    if (needsTimer) {
      const aliveEnemies = eng.enemies.filter((e) => e.alive);
      const allControlled = aliveEnemies.length > 0 && aliveEnemies.every((e) => (e.debuffs.stun || 0) > 0 || (e.debuffs.freeze || 0) > 0);
      if (mode === 'dailyBoss' || !allControlled) {
        eng.timer = Math.max(0, eng.timer - dt);
      }
      if (eng.timer <= 0) {
        if (mode === 'dailyBoss') {
          this.finishDailyBoss(save, hooks);
          return null;
        } else if (mode === 'tower') {
          hooks.onEvent({ type: 'floater', text: '爬塔超时！', floaterType: 'ult' });
          this.startBattleMode('main', save, null, hooks.onEvent);
          return null;
        } else {
          this.handleMainBossFailure(save, hooks, 'timeout');
          return null;
        }
      }
    }

    // 3. 每秒结算每只存活怪的持续伤害 (灼烧 / 微毒) + 我方三阶「不死冷链」每秒自愈
    if (eng.tickCount % 10 === 0) {
      Object.values(eng.heroStates).forEach((st) => {
        if (!st || !st.alive || st.hp >= st.maxHp) return;
        const hSave = save.heroes?.[st.id];
        if (!hSave?.unlocked) return;
        const hStats = FORMULAS.getHeroStats(st.id, hSave, colBonus, bondBonus);
        if ((hStats.regenPct || 0) > 0) {
          const heal = Math.max(1, Math.floor(st.maxHp * hStats.regenPct));
          st.hp = Math.min(st.maxHp, st.hp + heal);
          hooks.onEvent({ type: 'floater', text: `+${formatNum(heal)}`, floaterType: 'heal', heroId: st.id });
        }
      });

      eng.enemies.forEach((enemy) => {
        if (!enemy.alive) return;
        if (enemy.debuffs.burn > 0 && enemy.burnDmg > 0) {
          if (mode === 'dailyBoss') eng.dailyDamage += enemy.burnDmg;
          else enemy.hp = Math.max(0, enemy.hp - enemy.burnDmg);
          hooks.onEvent({
            type: 'floater',
            targetEnemyUid: enemy.uid,
            text: `灼烧 ${formatNum(enemy.burnDmg)}`,
            floaterType: 'dot',
          });
        }
        if (enemy.debuffs.poison > 0) {
          const pDmg = mode === 'dailyBoss'
            ? enemy.poisonCap
            : Math.min(enemy.poisonCap, Math.floor(enemy.maxHp * 0.025));
          if (pDmg > 0) {
            if (mode === 'dailyBoss') eng.dailyDamage += pDmg;
            else enemy.hp = Math.max(0, enemy.hp - pDmg);
            hooks.onEvent({
              type: 'floater',
              targetEnemyUid: enemy.uid,
              text: `剧毒 ${formatNum(pDmg)}`,
              floaterType: 'poison',
            });
          }
        }
        if (mode !== 'dailyBoss' && enemy.hp <= 0) {
          enemy.alive = false;
        }
      });

      if (this.checkSquadVictory(save, hooks)) return null;
    }

    // 4. 敌方各单位独立特性技能 & 独立反击（按前排优先规则攻击我方阵型）
    const formation = normalizeFormation(save.formation, save.team, save.heroes);

    // 预选本 Tick 出手的敌方单位（行动条最高且未被控制者）
    let enemyActorUid = null;
    let enemyActorAtb = 0;
    eng.enemies.forEach((e) => {
      if (!e.alive || (e.debuffs.stun || 0) > 0 || (e.debuffs.freeze || 0) > 0) return;
      const projected = Math.min(ACTION_ATB_CAP, e.atb + 4.5 * (e.monster?.trait?.id === 'swift' ? 1.35 : 1.0));
      if (projected >= 100 && projected > enemyActorAtb) {
        enemyActorAtb = projected;
        enemyActorUid = e.uid;
      }
    });

    for (let ei = 0; ei < eng.enemies.length; ei++) {
      const enemy = eng.enemies[ei];
      if (!enemy.alive || (enemy.debuffs.stun || 0) > 0 || (enemy.debuffs.freeze || 0) > 0) continue;

      const traitId = enemy.monster?.trait?.id || null;
      const isSilenced = (enemy.debuffs.silence || 0) > 0;

      // 周期性特性技能（💚油腻再生 / ❄️极寒冰封；沉默期间暂停读条）
      if (mode !== 'dailyBoss' && !isSilenced && traitId === 'regen') {
        enemy.traitTimer += dt;
        if (enemy.traitTimer >= 5.0) {
          enemy.traitTimer = 0;
          if (enemy.hp < enemy.maxHp) {
            const antiHealMult = (enemy.debuffs.antiHeal || 0) > 0
              ? Math.max(0.1, 1 - (enemy.antiHealRatio || 0.6))
              : 1.0;
            const heal = Math.max(1, Math.floor(enemy.maxHp * 0.04 * antiHealMult));
            enemy.hp = Math.min(enemy.maxHp, enemy.hp + heal);
            hooks.onEvent({ type: 'vfx', vfxType: 'enemy_regen', targetEnemyUid: enemy.uid });
            hooks.onEvent({
              type: 'floater',
              targetEnemyUid: enemy.uid,
              text: `${antiHealMult < 1 ? '🩸 ' : '💚 '}+${formatNum(heal)}`,
              floaterType: 'heal',
            });
          }
        }
      } else if (mode !== 'dailyBoss' && !isSilenced && traitId === 'freeze') {
        enemy.traitTimer += dt;
        if (enemy.traitTimer >= 6.0) {
          enemy.traitTimer = 0;
          const aliveAllies = Object.values(eng.heroStates).filter((h) => h.alive);
          if (aliveAllies.length > 0) {
            const unfrozen = aliveAllies.filter((h) => (h.frozen || 0) <= 0);
            const pool = unfrozen.length > 0 ? unfrozen : aliveAllies;
            const picked = pool[Math.floor(Math.random() * pool.length)];
            picked.frozen = 1.5;
            hooks.onEvent({ type: 'vfx', vfxType: 'enemy_freeze', enemyUid: enemy.uid, heroId: picked.id });
            hooks.onEvent({ type: 'floater', text: '❄️ 冰封!', floaterType: 'box', heroId: picked.id });
          }
        }
      }

      // 敌方独立 ATB 反击（每 Tick 仅释放队首 1 名敲击，避免多怪同帧齐砍）
      const enemySpdMult = traitId === 'swift' ? 1.35 : 1.0;
      enemy.atb = Math.min(ACTION_ATB_CAP, enemy.atb + 4.5 * enemySpdMult);
      if (enemy.atb >= 100 && enemy.uid === enemyActorUid) {
        enemy.atb -= 100;
        const allyUnits = Object.values(eng.heroStates);
        const targetAlly = pickTargets(allyUnits, 'front_single')[0];
        if (!targetAlly) continue;

        const targetId = targetAlly.id;
        const hSave = save.heroes[targetId];
        const hStats = FORMULAS.getHeroStats(targetId, hSave, colBonus, bondBonus);
        const isSpicy = traitId === 'spicy';
        const silenceAtkMult = isSilenced ? 0.75 : 1.0;
        const atkDownMult = (enemy.debuffs.atkDown || 0) > 0 ? (1 - (enemy.atkDownRatio || 0.15)) : 1.0;
        const rawEnemyAtk = enemy.atk * (isSpicy ? 1.22 : 1.0) * silenceAtkMult * atkDownMult;

        hooks.onEvent({ type: 'enemyLunge', enemyUid: enemy.uid });
        hooks.onEvent({ type: 'heroHit', heroId: targetId });
        if (isSpicy) {
          hooks.onEvent({ type: 'vfx', vfxType: 'enemy_spicy', enemyUid: enemy.uid, heroId: targetId });
        }

        const scallionRed = eng.scallionBuff ? (eng.scallionLv >= 300 ? 0.75 : 0.80) : 1.0;
        const berserkRed = (targetId === 'zombie_meat' && targetAlly.berserked) ? 0.75 : 1.0;
        const coldRiceRed = targetId === 'cold_rice' ? ((hSave?.level || 1) >= 300 ? 0.72 : 0.80) : 1.0;
        const affixTalentRed = Math.max(0.55, 1 - (hStats.dmgReduce || 0));
        const defRed = 1000 / (1000 + Math.max(0, hStats.def));
        const taken = Math.max(1, Math.floor(rawEnemyAtk * defRed * scallionRed * berserkRed * coldRiceRed * affixTalentRed));

        // 护盾反伤结算（如三天老卤猪蹄肉冻盾）
        if (targetAlly.reflectTimer > 0 && targetAlly.reflectRatio > 0 && enemy.alive) {
          const reflectDmg = Math.max(1, Math.floor(taken * targetAlly.reflectRatio));
          if (mode === 'dailyBoss') {
            eng.dailyDamage += reflectDmg;
          } else {
            enemy.hp = Math.max(0, enemy.hp - reflectDmg);
            if (enemy.hp <= 0) enemy.alive = false;
          }
          hooks.onEvent({ type: 'enemyHit', targetEnemyUid: enemy.uid });
          hooks.onEvent({ type: 'floater', targetEnemyUid: enemy.uid, text: `反伤 ${formatNum(reflectDmg)}`, floaterType: 'crit' });
          if (this.checkSquadVictory(save, hooks)) return null;
        }

        // 优先扣除护盾
        let hpLoss = taken;
        if (targetAlly.shield > 0) {
          const absorbed = Math.min(targetAlly.shield, hpLoss);
          targetAlly.shield -= absorbed;
          hpLoss -= absorbed;
          if (hpLoss <= 0) {
            hooks.onEvent({ type: 'floater', text: `🛡️ 吸收 ${formatNum(absorbed)}`, floaterType: 'box', heroId: targetId });
          }
        }

        if (hpLoss > 0) {
          hooks.onEvent({ type: 'floater', text: `-${formatNum(hpLoss)}`, floaterType: 'dot', heroId: targetId });
          const nextHp = targetAlly.hp - hpLoss;

          // 僵尸肉「吕布心魔」防秒杀锁血机制
          if (targetId === 'zombie_meat' && !targetAlly.berserked && nextHp < targetAlly.maxHp * 0.3) {
            targetAlly.berserked = true;
            targetAlly.frozen = 0;
            const lockedHp = Math.max(1, Math.floor(targetAlly.maxHp * 0.1));
            const healAmt = Math.floor(targetAlly.maxHp * 0.35);
            targetAlly.hp = Math.min(targetAlly.maxHp, lockedHp + healAmt);
            hooks.onEvent({ type: 'vfx', vfxType: 'zombie_berserk', heroId: 'zombie_meat' });
            hooks.onEvent({ type: 'floater', text: '🥩【解冻狂暴】锁血回春！', floaterType: 'ult', heroId: 'zombie_meat' });
            hooks.onEvent({ type: 'floater', text: `+${formatNum(healAmt)}`, floaterType: 'heal', heroId: 'zombie_meat' });
            hooks.onEvent({ type: 'sfx', sound: 'ult' });
          } else {
            targetAlly.hp = Math.max(0, nextHp);
          }
        }

        // 英雄阵亡亡语（1 级 100% 完整触发）
        if (targetAlly.hp <= 0) {
          targetAlly.alive = false;
          targetAlly.frozen = 0;
          targetAlly.shield = 0;

          if (targetId === 'half_onion') {
            const onionLv = hSave?.level || 1;
            const stunDur = onionLv >= 300 ? 2.9 : 2.5;
            const vulnVal = onionLv >= 500 ? 0.30 : 0.25;
            const allAliveEnemies = pickTargets(eng.enemies, 'all');
            allAliveEnemies.forEach((e) => {
              e.debuffs.stun = Math.max(e.debuffs.stun, stunDur);
              e.debuffs.vuln = Math.max(e.debuffs.vuln, 6);
              e.vulnBonus = vulnVal;
            });
            hooks.onEvent({
              type: 'vfx',
              vfxType: 'onion_death',
              heroId: 'half_onion',
              targetEnemyUids: allAliveEnemies.map((e) => e.uid),
            });
            this.emitShake(hooks, true);
            hooks.onEvent({ type: 'floater', text: '🧅 催泪献祭！敌方全体眩晕+易伤', floaterType: 'ult', heroId: 'half_onion' });
          } else if (targetId === 'withered_scallion') {
            eng.scallionBuff = true;
            eng.scallionLv = hSave?.level || 1;
            const survivors = Object.values(eng.heroStates).filter((h) => h.id !== 'withered_scallion' && h.alive).map((h) => h.id);
            hooks.onEvent({
              type: 'vfx',
              vfxType: 'scallion_sacrifice',
              heroId: 'withered_scallion',
              targetHeroIds: survivors,
            });
            hooks.onEvent({ type: 'floater', text: '🥬 葱花献祭！全队+20%攻/+25%速', floaterType: 'ult', heroId: 'withered_scallion' });
          }

          // 检测我方团灭
          const remainingAllies = Object.values(eng.heroStates).filter((h) => h.alive);
          if (remainingAllies.length === 0) {
            if (mode === 'main' && save.stage % 10 === 0 && !save.bossFailed) {
              this.handleMainBossFailure(save, hooks, 'wipe');
              return null;
            } else if (mode === 'tower') {
              hooks.onEvent({ type: 'floater', text: '爬塔全员阵亡！', floaterType: 'ult' });
              this.startBattleMode('main', save, null, hooks.onEvent);
              return null;
            } else if (mode === 'main') {
              this.startBattleMode('main', save, save.stage, hooks.onEvent);
              hooks.onEvent({ type: 'floater', text: '全员阵亡，重新挑战本关', floaterType: 'ult' });
              return null;
            }
          }
        }
      }
    }

    // 5. 我方上阵食材：行动条累积 → 出手队列排序 → 每 Tick 依次释放（模块化技能处理器）
    const globalSpd = (eng.microwaveActive > 0 ? 2.0 : 1.0) * (eng.scallionBuff ? 1.25 : 1.0);
    const anyEnemyAliveForQueue = eng.enemies.some((e) => e.alive);
    const readyQueue = [];

    for (let slotIdx = 0; slotIdx < formation.length; slotIdx++) {
      const heroId = formation[slotIdx];
      if (!heroId) continue;
      const hSave = save.heroes[heroId];
      const cfg = HEROES.find((h) => h.id === heroId);
      if (!hSave || !hSave.unlocked || !cfg) continue;

      if (!eng.heroStates[heroId]) {
        const stats = FORMULAS.getHeroStats(heroId, hSave, colBonus, bondBonus);
        eng.heroStates[heroId] = createHeroBattleState(heroId, slotIdx, stats.hp, stats.startEnergy, stats.critDmgBonus);
      }
      const st = eng.heroStates[heroId];
      st.slot = slotIdx;
      if (!st.alive || (st.frozen || 0) > 0) continue;

      const stats = FORMULAS.getHeroStats(heroId, hSave, colBonus, bondBonus);
      st.critDmgBonus = stats.critDmgBonus || 0;
      st.atbRate = stats.spd * 10 * globalSpd;
      st.atb = Math.min(ACTION_ATB_CAP, st.atb + st.atbRate);

      if (st.atb >= 100 && (mode === 'dailyBoss' || anyEnemyAliveForQueue)) {
        readyQueue.push({ heroId, slotIdx, hSave, cfg, st, stats });
      }
    }

    // 出手队列：行动条溢出值↓ → 速度↓ → 站位↑（前排优先）；未轮到者保留行动条继续排队
    readyQueue.sort((a, b) => (b.st.atb - a.st.atb) || (b.stats.spd - a.stats.spd) || (a.slotIdx - b.slotIdx));
    const maxHeroActs = eng.microwaveActive > 0 ? 2 : 1;

    for (const actor of readyQueue.slice(0, maxHeroActs)) {
      const { heroId, hSave, cfg, st, stats } = actor;
      if (!st.alive || (st.frozen || 0) > 0) continue;
      const heroLv = hSave.level || 1;

      const anyEnemyAlive = eng.enemies.some((e) => e.alive);
      if (st.atb >= 100 && (mode === 'dailyBoss' || anyEnemyAlive)) {
        st.atb -= 100;
        hooks.onEvent({ type: 'heroLunge', heroId });

        const zombieBerserkAtkMult = heroLv >= 500 ? 2.05 : 1.80;
        const zombieLifesteal = heroLv >= 300 ? 0.55 : 0.45;
        const effAtk = (heroId === 'zombie_meat' && st.berserked)
          ? stats.atk * zombieBerserkAtkMult
          : stats.atk;
        const isRed = cfg.rarity === 'red';

        // 铁皮午餐肉被动：每次出手为全队永久叠加 +6%/+8% 攻击（本场最多 10 层）
        if (heroId === 'canned_spam' && eng.teamAtkStacks < 10) {
          eng.teamAtkPerStack = heroLv >= 100 ? 0.08 : 0.06;
          eng.teamAtkStacks += 1;
          if (eng.teamAtkStacks === 1 || eng.teamAtkStacks === 5 || eng.teamAtkStacks === 10) {
            hooks.onEvent({
              type: 'floater',
              text: `🥫 全队攻+${Math.round(eng.teamAtkStacks * eng.teamAtkPerStack * 100)}% (${eng.teamAtkStacks}层)`,
              floaterType: 'heal',
              heroId: 'canned_spam',
            });
          }
        }

        // 摇晃过的冰可乐：3层气压锁定血量最高/Boss 核爆 + 50ms 顿帧
        if (heroId === 'shaken_cola') {
          st.colaStacks = (st.colaStacks || 0) + 1;
          if (st.colaStacks >= 3) {
            st.colaStacks = 0;
            st.energy = 0;
            const target = pickTargets(eng.enemies, 'boss_or_highest_hp')[0];
            if (target) {
              const colaMult = heroLv >= 300 ? 4.6 : 4.2;
              const colaCrit = stats.crit + (heroLv >= 100 ? 0.15 : 0);
              hooks.onEvent({ type: 'sfx', sound: 'ult' });
              hooks.onEvent({ type: 'vfx', vfxType: 'cola_ult', heroId: 'shaken_cola', targetEnemyUid: target.uid });
              hooks.onEvent({ type: 'hitStop', durationMs: 50, targetEnemyUid: target.uid });
              this.emitShake(hooks, true);
              hooks.onEvent({ type: 'floater', text: `🥤【开盖喷射】${Math.round(colaMult * 100)}%!`, floaterType: 'ult', targetEnemyUid: target.uid });
              this.applyDamageToEnemy(save, target, effAtk * colaMult, false, colaCrit, 1.9, hooks, st);
              if (this.checkSquadVictory(save, hooks)) return null;
            }
            continue;
          }
        }

        if (st.energy >= 100) {
          st.energy = 0;
          hooks.onEvent({ type: 'sfx', sound: 'ult' });
          this.emitShake(hooks, isRed);
          hooks.onEvent({ type: 'floater', text: `【${cfg.ultName}】`, floaterType: 'ult', heroId });

          const ultHandler = HERO_ULT_HANDLERS[heroId];
          if (ultHandler) {
            ultHandler({ engine: this, save, st, stats, effAtk, heroLv, cfg, hooks });
          } else {
            const target = pickTargets(eng.enemies, 'front_single')[0];
            if (target) {
              hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId, targetEnemyUid: target.uid, color: cfg.slashColor, heavy: true });
              this.applyDamageToEnemy(save, target, effAtk * 1.6, false, stats.crit, 1.65, hooks, st);
            }
          }

          if (this.checkSquadVictory(save, hooks)) return null;
        } else {
          // 普攻：按配置化规则索敌
          st.energy = Math.min(100, st.energy + 34);
          const rule = HERO_BASIC_TARGET_RULE[heroId] || 'front_single';
          const target = pickTargets(eng.enemies, rule)[0];
          if (target) {
            if (heroId === 'zombie_meat') {
              hooks.onEvent({
                type: 'vfx',
                vfxType: st.berserked ? 'zombie_berserk_slash' : 'zombie_slash',
                heroId: 'zombie_meat',
                targetEnemyUid: target.uid,
              });
            } else if (heroId === 'sprouted_potato') {
              hooks.onEvent({ type: 'vfx', vfxType: 'potato_poison', heroId: 'sprouted_potato', targetEnemyUid: target.uid });
            } else if (heroId === 'shaken_cola') {
              hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'shaken_cola', targetEnemyUid: target.uid, color: '#f59e0b' });
              hooks.onEvent({ type: 'vfx', vfxType: 'cola_bubble', heroId: 'shaken_cola', targetEnemyUid: target.uid });
            } else if (heroId === 'wasabi_tube') {
              hooks.onEvent({ type: 'vfx', vfxType: 'backstab_strike', heroId: 'wasabi_tube', targetEnemyUid: target.uid });
            } else {
              hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId, targetEnemyUid: target.uid, color: cfg.slashColor || '#38bdf8' });
            }

            const basicCrit = stats.crit + (heroId === 'wasabi_tube' && heroLv >= 100 && target.slot >= 2 ? 0.20 : 0);
            const dealt = this.applyDamageToEnemy(save, target, effAtk, false, basicCrit, 1.65, hooks, st);

            // 角色普攻附加效果
            if (heroId === 'zombie_meat' && st.berserked && dealt > 0) {
              st.hp = Math.min(st.maxHp, st.hp + Math.floor(dealt * zombieLifesteal));
            } else if (heroId === 'sprouted_potato') {
              target.debuffs.poison = Math.max(target.debuffs.poison, heroLv >= 100 ? 6 : 4);
              target.poisonCap = Math.floor(effAtk * (heroLv >= 500 ? 6.9 : 6.0));
            } else if (heroId === 'aged_douban' && heroLv >= 300 && target.alive && Math.random() < 0.40) {
              target.debuffs.burn = Math.max(target.debuffs.burn, 4);
              target.burnDmg = Math.max(target.burnDmg || 0, Math.floor(effAtk * 0.75));
            } else if (heroId === 'half_latiao' && target.alive) {
              const doubleChance = heroLv >= 100 ? 0.50 : 0.35;
              if (Math.random() < doubleChance) {
                hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'half_latiao', targetEnemyUid: target.uid, color: '#fb923c' });
                this.applyDamageToEnemy(save, target, effAtk * 0.75, false, basicCrit, 1.65, hooks, st);
              }
            }

            if (this.checkSquadVictory(save, hooks)) return null;
          }
        }
      }
    }

    return this.getSnapshot();
  }
}

// ============================================================================
// 2. 纯逻辑布阵、养成、无损重生与开盒状态演算 (SAVE STATE ACTIONS)
// ============================================================================

const syncFormationOnSave = (prev, nextFormation) => {
  const norm = normalizeFormation(nextFormation, null, prev.heroes);
  return {
    ...prev,
    formation: norm,
    team: formationToTeam(norm),
  };
};

// 智能一键最优 2-3 布阵（高坦/献祭位放前排 0,1；刺客/主输出/辅助放后排 2,3,4）
export const computeSmartFormation = (save) => {
  const colBonus = FORMULAS.getCollectionBonus(save.heroes).bonus;
  const bondBonus = FORMULAS.getBondBonuses(save.heroes);
  const unlocked = HEROES
    .filter((h) => save.heroes[h.id]?.unlocked)
    .map((h) => ({
      id: h.id,
      stats: FORMULAS.getHeroStats(h.id, save.heroes[h.id], colBonus, bondBonus),
      isFrontPref: Boolean(h.frontPref),
    }));

  if (unlocked.length === 0) return [null, null, null, null, null];

  // 先选出综合战力/战术价值前 5 名
  const top5 = [...unlocked]
    .sort((a, b) => (b.stats.atk * 5 + b.stats.hp * 0.35) - (a.stats.atk * 5 + a.stats.hp * 0.35))
    .slice(0, 5);

  const frontPriority = {
    braised_trotter: 0,
    half_onion: 1,
    withered_scallion: 2,
    zombie_meat: 3,
    aged_garlic: 4,
    cold_rice: 5,
  };
  const frontCandidates = top5
    .filter((u) => u.isFrontPref)
    .sort((a, b) => (frontPriority[a.id] ?? 9) - (frontPriority[b.id] ?? 9));
  const backCandidates = top5.filter((u) => !u.isFrontPref).sort((a, b) => b.stats.atk - a.stats.atk);

  const slots = [null, null, null, null, null];
  const orderedFront = [...frontCandidates];
  const orderedBack = [...backCandidates];

  // 填前排 0, 1
  for (let s = 0; s < 2; s++) {
    if (orderedFront.length > 0) slots[s] = orderedFront.shift().id;
    else if (orderedBack.length > 0) slots[s] = orderedBack.pop().id;
  }
  // 剩余全部填后排 2, 3, 4
  const rest = [...orderedBack, ...orderedFront];
  for (let s = 2; s < 5; s++) {
    if (rest.length > 0) slots[s] = rest.shift().id;
  }
  return slots;
};

export const computeBestTeam = (save) => formationToTeam(computeSmartFormation(save));

// 交换或移动两个阵位 (0~4)
export const calcSwapOrMoveSlot = (prev, fromSlot, toSlot) => {
  if (fromSlot === toSlot || fromSlot < 0 || fromSlot > 4 || toSlot < 0 || toSlot > 4) {
    return { nextSave: prev, changed: false };
  }
  const nextFormation = [...normalizeFormation(prev.formation, prev.team, prev.heroes)];
  const tmp = nextFormation[fromSlot];
  nextFormation[fromSlot] = nextFormation[toSlot];
  nextFormation[toSlot] = tmp;
  return {
    nextSave: syncFormationOnSave(prev, nextFormation),
    changed: true,
    resetBattle: true,
    sound: 'tap',
  };
};

// 将已解锁食材放入指定阵位（若已在其他位则自动互换）
export const calcAssignHeroToSlot = (prev, heroId, targetSlot) => {
  if (targetSlot < 0 || targetSlot > 4 || !prev.heroes[heroId]?.unlocked) {
    return { nextSave: prev, changed: false };
  }
  const nextFormation = [...normalizeFormation(prev.formation, prev.team, prev.heroes)];
  const existingIdx = nextFormation.indexOf(heroId);
  if (existingIdx === targetSlot) return { nextSave: prev, changed: false };

  if (existingIdx >= 0) {
    nextFormation[existingIdx] = nextFormation[targetSlot];
  }
  nextFormation[targetSlot] = heroId;
  return {
    nextSave: syncFormationOnSave(prev, nextFormation),
    changed: true,
    resetBattle: true,
    sound: 'tap',
  };
};

// 从指定阵位下阵（至少保留 1 名上阵食材）
export const calcRemoveFromSlot = (prev, slotIdx) => {
  if (slotIdx < 0 || slotIdx > 4) return { nextSave: prev, changed: false };
  const nextFormation = [...normalizeFormation(prev.formation, prev.team, prev.heroes)];
  if (!nextFormation[slotIdx]) return { nextSave: prev, changed: false };
  if (formationToTeam(nextFormation).length <= 1) {
    return { nextSave: prev, changed: false, toast: '至少保留 1 名上阵食材' };
  }
  nextFormation[slotIdx] = null;
  return {
    nextSave: syncFormationOnSave(prev, nextFormation),
    changed: true,
    resetBattle: true,
    sound: 'tap',
  };
};

// 设为前排 1 号位 (slot 0)
export const calcSetFirstSlot = (prev, heroId) => {
  return calcAssignHeroToSlot(prev, heroId, 0);
};

// 升级/突破主角鸡蛋（支持 1 / 10 / 50 / 'breakthrough'）
export const calcUpgradeEgg = (prev, modeOrTimes = 1) => {
  let { salt, wraps, eggLevel, eggBreakthrough } = prev;
  if (FORMULAS.needsBreakthrough(eggLevel, eggBreakthrough)) {
    const cost = FORMULAS.getBreakthroughCost(eggLevel);
    if (wraps < cost) return { nextSave: prev, changed: false, toast: '保鲜膜不足' };
    return {
      nextSave: { ...prev, wraps: wraps - cost, eggBreakthrough: eggBreakthrough + 1 },
      changed: true,
      sound: 'levelUp',
      toast: '主角突破成功！全局伤害 ×1.65',
    };
  }
  const maxSteps = modeOrTimes === 'breakthrough'
    ? Math.max(1, FORMULAS.getNextBreakthroughLevel(eggLevel) - eggLevel)
    : Math.max(1, Number(modeOrTimes) || 1);

  let up = 0;
  for (let i = 0; i < maxSteps; i++) {
    if (FORMULAS.needsBreakthrough(eggLevel, eggBreakthrough)) break;
    const cost = FORMULAS.getUpgradeCost(eggLevel);
    if (salt >= cost) { salt -= cost; eggLevel += 1; up++; } else break;
  }
  if (up > 0) {
    return { nextSave: { ...prev, salt, eggLevel }, changed: true, sound: 'levelUp' };
  }
  return { nextSave: prev, changed: false, toast: '食盐不足' };
};

// 升级/突破食材角色（支持 1 / 10 / 50 / 'breakthrough'）
export const calcUpgradeHero = (prev, heroId, modeOrTimes = 1) => {
  const h = prev.heroes[heroId];
  if (!h || !h.unlocked) return { nextSave: prev, changed: false };
  let { salt, wraps } = prev;
  let { level, breakthrough } = h;

  if (FORMULAS.needsBreakthrough(level, breakthrough)) {
    const cost = FORMULAS.getBreakthroughCost(level);
    if (wraps < cost) return { nextSave: prev, changed: false, toast: '保鲜膜不足' };
    const nextBt = breakthrough + 1;
    return {
      nextSave: { ...prev, wraps: wraps - cost, heroes: { ...prev.heroes, [heroId]: { ...h, breakthrough: nextBt } } },
      changed: true,
      resetBattle: true,
      sound: 'levelUp',
      toast: '突破成功！全属性 ×1.65',
    };
  }
  const maxSteps = modeOrTimes === 'breakthrough'
    ? Math.max(1, FORMULAS.getNextBreakthroughLevel(level) - level)
    : Math.max(1, Number(modeOrTimes) || 1);

  let up = 0;
  for (let i = 0; i < maxSteps; i++) {
    if (FORMULAS.needsBreakthrough(level, breakthrough)) break;
    const cost = FORMULAS.getUpgradeCost(level);
    if (salt >= cost) { salt -= cost; level += 1; up++; } else break;
  }
  if (up > 0) {
    return {
      nextSave: { ...prev, salt, heroes: { ...prev.heroes, [heroId]: { ...h, level } } },
      changed: true,
      sound: 'levelUp',
    };
  }
  return { nextSave: prev, changed: false, toast: '食盐不足' };
};

// 100% 无损重生（重置角色至 1 级/0 突破与装备 0 级/0 阶，保留星级与碎片）
export const calcRebirthHero = (prev, heroId) => {
  const h = prev.heroes[heroId];
  if (!h || !h.unlocked) return { nextSave: prev, changed: false };
  const levelRefund = FORMULAS.calcHeroRebirthRefund(h);
  const equipRefund = FORMULAS.calcEquipRebirthRefundDetail(h.equip, h.equipTier);
  const totalSalt = levelRefund.salt + equipRefund.salt;
  const totalWraps = levelRefund.wraps + equipRefund.wraps;

  if ((h.level || 1) <= 1 && (h.breakthrough || 0) <= 0 && equipRefund.salt <= 0 && equipRefund.wraps <= 0) {
    return { nextSave: prev, changed: false, toast: '当前已是 1 级初始状态，无需重生' };
  }

  return {
    nextSave: {
      ...prev,
      salt: prev.salt + totalSalt,
      wraps: prev.wraps + totalWraps,
      heroes: {
        ...prev.heroes,
        [heroId]: {
          ...h,
          level: 1,
          breakthrough: 0,
          equip: defaultEquip(),
          equipTier: defaultEquipTier(),
        },
      },
    },
    changed: true,
    resetBattle: true,
    sound: 'boxOpen',
    toast: `无损重生成功！返还 🧂${formatNum(totalSalt)}${totalWraps > 0 ? ` + 🎞️${totalWraps}` : ''}`,
  };
};

// 装备页单独 100% 无损重置四件套（含已消耗的进阶保鲜膜）
export const calcRebirthEquip = (prev, heroId) => {
  const h = prev.heroes[heroId];
  if (!h || !h.unlocked) return { nextSave: prev, changed: false };
  const refund = FORMULAS.calcEquipRebirthRefundDetail(h.equip, h.equipTier);
  if (refund.salt <= 0 && refund.wraps <= 0) {
    return { nextSave: prev, changed: false, toast: '装备均为 0 级，无需重置' };
  }
  return {
    nextSave: {
      ...prev,
      salt: prev.salt + refund.salt,
      wraps: prev.wraps + refund.wraps,
      heroes: {
        ...prev.heroes,
        [heroId]: {
          ...h,
          equip: defaultEquip(),
          equipTier: defaultEquipTier(),
        },
      },
    },
    changed: true,
    resetBattle: true,
    sound: 'boxOpen',
    toast: `装备无损重生成功！返还 🧂${formatNum(refund.salt)}${refund.wraps > 0 ? ` + 🎞️${refund.wraps}` : ''}`,
  };
};

// 一键无损换将继承（无损互换两名已解锁食材的等级、突破、四件套装备/品阶/精炼词条；保留各自星级与碎片）
export const calcInheritHero = (prev, sourceHeroId, targetHeroId) => {
  if (!sourceHeroId || !targetHeroId || sourceHeroId === targetHeroId) {
    return { nextSave: prev, changed: false };
  }
  const src = prev.heroes[sourceHeroId];
  const dst = prev.heroes[targetHeroId];
  if (!src?.unlocked || !dst?.unlocked) {
    return { nextSave: prev, changed: false, toast: '仅支持已解锁食材之间继承' };
  }

  const nextHeroes = {
    ...prev.heroes,
    [sourceHeroId]: {
      ...src,
      level: dst.level || 1,
      breakthrough: dst.breakthrough || 0,
      equip: { ...defaultEquip(), ...(dst.equip || {}) },
      equipTier: { ...defaultEquipTier(), ...(dst.equipTier || {}) },
      equipAffixes: normalizeEquipAffixes(dst.equipAffixes),
    },
    [targetHeroId]: {
      ...dst,
      level: src.level || 1,
      breakthrough: src.breakthrough || 0,
      equip: { ...defaultEquip(), ...(src.equip || {}) },
      equipTier: { ...defaultEquipTier(), ...(src.equipTier || {}) },
      equipAffixes: normalizeEquipAffixes(src.equipAffixes),
    },
  };

  // 若源角色在阵位且目标不在阵位，贴心地将目标自动换入源角色的阵位
  const nextFormation = [...normalizeFormation(prev.formation, prev.team, nextHeroes)];
  const srcSlot = nextFormation.indexOf(sourceHeroId);
  const dstSlot = nextFormation.indexOf(targetHeroId);
  if (srcSlot >= 0 && dstSlot < 0) {
    nextFormation[srcSlot] = targetHeroId;
  }

  const srcCfg = HEROES.find((x) => x.id === sourceHeroId);
  const dstCfg = HEROES.find((x) => x.id === targetHeroId);

  return {
    nextSave: {
      ...prev,
      heroes: nextHeroes,
      formation: nextFormation,
      team: formationToTeam(nextFormation),
    },
    changed: true,
    resetBattle: true,
    sound: 'boxOpen',
    toast: `无损继承成功！【${srcCfg?.shortName || sourceHeroId}】⇄【${dstCfg?.shortName || targetHeroId}】`,
  };
};

// 解锁或升星食材角色（解锁时若有空阵位自动补位，跨越星阶弹出特别提示）
export const calcStarUpOrUnlockHero = (prev, heroId) => {
  const cfg = HEROES.find((x) => x.id === heroId);
  if (!cfg) return { nextSave: prev, changed: false };
  const h = prev.heroes[heroId] || {
    unlocked: false,
    level: 1,
    stars: 1,
    shards: 0,
    breakthrough: 0,
    equip: defaultEquip(),
    equipTier: defaultEquipTier(),
    equipAffixes: defaultEquipAffixes(),
    talents: defaultTalents(),
  };
  const need = h.unlocked ? FORMULAS.getStarUpShards(h.stars) : cfg.unlockShards;
  if (h.shards < need) {
    return { nextSave: prev, changed: false, toast: `碎片不足 (${h.shards}/${need})` };
  }
  const prevTier = FORMULAS.getStarTierInfo(h.stars);
  const updated = h.unlocked
    ? { ...h, shards: h.shards - need, stars: h.stars + 1 }
    : {
        ...h,
        unlocked: true,
        shards: h.shards - need,
        level: 1,
        stars: 1,
        equip: h.equip || defaultEquip(),
        equipTier: h.equipTier || defaultEquipTier(),
        equipAffixes: normalizeEquipAffixes(h.equipAffixes),
        talents: normalizeTalents(h.talents),
      };
  const nextTier = FORMULAS.getStarTierInfo(updated.stars);
  const crossedTier = h.unlocked && nextTier.id !== prevTier.id;

  const nextHeroes = { ...prev.heroes, [heroId]: updated };
  const nextFormation = [...normalizeFormation(prev.formation, prev.team, nextHeroes)];
  if (!h.unlocked && !nextFormation.includes(heroId)) {
    const emptySlot = nextFormation.indexOf(null);
    if (emptySlot >= 0) nextFormation[emptySlot] = heroId;
  }
  return {
    nextSave: {
      ...prev,
      heroes: nextHeroes,
      formation: nextFormation,
      team: formationToTeam(nextFormation),
    },
    changed: true,
    resetBattle: true,
    sound: 'boxOpen',
    toast: !h.unlocked
      ? `解锁【${cfg.name}】！`
      : crossedTier
      ? `🌟 晋升【${nextTier.name}】！${nextTier.desc}`
      : `升至 ${nextTier.shortBadge}！全属性 ×1.32`,
  };
};

// 上阵 / 下阵切换（同步更新 formation 与 team）
export const calcToggleDeploy = (prev, heroId) => {
  const nextFormation = [...normalizeFormation(prev.formation, prev.team, prev.heroes)];
  const slotIdx = nextFormation.indexOf(heroId);
  if (slotIdx >= 0) {
    return calcRemoveFromSlot(prev, slotIdx);
  }
  const emptyIdx = nextFormation.indexOf(null);
  if (emptyIdx < 0) return { nextSave: prev, changed: false, toast: '最多上阵 5 名食材' };
  nextFormation[emptyIdx] = heroId;
  return {
    nextSave: syncFormationOnSave(prev, nextFormation),
    changed: true,
    resetBattle: true,
  };
};

// 装备槽位强化与 100/200/400 保鲜膜品阶进阶（支持 1 / 10 / 50 / 'max'）
export const calcUpgradeEquipSlot = (prev, heroId, slotId, modeOrTimes = 1) => {
  const h = prev.heroes[heroId];
  if (!h || !h.unlocked) return { nextSave: prev, changed: false };
  let { salt, wraps } = prev;
  const eq = { ...defaultEquip(), ...(h.equip || {}) };
  const eqTier = { ...defaultEquipTier(), ...(h.equipTier || {}) };

  // 先检测是否处于 100/200/400 大进阶门限
  const pendingGate = FORMULAS.getEquipAscendGate(eq[slotId], eqTier[slotId]);
  if (pendingGate) {
    if (wraps < pendingGate.wrapCost) {
      return { nextSave: prev, changed: false, toast: `保鲜膜不足 (${wraps}/${pendingGate.wrapCost})` };
    }
    wraps -= pendingGate.wrapCost;
    eqTier[slotId] = pendingGate.requiredTier;
    const newTierInfo = FORMULAS.getEquipTierInfo(slotId, eq[slotId], eqTier[slotId]);
    return {
      nextSave: {
        ...prev,
        wraps,
        heroes: { ...prev.heroes, [heroId]: { ...h, equip: eq, equipTier: eqTier } },
      },
      changed: true,
      resetBattle: true,
      sound: 'boxOpen',
      toast: `✨ 厨具进阶【${newTierInfo.label}·${newTierInfo.displayName}】属性×${newTierInfo.mult}`,
    };
  }

  const maxSteps = modeOrTimes === 'max' ? 300 : Math.max(1, Number(modeOrTimes) || 1);
  let up = 0;
  let hitGate = null;
  for (let i = 0; i < maxSteps; i++) {
    const gate = FORMULAS.getEquipAscendGate(eq[slotId], eqTier[slotId]);
    if (gate) {
      hitGate = gate;
      break;
    }
    const cost = FORMULAS.getEquipCost(eq[slotId]);
    if (salt >= cost) { salt -= cost; eq[slotId] += 1; up++; } else break;
  }
  if (up > 0) {
    const reachedGate = FORMULAS.getEquipAscendGate(eq[slotId], eqTier[slotId]);
    return {
      nextSave: { ...prev, salt, heroes: { ...prev.heroes, [heroId]: { ...h, equip: eq, equipTier: eqTier } } },
      changed: true,
      sound: 'levelUp',
      toast: reachedGate
        ? `升至 Lv.${eq[slotId]}！可消耗 🎞️${reachedGate.wrapCost} 进阶${reachedGate.targetTierName}`
        : modeOrTimes === 'max'
        ? `极限强化成功！连升 ${up} 级`
        : undefined,
    };
  }
  if (hitGate) {
    return { nextSave: prev, changed: false, toast: `需消耗 🎞️${hitGate.wrapCost} 进阶${hitGate.targetTierName}` };
  }
  return { nextSave: prev, changed: false, toast: '食盐不足' };
};

// 装备四件套一键平均强化（遇到品阶门限自动优先消耗保鲜膜进阶，否则平衡升级其他件）
export const calcUpgradeAllEquipEvenly = (prev, heroId) => {
  const h = prev.heroes[heroId];
  if (!h || !h.unlocked) return { nextSave: prev, changed: false };
  let { salt, wraps } = prev;
  const eq = { ...defaultEquip(), ...(h.equip || {}) };
  const eqTier = { ...defaultEquipTier(), ...(h.equipTier || {}) };
  const keys = ['knife', 'wrap', 'foil', 'icepack'];
  let totalUp = 0;
  let ascendedCount = 0;

  for (let step = 0; step < 200; step++) {
    keys.sort((a, b) => eq[a] - eq[b]);
    let acted = false;
    for (let k = 0; k < keys.length; k++) {
      const slot = keys[k];
      const gate = FORMULAS.getEquipAscendGate(eq[slot], eqTier[slot]);
      if (gate) {
        if (wraps >= gate.wrapCost) {
          wraps -= gate.wrapCost;
          eqTier[slot] = gate.requiredTier;
          ascendedCount += 1;
          acted = true;
          break;
        }
        continue;
      }
      const cost = FORMULAS.getEquipCost(eq[slot]);
      if (salt >= cost) {
        salt -= cost;
        eq[slot] += 1;
        totalUp += 1;
        acted = true;
        break;
      }
    }
    if (!acted) break;
  }

  if (totalUp > 0 || ascendedCount > 0) {
    return {
      nextSave: {
        ...prev,
        salt,
        wraps,
        heroes: { ...prev.heroes, [heroId]: { ...h, equip: eq, equipTier: eqTier } },
      },
      changed: true,
      resetBattle: ascendedCount > 0,
      sound: ascendedCount > 0 ? 'boxOpen' : 'levelUp',
      toast: `一键平均强化成功！${totalUp > 0 ? `共升 ${totalUp} 级` : ''}${ascendedCount > 0 ? ` 进阶 ${ascendedCount} 件厨具` : ''}`,
    };
  }
  return { nextSave: prev, changed: false, toast: '食盐或保鲜膜不足以继续强化' };
};

// 随机抽取单条精炼词条（按蓝/紫/橙/红权重）
const rollSingleAffix = () => {
  const totalWeight = AFFIX_RARITIES.reduce((sum, r) => sum + r.weight, 0);
  let r = Math.random() * totalWeight;
  let pickedRarity = AFFIX_RARITIES[0];
  for (let i = 0; i < AFFIX_RARITIES.length; i++) {
    r -= AFFIX_RARITIES[i].weight;
    if (r <= 0) {
      pickedRarity = AFFIX_RARITIES[i];
      break;
    }
  }
  const attr = AFFIX_POOL[Math.floor(Math.random() * AFFIX_POOL.length)];
  const [minM, maxM] = pickedRarity.rangeMult;
  const raw = attr.maxVal * (minM + Math.random() * (maxM - minM));
  const val = attr.isPct
    ? Math.max(0.01, Math.round(raw * 100) / 100)
    : Math.max(1, Math.round(raw));
  return {
    key: attr.key,
    rarity: pickedRarity.id,
    val,
    locked: false,
  };
};

// 厨具精炼洗炼（消耗保鲜膜洗炼所有已解锁且未锁定的词条槽）
export const calcRollEquipAffixes = (prev, heroId, slotId) => {
  const h = prev.heroes[heroId];
  if (!h || !h.unlocked) return { nextSave: prev, changed: false };
  const lv = h.equip?.[slotId] || 0;
  const tierVal = h.equipTier?.[slotId] || 0;
  const unlockedSlots = FORMULAS.getEquipRefineSlotCount(lv, tierVal);
  if (unlockedSlots <= 0) {
    return { nextSave: prev, changed: false, toast: '厨具达到 Lv.50 解锁首条精炼词条' };
  }

  const allAffixes = normalizeEquipAffixes(h.equipAffixes);
  const curList = [...(allAffixes[slotId] || [])];
  const { cost, canRoll } = FORMULAS.getEquipRefineCost(curList, unlockedSlots);
  if (!canRoll) {
    return { nextSave: prev, changed: false, toast: '所有词条均已锁定，请至少解锁 1 条再洗炼' };
  }
  if ((prev.wraps || 0) < cost) {
    return { nextSave: prev, changed: false, toast: `保鲜膜不足 (${prev.wraps || 0}/${cost})` };
  }

  let bestRarityRank = 0;
  const rankMap = { rare: 1, epic: 2, legendary: 3, mythic: 4 };
  const nextList = [];
  for (let i = 0; i < Math.max(unlockedSlots, curList.length); i++) {
    if (i < unlockedSlots) {
      if (curList[i]?.locked) {
        nextList.push(curList[i]);
      } else {
        const rolled = rollSingleAffix();
        if ((rankMap[rolled.rarity] || 0) > bestRarityRank) bestRarityRank = rankMap[rolled.rarity];
        nextList.push(rolled);
      }
    } else if (curList[i]) {
      nextList.push(curList[i]);
    }
  }
  allAffixes[slotId] = nextList;

  return {
    nextSave: {
      ...prev,
      wraps: prev.wraps - cost,
      heroes: {
        ...prev.heroes,
        [heroId]: { ...h, equipAffixes: allAffixes },
      },
    },
    changed: true,
    resetBattle: true,
    sound: bestRarityRank >= 3 ? 'boxOpen' : 'levelUp',
    toast: bestRarityRank === 4
      ? '🔥 洗出极品红词条！战力暴涨！'
      : bestRarityRank === 3
      ? '✨ 洗出传说橙词条！'
      : '精炼洗炼成功！',
  };
};

// 锁定 / 解锁单条厨具精炼词条（免费切换）
export const calcToggleAffixLock = (prev, heroId, slotId, affixIdx) => {
  const h = prev.heroes[heroId];
  if (!h || !h.unlocked) return { nextSave: prev, changed: false };
  const unlockedSlots = FORMULAS.getEquipRefineSlotCount(h.equip?.[slotId] || 0, h.equipTier?.[slotId] || 0);
  if (affixIdx < 0 || affixIdx >= unlockedSlots) return { nextSave: prev, changed: false };

  const allAffixes = normalizeEquipAffixes(h.equipAffixes);
  const curList = [...(allAffixes[slotId] || [])];
  const target = curList[affixIdx];
  if (!target) return { nextSave: prev, changed: false, toast: '该槽位尚未洗炼出词条' };

  curList[affixIdx] = { ...target, locked: !target.locked };
  allAffixes[slotId] = curList;

  return {
    nextSave: {
      ...prev,
      heroes: {
        ...prev.heroes,
        [heroId]: { ...h, equipAffixes: allAffixes },
      },
    },
    changed: true,
    sound: 'tap',
  };
};

// 选择或免费切换食材觉醒天赋（Lv.50 / 150 / 300 三层 A/B 流派）
export const calcSelectHeroTalent = (prev, heroId, tierKey, choice) => {
  const h = prev.heroes[heroId];
  if (!h || !h.unlocked) return { nextSave: prev, changed: false };
  const tier = HERO_TALENT_TIERS.find((t) => t.key === tierKey);
  if (!tier || (choice !== 'a' && choice !== 'b')) return { nextSave: prev, changed: false };
  if ((h.level || 1) < tier.unlockLv) {
    return { nextSave: prev, changed: false, toast: `需要达到 Lv.${tier.unlockLv} 才能觉醒该层天赋` };
  }
  const curTalents = normalizeTalents(h.talents);
  if (curTalents[tierKey] === choice) return { nextSave: prev, changed: false };

  const nextTalents = { ...curTalents, [tierKey]: choice };
  const branch = tier.branches[choice];
  return {
    nextSave: {
      ...prev,
      heroes: {
        ...prev.heroes,
        [heroId]: { ...h, talents: nextTalents },
      },
    },
    changed: true,
    resetBattle: true,
    sound: 'tap',
    toast: `已切换觉醒【${branch.name}】：${branch.desc}`,
  };
};

// 检测「食材」导航栏红点（存在可解锁 / 可升星 / 可突破 / 新解锁未选天赋）
export const hasHeroActionBadge = (save) => {
  if (!save?.heroes) return false;
  if (FORMULAS.needsBreakthrough(save.eggLevel, save.eggBreakthrough)) {
    if (save.wraps >= FORMULAS.getBreakthroughCost(save.eggLevel)) return true;
  }
  return HEROES.some((cfg) => {
    const h = save.heroes[cfg.id];
    if (!h) return false;
    const need = h.unlocked ? FORMULAS.getStarUpShards(h.stars) : cfg.unlockShards;
    if ((h.shards || 0) >= need) return true;
    if (h.unlocked && FORMULAS.needsBreakthrough(h.level, h.breakthrough)) {
      if (save.wraps >= FORMULAS.getBreakthroughCost(h.level)) return true;
    }
    if (h.unlocked) {
      const lv = h.level || 1;
      const tl = h.talents || {};
      for (let i = 0; i < HERO_TALENT_TIERS.length; i++) {
        const tier = HERO_TALENT_TIERS[i];
        if (lv >= tier.unlockLv && !tl[tier.key]) return true;
      }
    }
    return false;
  });
};

// 检测「装备」导航栏红点（上阵食材存在可进阶厨具，或已解锁空精炼词条槽且保鲜膜充足）
export const hasEquipActionBadge = (save) => {
  if (!save?.heroes) return false;
  const activeTeam = formationToTeam(normalizeFormation(save.formation, save.team, save.heroes));
  return activeTeam.some((hid) => {
    const h = save.heroes[hid];
    if (!h?.unlocked) return false;
    return ['knife', 'wrap', 'foil', 'icepack'].some((slot) => {
      const lv = h.equip?.[slot] || 0;
      const tierVal = h.equipTier?.[slot] || 0;
      const gate = FORMULAS.getEquipAscendGate(lv, tierVal);
      if (gate && (save.wraps || 0) >= gate.wrapCost) return true;
      const unlockedSlots = FORMULAS.getEquipRefineSlotCount(lv, tierVal);
      if (unlockedSlots > 0) {
        const affixes = h.equipAffixes?.[slot] || [];
        let hasEmptySlot = false;
        for (let i = 0; i < unlockedSlots; i++) {
          if (!affixes[i]) {
            hasEmptySlot = true;
            break;
          }
        }
        if (hasEmptySlot) {
          const refineMeta = FORMULAS.getEquipRefineCost(affixes, unlockedSlots);
          if (refineMeta.canRoll && (save.wraps || 0) >= refineMeta.cost) return true;
        }
      }
      return false;
    });
  });
};

// 检测「保鲜盒」是否存在可领取的积分循环里程碑
export const hasClaimableBoxMilestone = (save) => {
  const pts = save?.boxMilestonePts || 0;
  const claimed = Array.isArray(save?.boxMilestoneClaimed) ? save.boxMilestoneClaimed : [];
  return BOX_MILESTONES.some((m) => pts >= m.pts && !claimed.includes(m.pts));
};

// 设置或取消保鲜盒心愿食材（红将/橙将各 1 个，抽中对应稀有度时 50% 概率必出）
export const calcSetWishlist = (prev, rarity, heroId) => {
  if (rarity !== 'red' && rarity !== 'orange') return { nextSave: prev, changed: false };
  const current = normalizeWishlist(prev.wishlist);
  if (!heroId || current[rarity] === heroId) {
    if (!current[rarity]) return { nextSave: prev, changed: false };
    return {
      nextSave: { ...prev, wishlist: { ...current, [rarity]: null } },
      changed: true,
      sound: 'tap',
      toast: `已取消${rarity === 'red' ? '红将' : '橙将'}心愿单`,
    };
  }
  const cfg = HEROES.find((h) => h.id === heroId && h.rarity === rarity);
  if (!cfg) return { nextSave: prev, changed: false };
  return {
    nextSave: { ...prev, wishlist: { ...current, [rarity]: heroId } },
    changed: true,
    sound: 'tap',
    toast: `心愿已设为【${cfg.shortName || cfg.name}】(命中率 50%)`,
  };
};

// 抽取保鲜盒掉落结果（纯逻辑计算，支持红/橙心愿单 50% 命中）
export const rollBoxesOpening = (save, boxId, count) => {
  const cfg = BOXES[boxId];
  const available = save.boxes[boxId] || 0;
  const actualCount = Math.min(count, available);
  if (actualCount <= 0) return { error: '保鲜盒数量不足' };

  const wishlist = normalizeWishlist(save.wishlist);
  let totalSalt = 0;
  let totalWraps = 0;
  const shardMap = {};
  const baseSalt = FORMULAS.getEnemyRewardSalt(save.stage);

  for (let i = 0; i < actualCount; i++) {
    totalSalt += Math.floor(baseSalt * cfg.saltMult * (0.85 + Math.random() * 0.3));
    if (Math.random() < cfg.wrapChance) {
      totalWraps += cfg.wrapAmt[0] + Math.floor(Math.random() * (cfg.wrapAmt[1] - cfg.wrapAmt[0] + 1));
    }
    const r = Math.random();
    let rarity = 'purple';
    if (r < cfg.rarityWeights.red) rarity = 'red';
    else if (r < cfg.rarityWeights.red + cfg.rarityWeights.orange) rarity = 'orange';

    const pool = HEROES.filter((h) => h.rarity === rarity);
    const wishId = (rarity === 'red' || rarity === 'orange') ? wishlist[rarity] : null;
    const wishHero = wishId ? pool.find((h) => h.id === wishId) : null;

    let picked;
    if (wishHero && pool.length > 1) {
      if (Math.random() < 0.5) {
        picked = wishHero;
      } else {
        const others = pool.filter((h) => h.id !== wishHero.id);
        picked = others[Math.floor(Math.random() * others.length)];
      }
    } else {
      picked = pool[Math.floor(Math.random() * pool.length)];
    }

    const amt = cfg.shards[0] + Math.floor(Math.random() * (cfg.shards[1] - cfg.shards[0] + 1));
    shardMap[picked.id] = (shardMap[picked.id] || 0) + amt;
  }

  const addedPoints = actualCount * cfg.points;
  return {
    actualCount,
    totalSalt,
    totalWraps,
    shardMap,
    addedPoints,
    modalData: {
      boxName: cfg.name,
      count: actualCount,
      salt: totalSalt,
      wraps: totalWraps,
      shards: shardMap,
      pts: addedPoints,
    },
  };
};

// 将抽盒结果应用至存档
export const applyBoxesOpeningToSave = (prev, boxId, roll) => {
  const nextHeroes = { ...prev.heroes };
  Object.entries(roll.shardMap).forEach(([hid, amt]) => {
    const cur = nextHeroes[hid] || {
      unlocked: false,
      level: 1,
      stars: 1,
      shards: 0,
      breakthrough: 0,
      equip: defaultEquip(),
      equipTier: defaultEquipTier(),
      equipAffixes: defaultEquipAffixes(),
      talents: defaultTalents(),
    };
    nextHeroes[hid] = { ...cur, shards: (cur.shards || 0) + amt };
  });
  return {
    ...prev,
    salt: prev.salt + roll.totalSalt,
    wraps: prev.wraps + roll.totalWraps,
    boxes: { ...prev.boxes, [boxId]: prev.boxes[boxId] - roll.actualCount },
    boxMilestonePts: prev.boxMilestonePts + roll.addedPoints,
    heroes: nextHeroes,
  };
};

// 领取开盒积分里程碑（50/150/300/500 循环）
export const calcClaimMilestone = (prev, m) => {
  if (prev.boxMilestonePts < m.pts || prev.boxMilestoneClaimed.includes(m.pts)) {
    return { nextSave: prev, changed: false };
  }
  const saltGain = Math.floor(FORMULAS.getEnemyRewardSalt(prev.stage) * m.saltMult);
  const nextClaimed = [...prev.boxMilestoneClaimed, m.pts];
  const allClaimed = BOX_MILESTONES.every((x) => nextClaimed.includes(x.pts));
  return {
    nextSave: {
      ...prev,
      salt: prev.salt + saltGain,
      wraps: prev.wraps + m.wraps,
      boxes: {
        ...prev.boxes,
        vacuum: prev.boxes.vacuum + m.vacuum,
        gold: prev.boxes.gold + m.gold,
      },
      boxMilestonePts: allClaimed ? Math.max(0, prev.boxMilestonePts - 500) : prev.boxMilestonePts,
      boxMilestoneClaimed: allClaimed ? [] : nextClaimed,
    },
    changed: true,
    sound: 'boxOpen',
    toast: `已领取 ${m.label} 积分奖励！`,
  };
};

// 一键领取所有已达标的开盒积分里程碑（支持满 500 分循环续领）
export const calcClaimAllMilestones = (prev) => {
  let cur = prev;
  let totalSalt = 0;
  let totalWraps = 0;
  let totalVacuum = 0;
  let totalGold = 0;
  let claimCount = 0;

  for (let guard = 0; guard < 20; guard++) {
    const claimed = Array.isArray(cur.boxMilestoneClaimed) ? cur.boxMilestoneClaimed : [];
    const nextM = BOX_MILESTONES.find((m) => (cur.boxMilestonePts || 0) >= m.pts && !claimed.includes(m.pts));
    if (!nextM) break;
    const saltBefore = cur.salt || 0;
    const wrapsBefore = cur.wraps || 0;
    const vacBefore = cur.boxes?.vacuum || 0;
    const goldBefore = cur.boxes?.gold || 0;
    const res = calcClaimMilestone(cur, nextM);
    if (!res.changed) break;
    cur = res.nextSave;
    totalSalt += (cur.salt || 0) - saltBefore;
    totalWraps += (cur.wraps || 0) - wrapsBefore;
    totalVacuum += (cur.boxes?.vacuum || 0) - vacBefore;
    totalGold += (cur.boxes?.gold || 0) - goldBefore;
    claimCount += 1;
  }

  if (claimCount === 0) {
    return { nextSave: prev, changed: false, toast: '暂无可领取的积分奖励' };
  }

  return {
    nextSave: cur,
    changed: true,
    sound: 'boxOpen',
    toast: `🎉 一键领取 ${claimCount} 项积分奖励！🧂+${formatNum(totalSalt)} 🎞️+${totalWraps}${totalVacuum > 0 ? ` 真空×${totalVacuum}` : ''}${totalGold > 0 ? ` 黄金×${totalGold}` : ''}`,
  };
};

// 辅助：将指定数量红/橙将碎片发放给心愿单目标（或随机同稀有度角色）
const grantMilestoneShards = (heroesMap, wishlist, rarity, amount) => {
  if (!amount || amount <= 0) return null;
  const pool = HEROES.filter((h) => h.rarity === rarity);
  if (pool.length === 0) return null;
  const wishId = wishlist?.[rarity];
  const target = (wishId && pool.find((h) => h.id === wishId))
    || pool[Math.floor(Math.random() * pool.length)];
  const cur = heroesMap[target.id] || {
    unlocked: false,
    level: 1,
    stars: 1,
    shards: 0,
    breakthrough: 0,
    equip: defaultEquip(),
    equipTier: defaultEquipTier(),
    equipAffixes: defaultEquipAffixes(),
    talents: defaultTalents(),
  };
  heroesMap[target.id] = { ...cur, shards: (cur.shards || 0) + amount };
  return target;
};

// 领取单个主线首通里程碑礼盒
export const calcClaimStageMilestone = (prev, targetStage) => {
  const s = Math.floor(Number(targetStage) || 0);
  const cleared = Math.max(0, (prev.maxStage || 1) - 1);
  const claimed = Array.isArray(prev.claimedStageMilestones) ? prev.claimedStageMilestones : [];
  if (s < 5 || s > cleared || claimed.includes(s)) {
    return { nextSave: prev, changed: false, toast: s > cleared ? `通关第 ${s} 关后即可领取` : '该首通礼盒已领取' };
  }

  const m = buildStageMilestone(s);
  const saltGain = Math.floor(FORMULAS.getEnemyRewardSalt(Math.max(prev.stage || 1, s)) * m.saltMult);
  const nextHeroes = { ...prev.heroes };
  const wishlist = normalizeWishlist(prev.wishlist);
  const shardHints = [];
  if (m.redShards > 0) {
    const h = grantMilestoneShards(nextHeroes, wishlist, 'red', m.redShards);
    if (h) shardHints.push(`${h.shortName}+${m.redShards}片`);
  }
  if (m.orangeShards > 0) {
    const h = grantMilestoneShards(nextHeroes, wishlist, 'orange', m.orangeShards);
    if (h) shardHints.push(`${h.shortName}+${m.orangeShards}片`);
  }

  return {
    nextSave: {
      ...prev,
      salt: prev.salt + saltGain,
      wraps: prev.wraps + (m.wraps || 0),
      boxes: {
        ...prev.boxes,
        plastic: prev.boxes.plastic + (m.plastic || 0),
        glass: prev.boxes.glass + (m.glass || 0),
        vacuum: prev.boxes.vacuum + (m.vacuum || 0),
        gold: prev.boxes.gold + (m.gold || 0),
      },
      heroes: nextHeroes,
      claimedStageMilestones: [...claimed, s].sort((a, b) => a - b),
    },
    changed: true,
    sound: 'boxOpen',
    toast: `🎁 领取【第${s}关礼盒】🧂+${formatNum(saltGain)} 🎞️+${m.wraps}${shardHints.length > 0 ? ` ${shardHints.join(' ')}` : ''}`,
  };
};

// 一键领取全部已达标的主线首通里程碑礼盒
export const calcClaimAllStageMilestones = (prev) => {
  const claimed = Array.isArray(prev.claimedStageMilestones) ? prev.claimedStageMilestones : [];
  const list = getClaimableStageMilestones(prev.maxStage, claimed);
  if (list.length === 0) {
    return { nextSave: prev, changed: false, toast: '暂无可领取的首通礼盒' };
  }

  let totalSalt = 0;
  let totalWraps = 0;
  let plastic = 0;
  let glass = 0;
  let vacuum = 0;
  let gold = 0;
  const nextHeroes = { ...prev.heroes };
  const wishlist = normalizeWishlist(prev.wishlist);
  const newClaimed = [...claimed];

  list.forEach((m) => {
    totalSalt += Math.floor(FORMULAS.getEnemyRewardSalt(Math.max(prev.stage || 1, m.stage)) * m.saltMult);
    totalWraps += m.wraps || 0;
    plastic += m.plastic || 0;
    glass += m.glass || 0;
    vacuum += m.vacuum || 0;
    gold += m.gold || 0;
    if (m.redShards > 0) grantMilestoneShards(nextHeroes, wishlist, 'red', m.redShards);
    if (m.orangeShards > 0) grantMilestoneShards(nextHeroes, wishlist, 'orange', m.orangeShards);
    newClaimed.push(m.stage);
  });

  return {
    nextSave: {
      ...prev,
      salt: prev.salt + totalSalt,
      wraps: prev.wraps + totalWraps,
      boxes: {
        ...prev.boxes,
        plastic: prev.boxes.plastic + plastic,
        glass: prev.boxes.glass + glass,
        vacuum: prev.boxes.vacuum + vacuum,
        gold: prev.boxes.gold + gold,
      },
      heroes: nextHeroes,
      claimedStageMilestones: Array.from(new Set(newClaimed)).sort((a, b) => a - b),
    },
    changed: true,
    sound: 'boxOpen',
    toast: `🎉 一键领取 ${list.length} 份首通礼盒！🧂+${formatNum(totalSalt)} 🎞️+${totalWraps}`,
  };
};

// 领取在线/离线统一挂机箱收益（最低满 60 秒可领，最高累积 8 小时）
export const calcClaimIdleChest = (prev, now = Date.now()) => {
  const baseAt = Number(prev?.idleChestLastClaimAt) || now;
  const elapsedSec = Math.max(0, Math.floor((now - baseAt) / 1000));
  const reward = FORMULAS.calcOfflineRewards(elapsedSec, prev?.stage || 1);
  if (!reward) {
    return { nextSave: prev, changed: false, toast: '挂机满 1 分钟后即可领菜！' };
  }
  return {
    nextSave: {
      ...prev,
      salt: (prev.salt || 0) + reward.salt,
      boxes: {
        ...prev.boxes,
        plastic: (prev.boxes?.plastic || 0) + reward.boxes,
      },
      idleChestLastClaimAt: now,
    },
    changed: true,
    sound: 'boxOpen',
    reward,
    toast: `🧊 收菜成功！🧂+${formatNum(reward.salt)} 塑料盒+${reward.boxes}`,
  };
};

// 每日免费快速挂机（立即按当前关卡领取 2 小时收益，每日限 2 次）
export const calcQuickIdle = (prev) => {
  const today = getTodayKey();
  const prevQuick = prev?.quickIdle;
  const cur = prevQuick && prevQuick.date === today
    ? {
        date: today,
        left: Math.max(0, Math.min(DAILY_QUICK_IDLE_LIMIT, Math.floor(Number(prevQuick.left) || 0))),
      }
    : { date: today, left: DAILY_QUICK_IDLE_LIMIT };

  if (cur.left <= 0) {
    return { nextSave: prev, changed: false, toast: '今日免费快速挂机次数已用完（明日 00:00 刷新）' };
  }

  const reward = FORMULAS.calcOfflineRewards(QUICK_IDLE_SECONDS, prev?.stage || 1);
  return {
    nextSave: {
      ...prev,
      salt: (prev.salt || 0) + reward.salt,
      boxes: {
        ...prev.boxes,
        plastic: (prev.boxes?.plastic || 0) + reward.boxes,
      },
      quickIdle: {
        date: today,
        left: cur.left - 1,
      },
    },
    changed: true,
    sound: 'boxOpen',
    reward,
    toast: `⚡ 快速挂机 2 小时！🧂+${formatNum(reward.salt)} 塑料盒+${reward.boxes}`,
  };
};

// 智能生成非阻塞「下一步推荐目标」（帮助新手前 3 分钟迅速上手且不遮挡战场）
export const getSmartNextGoal = (save, battleUI, nextStageMilestone) => {
  if (!save) return null;
  const unlockedHeroes = HEROES.filter((h) => save.heroes?.[h.id]?.unlocked);
  const unlockedCount = unlockedHeroes.length;
  const formation = normalizeFormation(save.formation, save.team, save.heroes);
  const deployedCount = formation.filter(Boolean).length;
  const totalBoxes = Object.values(save.boxes || {}).reduce((a, b) => a + (b || 0), 0);
  const maxHeroLv = Math.max(1, ...unlockedHeroes.map((h) => save.heroes[h.id]?.level || 1));

  if (unlockedCount <= 1 && totalBoxes > 0) {
    return {
      id: 'open_starter_boxes',
      icon: 'box',
      label: `背包有 ${totalBoxes} 个保鲜盒，点此开盒`,
      action: 'boxes',
      tone: 'gold',
    };
  }
  if (deployedCount < Math.min(5, unlockedCount)) {
    return {
      id: 'deploy_new_hero',
      icon: 'formation',
      label: `有新食材可上阵 (${deployedCount}/${Math.min(5, unlockedCount)})，一键布阵`,
      action: 'autoFormation',
      tone: 'emerald',
    };
  }
  if (nextStageMilestone?.claimable) {
    return {
      id: 'claim_stage_milestone',
      icon: 'gift',
      label: `第 ${nextStageMilestone.milestone.stage} 关首通礼盒可领取`,
      action: 'claimStageMilestone',
      tone: 'emerald',
    };
  }
  if ((save.maxStage || 1) <= 10 && maxHeroLv < 10 && (save.salt || 0) >= FORMULAS.getUpgradeCost(maxHeroLv)) {
    return {
      id: 'upgrade_hero',
      icon: 'upgrade',
      label: '食盐充足，前往升级主力食材',
      action: 'heroes',
      tone: 'sky',
    };
  }
  if ((save.maxStage || 1) <= 10 && (battleUI?.microwaveEnergy || 0) >= 100 && (battleUI?.microwaveActive || 0) <= 0) {
    return {
      id: 'use_microwave',
      icon: 'flame',
      label: '微波炉已充能完毕，点此暴走清屏',
      action: 'microwave',
      tone: 'crimson',
    };
  }
  return null;
};

