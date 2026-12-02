import { HEROES } from '../data/heroes.js';
import { DAILY_BOSS_TIERS } from '../data/stages.js';
import { BOXES, BOX_MILESTONES } from '../data/boxes.js';
import { FORMULAS, formatNum } from './formulas.js';
import { defaultEquip } from './saveManager.js';

// ============================================================================
// 1. 纯 JS 100ms 固定步长战斗引擎 (无 DOM / React 依赖)
// ============================================================================
export class BattleEngine {
  constructor(initialStage = 1) {
    const hp = FORMULAS.getEnemyHp(initialStage);
    this.mode = 'main'; // 'main' | 'tower' | 'dailyBoss'
    this.state = {
      enemyHp: hp,
      enemyMaxHp: hp,
      timer: 30,
      dailyDamage: 0,
      microwaveEnergy: 40,
      microwaveActive: 0,
      heroStates: {}, // { [id]: { hp, maxHp, atb, energy, alive, berserked, colaStacks } }
      debuffs: { burn: 0, poison: 0, defDown: 0, stun: 0 },
      burnDmg: 0,
      poisonCap: 0,
      scallionBuff: false, // 干瘪小葱阵亡永久光环
      enemyAtb: 0,
      tickCount: 0,
      lungingHero: null,
    };
  }

  getSnapshot() {
    const heroStatesCopy = {};
    Object.keys(this.state.heroStates).forEach((hid) => {
      heroStatesCopy[hid] = { ...this.state.heroStates[hid] };
    });
    return {
      mode: this.mode,
      enemyHp: this.state.enemyHp,
      enemyMaxHp: this.state.enemyMaxHp,
      timer: this.state.timer,
      dailyDamage: this.state.dailyDamage,
      microwaveEnergy: this.state.microwaveEnergy,
      microwaveActive: this.state.microwaveActive,
      heroStates: heroStatesCopy,
      debuffs: { ...this.state.debuffs },
      teamDeadBuff: this.state.scallionBuff,
      lungingHero: this.state.lungingHero,
    };
  }

  // 初始化当前队伍英雄战斗状态
  resetHeroBattleStates(save) {
    const platter = FORMULAS.getPlatterBonus(save.team);
    const states = {};
    save.team.forEach((hid) => {
      const hSave = save.heroes[hid];
      if (!hSave || !hSave.unlocked) return;
      const stats = FORMULAS.getHeroStats(hid, hSave);
      const maxHp = Math.floor(stats.hp * (1 + platter.bonus));
      states[hid] = {
        hp: maxHp,
        maxHp,
        atb: Math.random() * 35,
        energy: 25,
        alive: true,
        berserked: false,
        colaStacks: 0,
      };
    });
    this.state.heroStates = states;
    this.state.scallionBuff = false;
    this.state.enemyAtb = 0;
  }

  // 切换战斗模式
  startBattleMode(mode, save, customStageOrFloor = null, emit = null) {
    this.mode = mode;
    const eng = this.state;
    eng.debuffs = { burn: 0, poison: 0, defDown: 0, stun: 0 };
    eng.dailyDamage = 0;
    this.resetHeroBattleStates(save);

    if (mode === 'main') {
      const st = customStageOrFloor ?? save.stage;
      const hp = FORMULAS.getEnemyHp(st);
      eng.enemyHp = hp;
      eng.enemyMaxHp = hp;
      eng.timer = 30;
    } else if (mode === 'tower') {
      const fl = customStageOrFloor ?? save.towerFloor;
      const hp = FORMULAS.getTowerEnemyHp(fl);
      eng.enemyHp = hp;
      eng.enemyMaxHp = hp;
      eng.timer = 45;
    } else if (mode === 'dailyBoss') {
      eng.enemyHp = 999999999999;
      eng.enemyMaxHp = 999999999999;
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

  // 敌人死亡处理
  handleEnemyDeath(save, hooks) {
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
      hooks.onEvent({ type: 'floater', text: `第${save.towerFloor}层通关!`, floaterType: 'ult' });
      if (reward.vacuum > 0) {
        hooks.onEvent({ type: 'floater', text: '🎁 真空保鲜盒 +1', floaterType: 'box' });
      }

      if (save.autoTower) {
        this.startBattleMode('tower', save, nextFloor, hooks.onEvent);
      } else {
        this.startBattleMode('main', save, null, hooks.onEvent);
        hooks.onEvent({ type: 'toast', message: `大扫除第 ${save.towerFloor} 层通关！` });
      }
      return;
    }

    if (mode === 'main') {
      const isBoss = save.stage % 10 === 0;
      const saltGain = FORMULAS.getEnemyRewardSalt(save.stage);
      const dropPlastic = isBoss ? 0 : (Math.random() < 0.28 ? 1 : 0);
      const dropGlass = isBoss ? 1 : 0;

      if (isBoss) hooks.onEvent({ type: 'sfx', sound: 'bossClear' });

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

      const nextHp = FORMULAS.getEnemyHp(nextStage);
      const eng = this.state;
      eng.enemyHp = nextHp;
      eng.enemyMaxHp = nextHp;
      eng.timer = 30;
      eng.debuffs = { burn: 0, poison: 0, defDown: 0, stun: 0 };
      this.resetHeroBattleStates({ ...save, stage: nextStage });

      if (dropGlass > 0) hooks.onEvent({ type: 'floater', text: '掉落 玻璃保鲜盒!', floaterType: 'ult' });
      else if (dropPlastic > 0) hooks.onEvent({ type: 'floater', text: '+1 塑料盒', floaterType: 'box' });
    }
  }

  // 造成伤害通用入口
  applyDamage(save, rawAtk, isClick = false, heroCrit = 0.12, customCritMult = 1.65, hooks) {
    const eng = this.state;
    const mode = this.mode;

    const hasLaoganma = save.team.includes('laoganma') && eng.heroStates.laoganma?.alive !== false;
    const platter = FORMULAS.getPlatterBonus(save.team);

    const atkMult = 1 + platter.bonus + (hasLaoganma ? 0.25 : 0);
    let critRate = heroCrit + (hasLaoganma ? 0.30 : 0);
    if (eng.microwaveActive > 0) critRate = 1.0;

    const scaleStage = mode === 'tower' ? save.towerFloor * 2 : save.stage;
    let def = mode === 'tower'
      ? FORMULAS.getTowerEnemyDef(save.towerFloor)
      : mode === 'dailyBoss'
      ? FORMULAS.getEnemyDef(save.stage) * 0.8
      : FORMULAS.getEnemyDef(save.stage);

    if (eng.debuffs.defDown > 0) def *= 0.6;

    const { dmg, isCrit } = FORMULAS.calcDamage(rawAtk * atkMult, def, scaleStage, critRate, customCritMult);

    if (mode === 'dailyBoss') {
      eng.dailyDamage += dmg;
    } else {
      eng.enemyHp = Math.max(0, eng.enemyHp - dmg);
    }

    if (eng.microwaveActive <= 0) {
      eng.microwaveEnergy = Math.min(100, eng.microwaveEnergy + (isClick ? 3.0 : 1.1));
    }

    hooks.onEvent({ type: 'enemyHit', isCrit, isClick });
    hooks.onEvent({
      type: 'floater',
      text: (isCrit ? '暴击 ' : '') + formatNum(dmg),
      floaterType: isCrit ? 'crit' : 'normal',
    });
    if (isCrit) this.emitShake(hooks, false);

    if (isClick) {
      hooks.onEvent({ type: 'sfx', sound: isCrit ? 'crit' : 'tap' });
    }

    if (mode !== 'dailyBoss' && eng.enemyHp <= 0) {
      this.handleEnemyDeath(save, hooks);
    }
    return dmg;
  }

  // 仅在微波炉暴走期间触发战场微震屏
  emitShake(hooks, heavy = false) {
    if (this.state.microwaveActive > 0) {
      hooks.onEvent({ type: 'shake', heavy, duringMicrowave: true });
    }
  }

  // 点击战场砸蛋
  tapStage(save, hooks, clickPos = null) {
    hooks.onEvent({ type: 'eggBounce' });
    hooks.onEvent({ type: 'vfx', vfxType: 'egg_tap', clickPos });
    const eggAtk = FORMULAS.getEggAtk(save.eggLevel, save.eggBreakthrough);
    this.applyDamage(save, eggAtk, true, 0.15, 1.65, hooks);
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

  // 100ms 固定步长 Tick
  stepTick(save, hooks) {
    const eng = this.state;
    const mode = this.mode;
    eng.tickCount += 1;
    const dt = 0.1;

    // 1. 状态衰减
    if (eng.microwaveActive > 0) eng.microwaveActive = Math.max(0, eng.microwaveActive - dt);
    ['burn', 'poison', 'defDown', 'stun'].forEach((k) => {
      if (eng.debuffs[k] > 0) eng.debuffs[k] = Math.max(0, eng.debuffs[k] - dt);
    });

    // 2. 倒计时逻辑
    const needsTimer = mode === 'dailyBoss' || mode === 'tower' || (mode === 'main' && save.stage % 10 === 0 && !save.bossFailed);
    if (needsTimer) {
      if (mode === 'dailyBoss' || eng.debuffs.stun <= 0) {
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
          const fallback = Math.max(1, save.stage - 1);
          hooks.onSaveUpdate((prev) => ({ ...prev, stage: fallback, bossFailed: true }));
          this.startBattleMode('main', save, fallback, hooks.onEvent);
          hooks.onEvent({ type: 'floater', text: '超时！退回刷小怪', floaterType: 'ult' });
          return null;
        }
      }
    }

    // 3. 每秒结算持续伤害 (灼烧 / 微毒)
    if (eng.tickCount % 10 === 0 && (mode === 'dailyBoss' || eng.enemyHp > 0)) {
      if (eng.debuffs.burn > 0 && eng.burnDmg > 0) {
        if (mode === 'dailyBoss') eng.dailyDamage += eng.burnDmg;
        else eng.enemyHp = Math.max(0, eng.enemyHp - eng.burnDmg);
        hooks.onEvent({ type: 'floater', text: `灼烧 ${formatNum(eng.burnDmg)}`, floaterType: 'dot' });
      }
      if (eng.debuffs.poison > 0) {
        const pDmg = mode === 'dailyBoss'
          ? eng.poisonCap
          : Math.min(eng.poisonCap, Math.floor(eng.enemyMaxHp * 0.025));
        if (pDmg > 0) {
          if (mode === 'dailyBoss') eng.dailyDamage += pDmg;
          else eng.enemyHp = Math.max(0, eng.enemyHp - pDmg);
          hooks.onEvent({ type: 'floater', text: `剧毒 ${formatNum(pDmg)}`, floaterType: 'poison' });
        }
      }
      if (mode !== 'dailyBoss' && eng.enemyHp <= 0) {
        this.handleEnemyDeath(save, hooks);
        return null;
      }
    }

    // 4. 敌人反击（每 2.2 秒攻击一名存活英雄，触发僵尸肉狂暴/洋葱亡语/小葱献祭/酸奶治疗）
    if (eng.debuffs.stun <= 0 && (mode === 'dailyBoss' || eng.enemyHp > 0)) {
      eng.enemyAtb += 4.5;
      if (eng.enemyAtb >= 100) {
        eng.enemyAtb = 0;
        const aliveIds = save.team.filter((id) => eng.heroStates[id]?.alive);
        if (aliveIds.length > 0) {
          // 优先打干瘪小葱(嘲讽)，否则打一号位
          const targetId = aliveIds.includes('withered_scallion') ? 'withered_scallion' : aliveIds[0];
          const st = eng.heroStates[targetId];
          const hStats = FORMULAS.getHeroStats(targetId, save.heroes[targetId]);
          const rawEnemyAtk = mode === 'tower'
            ? FORMULAS.getTowerEnemyAtk(save.towerFloor)
            : FORMULAS.getEnemyAtk(save.stage);
          const dmgRed = eng.scallionBuff ? 0.8 : 1.0;
          const taken = Math.max(1, Math.floor((rawEnemyAtk * 100 / (100 + hStats.def)) * dmgRed));
          st.hp = Math.max(0, st.hp - taken);

          // 冻成砖的僵尸肉：<30% 触发彻底解冻狂暴
          if (targetId === 'zombie_meat' && !st.berserked && st.hp > 0 && st.hp / st.maxHp < 0.3) {
            st.berserked = true;
            hooks.onEvent({ type: 'vfx', vfxType: 'zombie_berserk', heroId: 'zombie_meat' });
            hooks.onEvent({ type: 'floater', text: '🥩 僵尸肉彻底解冻！攻+100%', floaterType: 'ult' });
            hooks.onEvent({ type: 'sfx', sound: 'ult' });
          }

          // 英雄阵亡触发亡语
          if (st.hp <= 0) {
            st.alive = false;
            if (targetId === 'half_onion') {
              eng.debuffs.stun = 2.5;
              hooks.onEvent({ type: 'vfx', vfxType: 'onion_death', heroId: 'half_onion' });
              this.emitShake(hooks, true);
              hooks.onEvent({ type: 'floater', text: '🧅 洋葱阵亡爆催泪弹！眩晕', floaterType: 'ult' });
            } else if (targetId === 'withered_scallion') {
              eng.scallionBuff = true;
              const survivors = save.team.filter((id) => id !== 'withered_scallion' && eng.heroStates[id]?.alive);
              hooks.onEvent({ type: 'vfx', vfxType: 'scallion_sacrifice', heroId: 'withered_scallion', targetHeroIds: survivors });
              hooks.onEvent({ type: 'floater', text: '🥬 葱花提鲜！全队+25%速/20%减伤', floaterType: 'ult' });
            }
          }
        }
      }
    }

    // 5. 我方上阵食材自动攻击与技能
    const globalSpd = (eng.microwaveActive > 0 ? 2.0 : 1.0) * (eng.scallionBuff ? 1.25 : 1.0);
    let lunged = null;

    save.team.forEach((heroId) => {
      const hSave = save.heroes[heroId];
      const cfg = HEROES.find((h) => h.id === heroId);
      if (!hSave || !hSave.unlocked || !cfg) return;

      if (!eng.heroStates[heroId]) {
        const stats = FORMULAS.getHeroStats(heroId, hSave);
        eng.heroStates[heroId] = { hp: stats.hp, maxHp: stats.hp, atb: 20, energy: 25, alive: true, berserked: false, colaStacks: 0 };
      }
      const st = eng.heroStates[heroId];
      if (!st.alive) return;

      const stats = FORMULAS.getHeroStats(heroId, hSave);
      st.atb += stats.spd * 10 * globalSpd;

      if (st.atb >= 100 && (mode === 'dailyBoss' || eng.enemyHp > 0)) {
        st.atb -= 100;
        lunged = heroId;
        hooks.onEvent({ type: 'heroLunge', heroId });
        const effAtk = st.berserked ? stats.atk * 2.0 : stats.atk;
        const isRed = cfg.rarity === 'red';

        // 摇晃过的冰可乐：3层气压触发开盖喷射
        if (heroId === 'shaken_cola') {
          st.colaStacks = (st.colaStacks || 0) + 1;
          if (st.colaStacks >= 3) {
            st.colaStacks = 0;
            st.energy = 0;
            hooks.onEvent({ type: 'sfx', sound: 'ult' });
            hooks.onEvent({ type: 'vfx', vfxType: 'cola_ult', heroId: 'shaken_cola' });
            hooks.onEvent({ type: 'hitStop', durationMs: 50 });
            this.emitShake(hooks, true);
            hooks.onEvent({ type: 'floater', text: '🥤【开盖喷射】420%爆发!', floaterType: 'ult' });
            this.applyDamage(save, effAtk * 4.2, false, stats.crit, 1.9, hooks);
            return;
          }
        }

        if (st.energy >= 100) {
          st.energy = 0;
          hooks.onEvent({ type: 'sfx', sound: 'ult' });
          this.emitShake(hooks, isRed);
          hooks.onEvent({ type: 'floater', text: `【${cfg.ultName}】`, floaterType: 'ult' });

          if (heroId === 'zombie_meat') {
            hooks.onEvent({
              type: 'vfx',
              vfxType: st.berserked ? 'zombie_berserk_slash' : 'zombie_slash',
              heroId: 'zombie_meat',
              heavy: true,
            });
            const dealt = this.applyDamage(save, effAtk * 3.4, false, stats.crit, 1.8, hooks);
            if (st.berserked) {
              const heal = Math.floor(dealt * 0.5);
              st.hp = Math.min(st.maxHp, st.hp + heal);
              hooks.onEvent({ type: 'floater', text: `+${formatNum(heal)}`, floaterType: 'heal', heroId: 'zombie_meat' });
            }
          } else if (heroId === 'laoganma') {
            eng.debuffs.burn = 6;
            eng.burnDmg = Math.floor(effAtk * 0.9);
            hooks.onEvent({ type: 'vfx', vfxType: 'laoganma_ult', heroId: 'laoganma' });
            this.applyDamage(save, effAtk * 2.2, false, stats.crit, 1.65, hooks);
          } else if (heroId === 'half_onion') {
            eng.debuffs.stun = 2.2;
            hooks.onEvent({ type: 'vfx', vfxType: 'onion_ult', heroId: 'half_onion' });
            this.applyDamage(save, effAtk * 2.0, false, stats.crit, 1.65, hooks);
          } else if (heroId === 'sprouted_potato') {
            eng.debuffs.poison = 6;
            eng.poisonCap = effAtk * 15;
            hooks.onEvent({ type: 'vfx', vfxType: 'potato_poison', heroId: 'sprouted_potato', heavy: true });
            this.applyDamage(save, effAtk * 1.8, false, stats.crit, 1.65, hooks);
          } else if (heroId === 'expired_yogurt') {
            eng.debuffs.defDown = 6;
            this.applyDamage(save, effAtk * 1.6, false, stats.crit, 1.65, hooks);
            // 治疗血量最低的2名存活队友
            const targets = save.team
              .filter((id) => eng.heroStates[id]?.alive)
              .sort((a, b) => (eng.heroStates[a].hp / eng.heroStates[a].maxHp) - (eng.heroStates[b].hp / eng.heroStates[b].maxHp))
              .slice(0, 2);
            targets.forEach((tid) => {
              const tState = eng.heroStates[tid];
              const healAmt = Math.floor(tState.maxHp * 0.28);
              tState.hp = Math.min(tState.maxHp, tState.hp + healAmt);
            });
            hooks.onEvent({ type: 'vfx', vfxType: 'yogurt_ult', heroId: 'expired_yogurt', targetHeroIds: targets });
            hooks.onEvent({ type: 'floater', text: '🥛 益生菌回血!', floaterType: 'heal' });
          } else {
            hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId, heavy: true });
            this.applyDamage(save, effAtk * 1.6, false, stats.crit, 1.65, hooks);
          }
        } else {
          // 普攻
          st.energy = Math.min(100, st.energy + 34);
          if (heroId === 'zombie_meat') {
            hooks.onEvent({
              type: 'vfx',
              vfxType: st.berserked ? 'zombie_berserk_slash' : 'zombie_slash',
              heroId: 'zombie_meat',
            });
          } else if (heroId === 'sprouted_potato') {
            hooks.onEvent({ type: 'vfx', vfxType: 'potato_poison', heroId: 'sprouted_potato' });
          } else if (heroId === 'shaken_cola') {
            hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'shaken_cola', color: '#f59e0b' });
            hooks.onEvent({ type: 'vfx', vfxType: 'cola_bubble', heroId: 'shaken_cola' });
          } else if (heroId === 'laoganma') {
            hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'laoganma', color: '#f87171' });
          } else if (heroId === 'half_onion') {
            hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'half_onion', color: '#c084fc' });
          } else if (heroId === 'expired_yogurt') {
            hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'expired_yogurt', color: '#38bdf8' });
          } else if (heroId === 'withered_scallion') {
            hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId: 'withered_scallion', color: '#4ade80' });
          } else {
            hooks.onEvent({ type: 'vfx', vfxType: 'normal_slash', heroId });
          }

          const dealt = this.applyDamage(save, effAtk, false, stats.crit, 1.65, hooks);
          if (heroId === 'zombie_meat' && st.berserked) {
            st.hp = Math.min(st.maxHp, st.hp + Math.floor(dealt * 0.5));
          }
          if (heroId === 'sprouted_potato') {
            eng.debuffs.poison = Math.max(eng.debuffs.poison, 4);
            eng.poisonCap = effAtk * 15;
          }
        }
      }
    });

    // 6. 更新出击动画标记并返回 UI 快照
    eng.lungingHero = lunged || (eng.tickCount % 2 === 0 ? null : eng.lungingHero);
    return this.getSnapshot();
  }
}

// ============================================================================
// 2. 纯逻辑养成与开盒状态演算 (SAVE STATE ACTIONS)
// ============================================================================

// 计算最强战力阵容
export const computeBestTeam = (save) => {
  return HEROES
    .filter((h) => save.heroes[h.id]?.unlocked)
    .sort((a, b) => {
      const pA = FORMULAS.getHeroStats(a.id, save.heroes[a.id]).atk;
      const pB = FORMULAS.getHeroStats(b.id, save.heroes[b.id]).atk;
      return pB - pA;
    })
    .slice(0, 5)
    .map((h) => h.id);
};

// 升级/突破主角鸡蛋
export const calcUpgradeEgg = (prev, times = 1) => {
  let { salt, wraps, eggLevel, eggBreakthrough } = prev;
  if (FORMULAS.needsBreakthrough(eggLevel, eggBreakthrough)) {
    const cost = FORMULAS.getBreakthroughCost(eggLevel);
    if (wraps < cost) return { nextSave: prev, changed: false, toast: '保鲜膜不足' };
    return {
      nextSave: { ...prev, wraps: wraps - cost, eggBreakthrough: eggBreakthrough + 1 },
      changed: true,
      sound: 'levelUp',
    };
  }
  let up = 0;
  for (let i = 0; i < times; i++) {
    if (FORMULAS.needsBreakthrough(eggLevel, eggBreakthrough)) break;
    const cost = FORMULAS.getUpgradeCost(eggLevel);
    if (salt >= cost) { salt -= cost; eggLevel += 1; up++; } else break;
  }
  if (up > 0) {
    return { nextSave: { ...prev, salt, eggLevel }, changed: true, sound: 'levelUp' };
  }
  return { nextSave: prev, changed: false, toast: '食盐不足' };
};

// 升级/突破食材角色
export const calcUpgradeHero = (prev, heroId, times = 1) => {
  const h = prev.heroes[heroId];
  if (!h || !h.unlocked) return { nextSave: prev, changed: false };
  let { salt, wraps } = prev;
  let { level, breakthrough } = h;

  if (FORMULAS.needsBreakthrough(level, breakthrough)) {
    const cost = FORMULAS.getBreakthroughCost(level);
    if (wraps < cost) return { nextSave: prev, changed: false, toast: '保鲜膜不足' };
    return {
      nextSave: { ...prev, wraps: wraps - cost, heroes: { ...prev.heroes, [heroId]: { ...h, breakthrough: breakthrough + 1 } } },
      changed: true,
      sound: 'levelUp',
    };
  }
  let up = 0;
  for (let i = 0; i < times; i++) {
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

// 解锁或升星食材角色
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
  const nextTeam = (!h.unlocked && prev.team.length < 5) ? [...prev.team, heroId] : prev.team;
  return {
    nextSave: { ...prev, team: nextTeam, heroes: { ...prev.heroes, [heroId]: updated } },
    changed: true,
    resetBattle: true,
    sound: 'boxOpen',
  };
};

// 上阵 / 下阵切换
export const calcToggleDeploy = (prev, heroId) => {
  const inTeam = prev.team.includes(heroId);
  if (inTeam) {
    if (prev.team.length <= 1) return { nextSave: prev, changed: false, toast: '至少保留 1 名上阵食材' };
    return {
      nextSave: { ...prev, team: prev.team.filter((id) => id !== heroId) },
      changed: true,
      resetBattle: true,
    };
  }
  if (prev.team.length >= 5) return { nextSave: prev, changed: false, toast: '最多上阵 5 名食材' };
  return {
    nextSave: { ...prev, team: [...prev.team, heroId] },
    changed: true,
    resetBattle: true,
  };
};

// 装备槽位强化 (+1 / +10)
export const calcUpgradeEquipSlot = (prev, heroId, slotId, times = 1) => {
  const h = prev.heroes[heroId];
  if (!h || !h.unlocked) return { nextSave: prev, changed: false };
  let { salt } = prev;
  const eq = { ...defaultEquip(), ...(h.equip || {}) };
  let up = 0;
  for (let i = 0; i < times; i++) {
    const cost = FORMULAS.getEquipCost(eq[slotId]);
    if (salt >= cost) { salt -= cost; eq[slotId] += 1; up++; } else break;
  }
  if (up > 0) {
    return {
      nextSave: { ...prev, salt, heroes: { ...prev.heroes, [heroId]: { ...h, equip: eq } } },
      changed: true,
      sound: 'levelUp',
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
  // 最多循环 40 次，每次优先强化等级最低的装备
  for (let step = 0; step < 40; step++) {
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
      toast: `一键强化成功！共提升 ${totalUp} 级`,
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
