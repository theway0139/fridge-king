import React, { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { ArrowLeft, Clock, Crown, Flame } from 'lucide-react';
import { HEROES, RARITY_STYLES } from '../data/heroes';
import { FORMULAS, formatNum } from '../core/formulas';
import { HeroAvatar, EnemyAvatar } from './Avatars';
import BattleVfxCanvas from './BattleVfxCanvas';

const restartCssAnim = (el, className, removeList = [className]) => {
  if (!el) return;
  removeList.forEach((cls) => el.classList.remove(cls));
  void el.offsetWidth;
  el.classList.add(className);
};

const BattleArena = forwardRef(function BattleArena(
  {
    battleMode,
    stageInfo,
    save,
    battleUI,
    platterBonus,
    bossFailTip,
    onDismissFailTip,
    onStageTap,
    onReturnMain,
    onRetryBoss,
    onActivateMicrowave,
  },
  ref
) {
  const arenaRef = useRef(null);
  const enemyRef = useRef(null);
  const eggRef = useRef(null);
  const heroRefs = useRef({});
  const vfxRef = useRef(null);
  const hitStopTimerRef = useRef(0);
  const tapStreakRef = useRef({ lastTapAt: 0, count: 0 });
  const [showTraitTip, setShowTraitTip] = useState(false);

  const towerInfo = battleMode === 'tower' ? FORMULAS.getTowerInfo(save.towerFloor) : null;
  const activeMonster = battleMode === 'tower'
    ? towerInfo?.monster
    : battleMode === 'main'
    ? stageInfo.monster
    : null;
  const activeTrait = battleMode === 'dailyBoss' ? null : (activeMonster?.trait || battleUI.monsterTrait || null);

  useEffect(() => {
    setShowTraitTip(false);
  }, [activeMonster?.id, battleMode]);

  const hpPct = battleMode === 'dailyBoss'
    ? 100
    : Math.max(0, Math.min(100, (battleUI.enemyHp / battleUI.enemyMaxHp) * 100));

  // ---------- 基于 getBoundingClientRect() 的战场相对坐标解析 ----------
  const getRelCenter = (el, fallbackRx, fallbackRy) => {
    const arena = arenaRef.current;
    if (!arena) return { x: 180 * fallbackRx * 2, y: 150 * fallbackRy * 2 };
    const aRect = arena.getBoundingClientRect();
    if (!el) {
      return { x: aRect.width * fallbackRx, y: aRect.height * fallbackRy };
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      return { x: aRect.width * fallbackRx, y: aRect.height * fallbackRy };
    }
    return {
      x: r.left - aRect.left + r.width * 0.5,
      y: r.top - aRect.top + r.height * 0.5,
    };
  };

  const getEnemyCenter = () => getRelCenter(enemyRef.current, 0.5, 0.46);

  const getEnemyHeadPos = () => {
    const arena = arenaRef.current;
    const enemy = enemyRef.current;
    if (!arena || !enemy) {
      const c = getEnemyCenter();
      return { x: c.x, y: c.y - 32 };
    }
    const aRect = arena.getBoundingClientRect();
    const eRect = enemy.getBoundingClientRect();
    return {
      x: eRect.left - aRect.left + eRect.width * 0.5,
      y: Math.max(18, eRect.top - aRect.top - 4),
    };
  };

  const getHeroCenter = (heroId) => {
    if (heroId === 'egg') return getRelCenter(eggRef.current, 0.12, 0.84);
    const el = heroRefs.current[heroId];
    const idx = save.team.indexOf(heroId);
    const total = Math.max(1, save.team.length);
    const fallbackRx = idx >= 0 ? 0.25 + ((idx + 0.5) / total) * 0.5 : 0.5;
    return getRelCenter(el, fallbackRx, 0.86);
  };

  const triggerArenaShake = (heavy = false, duringMicrowave = false) => {
    if (!duringMicrowave && (battleUI.microwaveActive || 0) <= 0) return;
    const cls = heavy ? 'animate-arena-shake-heavy' : 'animate-arena-shake';
    restartCssAnim(arenaRef.current, cls, ['animate-arena-shake', 'animate-arena-shake-heavy']);
  };

  const triggerEnemyHit = () => {
    if (hitStopTimerRef.current) return; // 顿帧结束后由定时器释放挤压动画
    restartCssAnim(enemyRef.current, 'animate-enemy-hit', ['animate-enemy-hit', 'animate-enemy-hitstop']);
  };

  // ---------- 持续环境特效同步（眩晕星/灼烧火星/僵尸肉血蒸汽/可乐气泡/微波炉光尘） ----------
  useEffect(() => {
    const canvas = vfxRef.current;
    if (!canvas) return;
    const enemyPos = getEnemyCenter();
    const enemyHeadPos = getEnemyHeadPos();

    const zombieState = battleUI.heroStates.zombie_meat;
    const berserkPos = save.team.includes('zombie_meat') && zombieState?.alive && zombieState?.berserked
      ? getHeroCenter('zombie_meat')
      : null;

    const colaState = battleUI.heroStates.shaken_cola;
    const colaPos = save.team.includes('shaken_cola') && colaState?.alive && (colaState.colaStacks || 0) > 0
      ? getHeroCenter('shaken_cola')
      : null;

    canvas.setAmbientState({
      stunActive: (battleUI.debuffs.stun || 0) > 0,
      burnActive: (battleUI.debuffs.burn || 0) > 0,
      microwaveActive: (battleUI.microwaveActive || 0) > 0,
      enemyPos,
      enemyHeadPos,
      berserkPos,
      colaPos,
    });
  }, [
    battleUI.debuffs.stun,
    battleUI.debuffs.burn,
    battleUI.microwaveActive,
    battleUI.heroStates,
    save.team,
    battleMode,
  ]);

  useEffect(() => {
    return () => {
      if (hitStopTimerRef.current) {
        clearTimeout(hitStopTimerRef.current);
        hitStopTimerRef.current = 0;
      }
    };
  }, []);

  // ---------- 暴露给 App 的轻量事件触发入口 ----------
  useImperativeHandle(ref, () => ({
    handleVfxEvent(event) {
      const canvas = vfxRef.current;
      switch (event.type) {
        case 'heroLunge': {
          const el = heroRefs.current[event.heroId];
          restartCssAnim(el, 'animate-hero-lunge');
          break;
        }
        case 'eggBounce': {
          restartCssAnim(eggRef.current, 'animate-egg-bounce');
          break;
        }
        case 'enemyHit': {
          triggerEnemyHit();
          break;
        }
        case 'shake': {
          triggerArenaShake(Boolean(event.heavy), Boolean(event.duringMicrowave));
          break;
        }
        case 'hitStop': {
          const el = enemyRef.current;
          const ms = event.durationMs || 50;
          if (hitStopTimerRef.current) clearTimeout(hitStopTimerRef.current);
          if (el) {
            el.classList.remove('animate-enemy-hit');
            el.classList.add('animate-enemy-hitstop');
          }
          hitStopTimerRef.current = window.setTimeout(() => {
            hitStopTimerRef.current = 0;
            if (enemyRef.current) {
              restartCssAnim(enemyRef.current, 'animate-enemy-hit', ['animate-enemy-hit', 'animate-enemy-hitstop']);
            }
          }, ms);
          break;
        }
        case 'vfx': {
          if (!canvas) return;
          const enemyPos = getEnemyCenter();
          const isEnemyToHero = event.vfxType === 'enemy_freeze' || event.vfxType === 'enemy_spicy';
          const fromPos = isEnemyToHero
            ? enemyPos
            : (event.heroId ? getHeroCenter(event.heroId) : getHeroCenter('egg'));
          const toPos = isEnemyToHero
            ? getHeroCenter(event.heroId)
            : (event.vfxType === 'egg_tap' && event.clickPos ? event.clickPos : enemyPos);
          const options = {
            heavy: Boolean(event.heavy),
            color: event.color,
            goldOutline: (battleUI.microwaveActive || 0) > 0,
          };
          if (Array.isArray(event.targetHeroIds)) {
            options.targets = event.targetHeroIds.map((tid) => getHeroCenter(tid));
          }
          canvas.spawnVfx(event.vfxType, fromPos, toPos, options);
          break;
        }
        case 'floater': {
          if (!canvas) return;
          const pos = event.heroId ? getHeroCenter(event.heroId) : getEnemyCenter();
          canvas.spawnFloater(event.text, pos, event.floaterType || 'normal');
          break;
        }
        default:
          break;
      }
    },
    clearVfx() {
      vfxRef.current?.clearAll();
    },
  }));

  // 点击战场砸蛋：解析真实点击坐标并检测连续砸蛋触发微震屏
  const handleArenaClick = (e) => {
    const arena = arenaRef.current;
    let clickPos = null;
    if (arena && typeof e.clientX === 'number' && typeof e.clientY === 'number') {
      const rect = arena.getBoundingClientRect();
      clickPos = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }

    const now = performance.now();
    const streak = tapStreakRef.current;
    if (now - streak.lastTapAt < 450) {
      streak.count += 1;
    } else {
      streak.count = 1;
    }
    streak.lastTapAt = now;
    if (streak.count >= 3) {
      triggerArenaShake(false);
    }

    onStageTap(clickPos);
  };

  return (
    <section
      ref={arenaRef}
      onClick={handleArenaClick}
      onAnimationEnd={(e) => {
        if (e.target === arenaRef.current) {
          arenaRef.current.classList.remove('animate-arena-shake', 'animate-arena-shake-heavy');
        }
      }}
      className={`relative h-[39%] shrink-0 bg-gradient-to-b ${
        battleMode === 'dailyBoss'
          ? 'from-indigo-950 via-purple-950 to-slate-950'
          : battleMode === 'tower'
          ? 'from-fuchsia-950 via-slate-900 to-slate-950'
          : stageInfo.zone.bg
      } flex flex-col justify-between p-2.5 cursor-pointer overflow-hidden select-none`}
    >
      {/* 微波炉加热低耗电边缘暖橙氛围层（与 Canvas 光尘/内发光协同） */}
      {battleUI.microwaveActive > 0 && (
        <div className="absolute inset-0 bg-orange-600/12 border-2 border-orange-400/70 pointer-events-none animate-microwave-pulse z-10" />
      )}

      {/* 顶部光环 & 模式横幅 */}
      <div className="flex items-center justify-between gap-1 z-30 pointer-events-none">
        <div className={`text-[10px] px-2 py-0.5 rounded-full border font-bold truncate ${
          platterBonus.active ? 'bg-amber-500/20 border-amber-400/60 text-amber-200' : 'bg-slate-950/60 border-slate-700 text-slate-400'
        }`}>
          🍱 {platterBonus.label}
        </div>

        {battleMode !== 'main' ? (
          <button
            onClick={(e) => { e.stopPropagation(); onReturnMain(); }}
            className="pointer-events-auto px-2 py-0.5 rounded-full bg-slate-900/90 border border-sky-400/60 text-sky-200 text-[10px] font-black flex items-center gap-1 active:scale-95"
          >
            <ArrowLeft className="w-3 h-3" /> 返回主线
          </button>
        ) : save.bossFailed && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRetryBoss();
            }}
            className="pointer-events-auto px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black shadow flex items-center gap-1 animate-bounce"
          >
            <Crown className="w-3 h-3" /> 挑战 Boss
          </button>
        )}
      </div>

      {/* 战败智能引导提示条 */}
      {battleMode === 'main' && bossFailTip && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="z-30 mt-1 px-2.5 py-1 rounded-lg bg-amber-950/90 border border-amber-400/70 text-amber-200 text-[10px] font-bold flex items-center justify-between gap-1.5 shadow-lg"
        >
          <span className="leading-snug">{bossFailTip}</span>
          <button
            onClick={(e) => { e.stopPropagation(); onDismissFailTip?.(); }}
            className="shrink-0 text-amber-300/80 hover:text-white px-1 font-black"
          >
            ✕
          </button>
        </div>
      )}

      {/* 敌人区域 */}
      <div className="flex flex-col items-center justify-center my-auto z-10 relative">
        {/* 计时器 / 模式标题 */}
        {(battleMode !== 'main' || (stageInfo.isBoss && !save.bossFailed)) && (
          <div className="mb-1 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-950/90 border border-red-500/80 text-red-200 text-[11px] font-black">
            <Clock className="w-3 h-3" />
            <span>
              {battleMode === 'dailyBoss'
                ? `深夜饿死鬼 · ${battleUI.timer.toFixed(1)}s`
                : battleMode === 'tower'
                ? `大扫除 第${save.towerFloor}层 · ${battleUI.timer.toFixed(1)}s`
                : `BOSS 倒计时 ${battleUI.timer.toFixed(1)}s`}
            </span>
          </div>
        )}

        {/* 敌人名称 + 特性胶囊 + Debuff */}
        <div className="flex items-center justify-center flex-wrap gap-1 mb-1">
          <span className="text-xs font-black text-white drop-shadow">
            {battleMode === 'dailyBoss'
              ? '👻 深夜饿死鬼 (累计伤害模式)'
              : battleMode === 'tower'
              ? `${towerInfo?.isBoss ? '👑 ' : '🧹 '}${towerInfo?.name || '过期杂物'} · 第${save.towerFloor}层`
              : `${stageInfo.isBoss ? '👑 ' : stageInfo.isMiniBoss ? '⚔️ ' : ''}${stageInfo.name}`}
          </span>
          {activeTrait && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowTraitTip((v) => !v);
              }}
              className={`relative z-30 text-[9px] font-black px-1.5 py-0.5 rounded-full border ${activeTrait.badgeClass} active:scale-95`}
              title={`${activeTrait.desc}｜${activeTrait.counterTip}`}
            >
              {activeTrait.icon} {activeTrait.name}
            </button>
          )}
          {battleUI.debuffs.burn > 0 && <span className="text-[9px] bg-red-600 px-1 rounded">🔥</span>}
          {battleUI.debuffs.poison > 0 && <span className="text-[9px] bg-lime-600 px-1 rounded">☠️</span>}
          {battleUI.debuffs.defDown > 0 && <span className="text-[9px] bg-sky-600 px-1 rounded">💧</span>}
          {battleUI.debuffs.stun > 0 && <span className="text-[9px] bg-purple-600 px-1 rounded">💫</span>}
          {battleUI.debuffs.vuln > 0 && <span className="text-[9px] bg-rose-600 px-1 rounded">💔</span>}
        </div>

        {/* 点击特性胶囊展开的一句话克制提示 */}
        {showTraitTip && activeTrait && (
          <div
            onClick={(e) => { e.stopPropagation(); setShowTraitTip(false); }}
            className="relative z-30 mb-1 px-2 py-0.5 rounded-md bg-slate-950/90 border border-sky-500/50 text-[9px] text-sky-200 font-bold max-w-[92%] text-center shadow"
          >
            {activeTrait.desc} · {activeTrait.counterTip}
          </div>
        )}

        {/* 血条或累计伤害条 */}
        {battleMode === 'dailyBoss' ? (
          <div className="px-3 py-1 rounded-full bg-purple-950/90 border border-purple-400 text-amber-300 text-xs font-black mb-1.5">
            累计伤害: {formatNum(battleUI.dailyDamage)}
          </div>
        ) : (
          <div className="w-52 h-3.5 bg-slate-950/90 rounded-full border border-slate-700 overflow-hidden relative mb-1.5">
            <div
              className="h-full bg-gradient-to-r from-rose-600 to-amber-500 transition-all duration-100"
              style={{ width: `${hpPct}%` }}
            />
            <span className="absolute inset-0 flex items-center justify-center text-[9px] font-black text-white drop-shadow">
              {formatNum(battleUI.enemyHp)} / {formatNum(battleUI.enemyMaxHp)}
            </span>
          </div>
        )}

        {/* 敌人形象（受击闪白 + 果冻挤压形变目标） */}
        <div
          ref={enemyRef}
          onAnimationEnd={() => enemyRef.current?.classList.remove('animate-enemy-hit')}
        >
          <EnemyAvatar
            mode={battleMode}
            zoneIdx={battleMode === 'tower' ? save.towerFloor : stageInfo.zoneIdx}
            isBoss={battleMode === 'dailyBoss' || stageInfo.isBoss || stageInfo.isMiniBoss || (battleMode === 'tower' && save.towerFloor % 10 === 0)}
            size={battleMode === 'dailyBoss' ? 86 : (stageInfo.isBoss || towerInfo?.isBoss ? 78 : 70)}
            monster={activeMonster}
          />
        </div>
      </div>

      {/* 底部我方小队 + 主角鸡蛋 + 微波炉按钮 */}
      <div className="flex items-end justify-between gap-1.5 z-10">
        <div className="flex flex-col items-center">
          <div
            ref={eggRef}
            onAnimationEnd={() => eggRef.current?.classList.remove('animate-egg-bounce')}
          >
            <HeroAvatar id="egg" size={42} />
          </div>
          <span className="text-[9px] font-bold bg-amber-500/20 text-amber-200 px-1 rounded border border-amber-400/40">
            狂点砸蛋
          </span>
        </div>

        <div className="flex items-center gap-1 flex-1 justify-center">
          {save.team.map((hid) => {
            const cfg = HEROES.find((h) => h.id === hid);
            const st = battleUI.heroStates[hid] || { hp: 100, maxHp: 100, energy: 0, alive: true, berserked: false, frozen: 0 };
            const rStyle = RARITY_STYLES[cfg.rarity];
            const isFrozen = st.alive && (st.frozen || 0) > 0;
            return (
              <div
                key={hid}
                ref={(el) => {
                  if (el) heroRefs.current[hid] = el;
                  else delete heroRefs.current[hid];
                }}
                onAnimationEnd={(e) => e.currentTarget.classList.remove('animate-hero-lunge')}
                className={`flex flex-col items-center ${!st.alive ? 'opacity-35 grayscale' : ''}`}
              >
                <div className={`relative w-9 h-9 rounded-lg border-2 ${
                  isFrozen
                    ? 'border-cyan-300 shadow-cyan-400/70 shadow-md'
                    : st.berserked
                    ? 'border-orange-400 shadow-orange-500/60 shadow-md'
                    : rStyle.border
                } bg-slate-900/90 flex items-center justify-center overflow-hidden`}>
                  <HeroAvatar id={hid} size={32} className={isFrozen ? 'opacity-80' : ''} />
                  {isFrozen && (
                    <div className="absolute inset-0 bg-cyan-400/35 flex items-center justify-center text-xs">
                      ❄️
                    </div>
                  )}
                </div>
                {/* 血条 */}
                <div className="w-9 h-1 bg-slate-950 rounded-full mt-0.5 overflow-hidden">
                  <div className="h-full bg-emerald-400" style={{ width: `${Math.max(0, (st.hp / st.maxHp) * 100)}%` }} />
                </div>
                {/* 怒气条 */}
                <div className="w-9 h-1 bg-slate-950 rounded-full mt-0.5 overflow-hidden">
                  <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, st.energy)}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={(e) => { e.stopPropagation(); onActivateMicrowave(); }}
          disabled={battleUI.microwaveEnergy < 100 && battleUI.microwaveActive <= 0}
          className={`relative z-30 w-13 h-13 px-2 py-1.5 rounded-2xl border-2 flex flex-col items-center justify-center transition active:scale-95 shrink-0 ${
            battleUI.microwaveActive > 0
              ? 'bg-orange-600 border-yellow-300 text-white animate-pulse shadow-lg shadow-orange-500/50'
              : battleUI.microwaveEnergy >= 100
              ? 'bg-gradient-to-br from-orange-500 to-red-600 border-amber-300 text-white shadow-lg shadow-orange-600/40'
              : 'bg-slate-800/90 border-slate-700 text-slate-400'
          }`}
        >
          <Flame className="w-4 h-4" />
          <span className="text-[9px] font-black leading-tight mt-0.5">
            {battleUI.microwaveActive > 0
              ? `${battleUI.microwaveActive.toFixed(0)}s`
              : battleUI.microwaveEnergy >= 100
              ? '微波炉!'
              : `${Math.floor(battleUI.microwaveEnergy)}%`}
          </span>
        </button>
      </div>

      {/* 高性能 2D Canvas 攻击特效与飘字覆盖层 */}
      <BattleVfxCanvas ref={vfxRef} />
    </section>
  );
});

export default BattleArena;
