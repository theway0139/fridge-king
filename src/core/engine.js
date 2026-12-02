import { HEROES } from '../data/heroes.js';
import { DAILY_BOSS_TIERS } from '../data/stages.js';
import { BOXES, BOX_MILESTONES } from '../data/boxes.js';
import { FORMULAS, formatNum } from './formulas.js';
import { defaultEquip, formationToTeam, normalizeFormation } from './saveManager.js';

// ============================================================================
// 通用阵型索敌规则（前排 slot 0,1 优先；前排全灭后打后排 slot 2,3,4）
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

// ============================================================================
// 战败智能诊断生成（引导前排布阵献祭、极限单核与特性克制）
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
// 1. 纯 JS 100ms 固定步长多单位战斗引擎 (无 DOM / React 依赖)
// ============================================================================
export class BattleEngine {
  constructor(initialStage = 1) {
    const squad = FORMULAS.buildEnemySquad('main', initialStage, initialStage);
    this.mode = 'main'; // 'main' | 'tower' | 'dailyBoss'
    this.state = {
      formationName: squad.formationName,
      enemies: squad.enemies,
      timer: 30,
      dailyDamage: 0,
      microwaveEnergy: 40,
      microwaveActive: 0,
      heroStates: {}, // { [id]: { id, slot, hp, maxHp, atb, energy, alive, berserked, colaStacks, frozen } }
      scallionBuff: false,
      scallionLv: 1,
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
    return {
      mode: this.mode,
      formationName: this.state.formationName,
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
    };
  }

  // 根据 5 格 formation 初始化我方上阵英雄战斗状态
  resetHeroBattleStates(save) {
    const formation = normalizeFormation(save.formation, save.team, save.heroes);
    const activeTeam = formationToTeam(formation);
    const platter = FORMULAS.getPlatterBonus(activeTeam);
    const states = {};

    formation.forEach((hid, slotIdx) => {
      if (!hid) return;
      const hSave = save.heroes[hid];
      if (!hSave || !hSave.unlocked) return;
      const stats = FORMULAS.getHeroStats(hid, hSave);
      const maxHp = Math.floor(stats.hp * (1 + platter.bonus));
      states[hid] = {
        id: hid,
        slot: slotIdx,
        hp: maxHp,
        maxHp,
        atb: Math.random() * 32,
        energy: 25,
        alive: true,
        berserked: false,
        colaStacks: 0,
        frozen: 0,
      };
    });

    this.state.heroStates = states;
    this.state.scallionBuff = false;
    this.state.scallionLv = save.heroes?.withered_scallion?.level || 1;
  }

  // 切换战斗模式 / 生成敌方多怪阵型
  startBattleMode(mode, save, customStageOrFloor = null, emit = null) {
    this.mode = mode;
    const eng = this.state;
    eng.dailyDamage = 0;
    this.resetHeroBattleStates(save);

    if (mode === 'main') {
      const st = customStageOrFloor ?? save.stage;
      const squad = FORMULAS.buildEnemySquad('main', st, st);
      eng.formationName = squad.formationName;
      eng.enemies = squad.enemies;
      eng.timer = 30;
    } else if (mode === 'tower') {
      const fl = customStageOrFloor ?? save.towerFloor;
      const squad = FORMULAS.buildEnemySquad('tower', fl, save.stage);
      eng.formationName = squad.formationName;
      eng.enemies = squad.enemies;
      eng.timer = 45;
    } else if (mode === 'dailyBoss') {
      const squad = FORMULAS.buildEnemySquad('dailyBoss', save.stage, save.stage);
      eng.formationName = squad.formationName;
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
      const isBoss = save.stage % 10 === 0;
      const isMiniBoss = save.stage % 5 === 0 && !isBoss;
      const saltGain = FORMULAS.getEnemyRewardSalt(save.stage);
      const dropPlastic = isBoss ? 0 : (Math.random() < (isMiniBoss ? 0.55 : 0.28) ? 1 : 0);
      const dropGlass = isBoss ? 1 : 0;

      if (isBoss) {
        hooks.onEvent({ type: 'sfx', sound: 'bossClear' });
        hooks.onEvent({ type: 'bossFailDiag', tip: '' });
      }

      const nextStage = save.bossFailed ? save.stage : save.stage + 1;
      hooks.onSaveUpdate((prev) => ({
        ...prev,
        stage: nextStage,
        maxStage: Math.max(prev.maxStage, nextStage),
        salt: prev.salt + saltGain,
        boxes: {
          ...prev.boxes,
          plastic: prev.boxes.plastic + dropPlastic,
          glass: prev.boxes.glass + dropGlass,
        },
      }));

      const nextSquad = FORMULAS.buildEnemySquad('main', nextStage, nextStage);
      const eng = this.state;
      eng.formationName = nextSquad.formationName;
      eng.enemies = nextSquad.enemies;
      eng.timer = 30;
      this.resetHeroBattleStates({ ...save, stage: nextStage });

      if (dropGlass > 0) hooks.onEvent({ type: 'floater', text: '掉落 玻璃保鲜盒!', floaterType: 'ult' });
      else if (dropPlastic > 0) hooks.onEvent({ type: 'floater', text: '+1 塑料盒', floaterType: 'box' });
      return true;
    }
    return false;
  }

  checkSquadVictory(save, hooks) {
    if (this.mode === 'dailyBoss') return false;
    const anyAlive = this.state.enemies.some((e) => e.alive);
    if (!anyAlive) {
      return this.handleSquadVictory(save, hooks);
    }
    return false;
  }

  // 对指定单只敌方单位造成伤害
  applyDamageToEnemy(save, targetEnemy, rawAtk, isClick = false, heroCrit = 0.12, customCritMult = 1.65, hooks) {
    if (!targetEnemy || !targetEnemy.alive) return 0;
    const eng = this.state;
    const mode = this.mode;
    const activeTeam = formationToTeam(normalizeFormation(save.formation, save.team, save.heroes));

    const hasLaoganma = activeTeam.includes('laoganma') && eng.heroStates.laoganma?.alive !== false;
    const laoganmaLv = save.heroes?.laoganma?.level || 1;
    const laoganmaAtkBonus = hasLaoganma ? (laoganmaLv >= 300 ? 0.35 : 0.25) : 0;
    const scallionAtkBonus = eng.scallionBuff ? (eng.scallionLv >= 100 ? 0.25 : 0.20) : 0;
    const platter = FORMULAS.getPlatterBonus(activeTeam);

    const atkMult = 1 + platter.bonus + laoganmaAtkBonus + scallionAtkBonus;
    let critRate = heroCrit + (hasLaoganma ? 0.30 : 0);
    if (eng.microwaveActive > 0) critRate = 1.0;

    let def = targetEnemy.def;
    if (targetEnemy.debuffs.defDown > 0) def *= (1 - (targetEnemy.defDownRatio || 0.4));

    const dmgMult = 1 + (targetEnemy.debuffs.vuln > 0 ? (targetEnemy.vulnBonus || 0.25) : 0);
    const { dmg, isCrit } = FORMULAS.calcDamage(rawAtk * atkMult, def, critRate, customCritMult, dmgMult);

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
      text: (isCrit ? '暴击 ' : '') + formatNum(dmg),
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

    // 1. 状态衰减（微波炉 + 我方冰冻 + 每只存活怪独立 Debuff）
    if (eng.microwaveActive > 0) eng.microwaveActive = Math.max(0, eng.microwaveActive - dt);
    Object.values(eng.heroStates).forEach((st) => {
      if (st && st.frozen > 0) st.frozen = Math.max(0, st.frozen - dt);
    });
    eng.enemies.forEach((enemy) => {
      if (!enemy.alive) return;
      ['burn', 'poison', 'defDown', 'stun', 'vuln'].forEach((k) => {
        if (enemy.debuffs[k] > 0) enemy.debuffs[k] = Math.max(0, enemy.debuffs[k] - dt);
      });
    });

    // 2. 倒计时逻辑（全员眩晕时 Boss/爬塔倒计时暂停）
    const needsTimer = mode === 'dailyBoss' || mode === 'tower' || (mode === 'main' && save.stage % 10 === 0 && !save.bossFailed);
    if (needsTimer) {
      const aliveEnemies = eng.enemies.filter((e) => e.alive);
      const allStunned = aliveEnemies.length > 0 && aliveEnemies.every((e) => e.debuffs.stun > 0);
      if (mode === 'dailyBoss' || !allStunned) {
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

    // 3. 每秒结算每只存活怪的持续伤害 (灼烧 / 微毒)
    if (eng.tickCount % 10 === 0) {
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

    for (let ei = 0; ei < eng.enemies.length; ei++) {
      const enemy = eng.enemies[ei];
      if (!enemy.alive || enemy.debuffs.stun > 0) continue;

      const traitId = enemy.monster?.trait?.id || null;

      // 周期性特性技能（💚油腻再生 / ❄️极寒冰封）
      if (mode !== 'dailyBoss' && traitId === 'regen') {
        enemy.traitTimer += dt;
        if (enemy.traitTimer >= 5.0) {
          enemy.traitTimer = 0;
          if (enemy.hp < enemy.maxHp) {
            const heal = Math.max(1, Math.floor(enemy.maxHp * 0.04));
            enemy.hp = Math.min(enemy.maxHp, enemy.hp + heal);
            hooks.onEvent({ type: 'vfx', vfxType: 'enemy_regen', targetEnemyUid: enemy.uid });
            hooks.onEvent({ type: 'floater', targetEnemyUid: enemy.uid, text: `💚 +${formatNum(heal)}`, floaterType: 'heal' });
          }
        }
      } else if (mode !== 'dailyBoss' && traitId === 'freeze') {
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

      // 敌方独立 ATB 反击
      const enemySpdMult = traitId === 'swift' ? 1.35 : 1.0;
      enemy.atb += 4.5 * enemySpdMult;
      if (enemy.atb >= 100) {
        enemy.atb -= 100;
        const allyUnits = Object.values(eng.heroStates);
        const targetAlly = pickTargets(allyUnits, 'front_single')[0];
        if (!targetAlly) continue;

        const targetId = targetAlly.id;
        const hSave = save.heroes[targetId];
        const hStats = FORMULAS.getHeroStats(targetId, hSave);
        const isSpicy = traitId === 'spicy';
        const rawEnemyAtk = enemy.atk * (isSpicy ? 1.22 : 1.0);

        hooks.onEvent({ type: 'enemyLunge', enemyUid: enemy.uid });
        hooks.onEvent({ type: 'heroHit', heroId: targetId });
        if (isSpicy) {
          hooks.onEvent({ type: 'vfx', vfxType: 'enemy_spicy', enemyUid: enemy.uid, heroId: targetId });
        }

        const scallionRed = eng.scallionBuff ? (eng.scallionLv >= 300 ? 0.75 : 0.80) : 1.0;
        const berserkRed = (targetId === 'zombie_meat' && targetAlly.berserked) ? 0.75 : 1.0;
        const defRed = 1000 / (1000 + Math.max(0, hStats.def));
        const taken = Math.max(1, Math.floor(rawEnemyAtk * defRed * scallionRed * berserkRed));

        hooks.onEvent({ type: 'floater', text: `-${formatNum(taken)}`, floaterType: 'dot', heroId: targetId });

        const nextHp = targetAlly.hp - taken;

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

        // 英雄阵亡亡语（1 级 100% 完整触发）
        if (targetAlly.hp <= 0) {
          targetAlly.alive = false;
          targetAlly.frozen = 0;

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

    // 5. 我方上阵食材自动攻击与技能（按前排→后排顺序行动，差异化单体/前排/全体索敌）
    const globalSpd = (eng.microwaveActive > 0 ? 2.0 : 1.0) * (eng.scallionBuff ? 1.25 : 1.0);

    for (let slotIdx = 0; slotIdx < formation.length; slotIdx++) {
      const heroId = formation[slotIdx];
      if (!heroId) continue;
      const hSave = save.heroes[heroId];
      const cfg = HEROES.find((h) => h.id === heroId);
      if (!hSave || !hSave.unlocked || !cfg) continue;

      if (!eng.heroStates[heroId]) {
        const stats = FORMULAS.getHeroStats(heroId, hSave);
        eng.heroStates[heroId] = {
          id: heroId,
          slot: slotIdx,
          hp: stats.hp,
          maxHp: stats.hp,
          atb: 20,
          energy: 25,
          alive: true,
          berserked: false,
          colaStacks: 0,
          frozen: 0,
        };
      }
      const st = eng.heroStates[heroId];
      st.slot = slotIdx;
      if (!st.alive || (st.frozen || 0) > 0) continue;

      const stats = FORMULAS.getHeroStats(heroId, hSave);
      const heroLv = hSave.level || 1;
      st.atb += stats.spd * 10 * globalSpd;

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
              this.applyDamageToEnemy(save, target, effAtk * colaMult, false, colaCrit, 1.9, hooks);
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

          if (heroId === 'zombie_meat') {
            // 横扫敌方前排全体（前排全灭则打后排最多 2 名）
            const targets = pickTargets(eng.enemies, 'front_all');
            const ultCritMult = (st.berserked && heroLv >= 100) ? 2.05 : 1.8;
            let totalDealt = 0;
            targets.forEach((t) => {
              hooks.onEvent({
                type: 'vfx',
                vfxType: st.berserked ? 'zombie_berserk_slash' : 'zombie_slash',
                heroId: 'zombie_meat',
                targetEnemyUid: t.uid,
                heavy: true,
              });
              totalDealt += this.applyDamageToEnemy(save, t, effAtk * 3.1, false, stats.crit, ultCritMult, hooks);
            });
            if (st.berserked && totalDealt > 0) {
              const heal = Math.floor(totalDealt * zombieLifesteal);
              st.hp = Math.min(st.maxHp, st.hp + heal);
              hooks.onEvent({ type: 'floater', text: `+${formatNum(heal)}`, floaterType: 'heal', heroId: 'zombie_meat' });
            }
          } else if (heroId === 'laoganma') {
            // 敌方全体红油洗地 + 6秒灼烧
            const targets = pickTargets(eng.enemies, 'all');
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
              t.burnDmg = burnVal;
              this.applyDamageToEnemy(save, t, effAtk * 2.0, false, stats.crit, 1.65, hooks);
            });
          } else if (heroId === 'half_onion') {
            // 敌方全体催泪眩晕 + 100级易伤
            const targets = pickTargets(eng.enemies, 'all');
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
              this.applyDamageToEnemy(save, t, effAtk * 1.85, false, stats.crit, 1.65, hooks);
            });
          } else if (heroId === 'sprouted_potato') {
            // 锁定最大生命最高目标挂百分比剧毒
            const target = pickTargets(eng.enemies, 'highest_max_hp')[0];
            if (target) {
              target.debuffs.poison = Math.max(target.debuffs.poison, heroLv >= 100 ? 8 : 6);
              target.poisonCap = Math.floor(effAtk * (heroLv >= 500 ? 6.9 : 6.0));
              hooks.onEvent({ type: 'vfx', vfxType: 'potato_poison', heroId: 'sprouted_potato', targetEnemyUid: target.uid, heavy: true });
              this.applyDamageToEnemy(save, target, effAtk * 1.8, false, stats.crit, 1.65, hooks);
            }
          } else if (heroId === 'expired_yogurt') {
            // 治疗血量比例最低 2 名队友 + 敌方全体挂腹泻降防
            const enemies = pickTargets(eng.enemies, 'all');
            const defRedRatio = heroLv >= 300 ? 0.45 : 0.40;
            enemies.forEach((t) => {
              t.debuffs.defDown = Math.max(t.debuffs.defDown, 6);
              t.defDownRatio = defRedRatio;
              this.applyDamageToEnemy(save, t, effAtk * 1.35, false, stats.crit, 1.65, hooks);
            });
            const healPct = heroLv >= 100 ? 0.32 : 0.28;
            const healTargets = Object.values(eng.heroStates)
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
              targetEnemyUid: enemies[0]?.uid || null,
              targetHeroIds: healTargets.map((h) => h.id),
            });
            hooks.onEvent({ type: 'floater', text: '🥛 益生菌回血+群体破防!', floaterType: 'heal', heroId: 'expired_yogurt' });
          } else {
            const target = pickTargets(eng.enemies, 'front_single')[0];
            if (target) {
              hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId, targetEnemyUid: target.uid, heavy: true });
              this.applyDamageToEnemy(save, target, effAtk * 1.6, false, stats.crit, 1.65, hooks);
            }
          }

          if (this.checkSquadVictory(save, hooks)) return null;
        } else {
          // 普攻：可乐锁Boss/高血，土豆锁最大血，其余前排优先
          st.energy = Math.min(100, st.energy + 34);
          const rule = heroId === 'shaken_cola'
            ? 'boss_or_highest_hp'
            : heroId === 'sprouted_potato'
            ? 'highest_max_hp'
            : 'front_single';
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
            } else if (heroId === 'laoganma') {
              hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'laoganma', targetEnemyUid: target.uid, color: '#f87171' });
            } else if (heroId === 'half_onion') {
              hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'half_onion', targetEnemyUid: target.uid, color: '#c084fc' });
            } else if (heroId === 'expired_yogurt') {
              hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'expired_yogurt', targetEnemyUid: target.uid, color: '#38bdf8' });
            } else if (heroId === 'withered_scallion') {
              hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'withered_scallion', targetEnemyUid: target.uid, color: '#4ade80' });
            } else {
              hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId, targetEnemyUid: target.uid });
            }

            const dealt = this.applyDamageToEnemy(save, target, effAtk, false, stats.crit, 1.65, hooks);
            if (heroId === 'zombie_meat' && st.berserked && dealt > 0) {
              st.hp = Math.min(st.maxHp, st.hp + Math.floor(dealt * zombieLifesteal));
            }
            if (heroId === 'sprouted_potato') {
              target.debuffs.poison = Math.max(target.debuffs.poison, heroLv >= 100 ? 6 : 4);
              target.poisonCap = Math.floor(effAtk * (heroLv >= 500 ? 6.9 : 6.0));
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

// 智能一键最优 2-3 布阵（高坦/献祭位放前排 0,1；主输出/辅助放后排 2,3,4）
export const computeSmartFormation = (save) => {
  const unlocked = HEROES
    .filter((h) => save.heroes[h.id]?.unlocked)
    .map((h) => ({
      id: h.id,
      stats: FORMULAS.getHeroStats(h.id, save.heroes[h.id]),
      isFrontPref: h.id === 'zombie_meat' || h.id === 'half_onion' || h.id === 'withered_scallion',
    }));

  if (unlocked.length === 0) return [null, null, null, null, null];

  // 先选出综合战力/战术价值前 5 名
  const top5 = [...unlocked]
    .sort((a, b) => (b.stats.atk * 5 + b.stats.hp * 0.35) - (a.stats.atk * 5 + a.stats.hp * 0.35))
    .slice(0, 5);

  const frontCandidates = top5
    .filter((u) => u.isFrontPref)
    .sort((a, b) => {
      // 优先让献祭挂件/僵尸肉站前排
      const order = { half_onion: 0, withered_scallion: 1, zombie_meat: 2 };
      return (order[a.id] ?? 9) - (order[b.id] ?? 9);
    });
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

// 100% 无损重生（重置角色至 1 级/0 突破，保留星级与碎片）
export const calcRebirthHero = (prev, heroId) => {
  const h = prev.heroes[heroId];
  if (!h || !h.unlocked) return { nextSave: prev, changed: false };
  const levelRefund = FORMULAS.calcHeroRebirthRefund(h);
  const equipRefundSalt = FORMULAS.calcEquipRebirthRefund(h.equip);
  const totalSalt = levelRefund.salt + equipRefundSalt;
  const totalWraps = levelRefund.wraps;

  if ((h.level || 1) <= 1 && (h.breakthrough || 0) <= 0 && equipRefundSalt <= 0) {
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
        },
      },
    },
    changed: true,
    resetBattle: true,
    sound: 'boxOpen',
    toast: `无损重生成功！返还 🧂${formatNum(totalSalt)}${totalWraps > 0 ? ` + 🎞️${totalWraps}` : ''}`,
  };
};

// 装备页单独 100% 无损重置四件套
export const calcRebirthEquip = (prev, heroId) => {
  const h = prev.heroes[heroId];
  if (!h || !h.unlocked) return { nextSave: prev, changed: false };
  const refundSalt = FORMULAS.calcEquipRebirthRefund(h.equip);
  if (refundSalt <= 0) {
    return { nextSave: prev, changed: false, toast: '装备均为 0 级，无需重置' };
  }
  return {
    nextSave: {
      ...prev,
      salt: prev.salt + refundSalt,
      heroes: {
        ...prev.heroes,
        [heroId]: {
          ...h,
          equip: defaultEquip(),
        },
      },
    },
    changed: true,
    resetBattle: true,
    sound: 'boxOpen',
    toast: `装备无损重生成功！返还 🧂${formatNum(refundSalt)}`,
  };
};

// 解锁或升星食材角色（解锁时若有空阵位自动补位）
export const calcStarUpOrUnlockHero = (prev, heroId) => {
  const cfg = HEROES.find((x) => x.id === heroId);
  if (!cfg) return { nextSave: prev, changed: false };
  const h = prev.heroes[heroId] || { unlocked: false, level: 1, stars: 1, shards: 0, breakthrough: 0, equip: defaultEquip() };
  const need = h.unlocked ? FORMULAS.getStarUpShards(h.stars) : cfg.unlockShards;
  if (h.shards < need) {
    return { nextSave: prev, changed: false, toast: `碎片不足 (${h.shards}/${need})` };
  }
  const updated = h.unlocked
    ? { ...h, shards: h.shards - need, stars: h.stars + 1 }
    : { ...h, unlocked: true, shards: h.shards - need, level: 1, stars: 1, equip: h.equip || defaultEquip() };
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
    toast: h.unlocked ? `升至 ${updated.stars} 星！全属性 ×1.32` : `解锁【${cfg.name}】！`,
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

// 装备槽位强化（支持 1 / 10 / 50 / 'max' 极限单件强化）
export const calcUpgradeEquipSlot = (prev, heroId, slotId, modeOrTimes = 1) => {
  const h = prev.heroes[heroId];
  if (!h || !h.unlocked) return { nextSave: prev, changed: false };
  let { salt } = prev;
  const eq = { ...defaultEquip(), ...(h.equip || {}) };
  const maxSteps = modeOrTimes === 'max' ? 300 : Math.max(1, Number(modeOrTimes) || 1);
  let up = 0;
  for (let i = 0; i < maxSteps; i++) {
    const cost = FORMULAS.getEquipCost(eq[slotId]);
    if (salt >= cost) { salt -= cost; eq[slotId] += 1; up++; } else break;
  }
  if (up > 0) {
    return {
      nextSave: { ...prev, salt, heroes: { ...prev.heroes, [heroId]: { ...h, equip: eq } } },
      changed: true,
      sound: 'levelUp',
      toast: modeOrTimes === 'max' ? `极限强化成功！连升 ${up} 级` : undefined,
    };
  }
  return { nextSave: prev, changed: false, toast: '食盐不足' };
};

// 装备四件套一键平均强化
export const calcUpgradeAllEquipEvenly = (prev, heroId) => {
  const h = prev.heroes[heroId];
  if (!h || !h.unlocked) return { nextSave: prev, changed: false };
  let { salt } = prev;
  const eq = { ...defaultEquip(), ...(h.equip || {}) };
  const keys = ['knife', 'wrap', 'foil', 'icepack'];
  let totalUp = 0;
  for (let step = 0; step < 200; step++) {
    keys.sort((a, b) => eq[a] - eq[b]);
    const lowest = keys[0];
    const cost = FORMULAS.getEquipCost(eq[lowest]);
    if (salt >= cost) {
      salt -= cost;
      eq[lowest] += 1;
      totalUp++;
    } else break;
  }
  if (totalUp > 0) {
    return {
      nextSave: { ...prev, salt, heroes: { ...prev.heroes, [heroId]: { ...h, equip: eq } } },
      changed: true,
      sound: 'levelUp',
      toast: `一键平均强化成功！共提升 ${totalUp} 级`,
    };
  }
  return { nextSave: prev, changed: false, toast: '食盐不足以强化任何装备' };
};

// 抽取保鲜盒掉落结果（纯逻辑计算）
export const rollBoxesOpening = (save, boxId, count) => {
  const cfg = BOXES[boxId];
  const available = save.boxes[boxId] || 0;
  const actualCount = Math.min(count, available);
  if (actualCount <= 0) return { error: '保鲜盒数量不足' };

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
    const picked = pool[Math.floor(Math.random() * pool.length)];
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
    const cur = nextHeroes[hid] || { unlocked: false, level: 1, stars: 1, shards: 0, breakthrough: 0, equip: defaultEquip() };
    nextHeroes[hid] = { ...cur, shards: cur.shards + amt };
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
