import React, { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { ArrowLeft, Check, Clock, Crown, Flame, LayoutGrid, Sparkles, X } from 'lucide-react';
import { HEROES, RARITY_STYLES } from '../data/heroes';
import { ALLY_SLOTS, ENEMY_SLOTS, SOLO_BOSS_SLOT } from '../data/formations';
import { FORMULAS, formatNum } from '../core/formulas';
import { normalizeFormation } from '../core/saveManager';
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
    drawerOpen,
    formationEditMode,
    onToggleFormationMode,
    onSwapOrMoveSlot,
    onAssignHeroToSlot,
    onRemoveFromSlot,
    onAutoSmartFormation,
    onDismissFailTip,
    onStageTap,
    onReturnMain,
    onRetryBoss,
    onActivateMicrowave,
    onCloseDrawer,
  },
  ref
) {
  const arenaRef = useRef(null);
  const eggRef = useRef(null);
  const heroRefs = useRef({});
  const enemyRefs = useRef({});
  const vfxRef = useRef(null);
  const hitStopTimersRef = useRef({});
  const tapStreakRef = useRef({ lastTapAt: 0, count: 0 });
  const dragSlotRef = useRef(null);

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [dragHoverSlot, setDragHoverSlot] = useState(null);
  const [showTraitTip, setShowTraitTip] = useState(false);

  const formation = normalizeFormation(save.formation, save.team, save.heroes);
  const enemies = Array.isArray(battleUI.enemies) ? battleUI.enemies : [];
  const totalEnemyHp = battleUI.totalEnemyHp ?? battleUI.enemyHp ?? 0;
  const totalEnemyMaxHp = Math.max(1, battleUI.totalEnemyMaxHp ?? battleUI.enemyMaxHp ?? 1);
  const hpPct = battleMode === 'dailyBoss' ? 100 : Math.max(0, Math.min(100, (totalEnemyHp / totalEnemyMaxHp) * 100));

  const towerInfo = battleMode === 'tower' ? FORMULAS.getTowerInfo(save.towerFloor) : null;
  const primaryBoss = enemies.find((e) => e.isBoss || e.isMiniBoss) || enemies[0] || null;
  const activeTrait = battleMode === 'dailyBoss' ? null : (battleUI.monsterTrait || primaryBoss?.monster?.trait || null);

  useEffect(() => {
    if (!formationEditMode) {
      setSelectedSlot(null);
      setDragHoverSlot(null);
      dragSlotRef.current = null;
    }
  }, [formationEditMode]);

  useEffect(() => {
    setShowTraitTip(false);
  }, [primaryBoss?.uid, battleMode]);

  // ---------- 基于 getBoundingClientRect() 的多单位坐标解析 ----------
  const getRelCenter = (el, fallbackRx, fallbackRy) => {
    const arena = arenaRef.current;
    if (!arena) return { x: 390 * fallbackRx, y: 520 * fallbackRy };
    const aRect = arena.getBoundingClientRect();
    if (!el) return { x: aRect.width * fallbackRx, y: aRect.height * fallbackRy };
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return { x: aRect.width * fallbackRx, y: aRect.height * fallbackRy };
    return {
      x: r.left - aRect.left + r.width * 0.5,
      y: r.top - aRect.top + r.height * 0.5,
    };
  };

  const getEnemyCenter = (enemyUid = null) => {
    if (enemyUid && enemyRefs.current[enemyUid]) {
      return getRelCenter(enemyRefs.current[enemyUid], 0.72, 0.54);
    }
    const alive = enemies.find((e) => e.alive) || enemies[0];
    if (alive && enemyRefs.current[alive.uid]) {
      return getRelCenter(enemyRefs.current[alive.uid], 0.72, 0.54);
    }
    return getRelCenter(null, 0.72, 0.54);
  };

  const getEnemyHeadPos = (enemyUid) => {
    const arena = arenaRef.current;
    const el = enemyRefs.current[enemyUid];
    if (!arena || !el) {
      const c = getEnemyCenter(enemyUid);
      return { x: c.x, y: c.y - 26 };
    }
    const aRect = arena.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    return {
      x: eRect.left - aRect.left + eRect.width * 0.5,
      y: Math.max(20, eRect.top - aRect.top - 4),
    };
  };

  const getEnemyFormationCenter = () => {
    const alive = enemies.filter((e) => e.alive);
    if (alive.length === 0) return getRelCenter(null, 0.74, 0.54);
    let sx = 0;
    let sy = 0;
    alive.forEach((e) => {
      const p = getEnemyCenter(e.uid);
      sx += p.x;
      sy += p.y;
    });
    return { x: sx / alive.length, y: sy / alive.length };
  };

  const getHeroCenter = (heroId) => {
    if (heroId === 'egg') return getRelCenter(eggRef.current, 0.12, 0.88);
    const el = heroRefs.current[heroId];
    const slotIdx = formation.indexOf(heroId);
    const def = ALLY_SLOTS[slotIdx >= 0 ? slotIdx : 0];
    return getRelCenter(el, def.xPct / 100, def.yPct / 100);
  };

  const triggerArenaShake = (heavy = false, duringMicrowave = false) => {
    if (!duringMicrowave && (battleUI.microwaveActive || 0) <= 0) return;
    const cls = heavy ? 'animate-arena-shake-heavy' : 'animate-arena-shake';
    restartCssAnim(arenaRef.current, cls, ['animate-arena-shake', 'animate-arena-shake-heavy']);
  };

  const triggerEnemyHit = (enemyUid) => {
    if (enemyUid && hitStopTimersRef.current[enemyUid]) return;
    const el = enemyUid ? enemyRefs.current[enemyUid] : null;
    if (el) {
      restartCssAnim(el, 'animate-enemy-hit', ['animate-enemy-hit', 'animate-enemy-hitstop']);
    }
  };

  // ---------- 持续环境特效同步（支持多怪眩晕星 & 多怪灼烧火星） ----------
  useEffect(() => {
    const canvas = vfxRef.current;
    if (!canvas) return;

    const stunHeadPositions = [];
    const burnPositions = [];
    enemies.forEach((e) => {
      if (!e.alive) return;
      if ((e.debuffs?.stun || 0) > 0) stunHeadPositions.push(getEnemyHeadPos(e.uid));
      if ((e.debuffs?.burn || 0) > 0) burnPositions.push(getEnemyCenter(e.uid));
    });

    const zombieState = battleUI.heroStates.zombie_meat;
    const berserkPos = formation.includes('zombie_meat') && zombieState?.alive && zombieState?.berserked
      ? getHeroCenter('zombie_meat')
      : null;

    const colaState = battleUI.heroStates.shaken_cola;
    const colaPos = formation.includes('shaken_cola') && colaState?.alive && (colaState.colaStacks || 0) > 0
      ? getHeroCenter('shaken_cola')
      : null;

    canvas.setAmbientState({
      stunActive: stunHeadPositions.length > 0,
      burnActive: burnPositions.length > 0,
      stunHeadPositions,
      burnPositions,
      microwaveActive: (battleUI.microwaveActive || 0) > 0,
      berserkPos,
      colaPos,
    });
  }, [
    battleUI.enemies,
    battleUI.microwaveActive,
    battleUI.heroStates,
    save.formation,
    battleMode,
    drawerOpen,
  ]);

  useEffect(() => {
    return () => {
      Object.values(hitStopTimersRef.current).forEach((id) => clearTimeout(id));
      hitStopTimersRef.current = {};
    };
  }, []);

  // ---------- 暴露给 App 的轻量事件触发入口 ----------
  useImperativeHandle(ref, () => ({
    handleVfxEvent(event) {
      const canvas = vfxRef.current;
      switch (event.type) {
        case 'heroLunge': {
          restartCssAnim(heroRefs.current[event.heroId], 'animate-hero-lunge');
          break;
        }
        case 'heroHit': {
          restartCssAnim(heroRefs.current[event.heroId], 'animate-hero-hit');
          break;
        }
        case 'enemyLunge': {
          restartCssAnim(enemyRefs.current[event.enemyUid], 'animate-enemy-lunge');
          break;
        }
        case 'eggBounce': {
          restartCssAnim(eggRef.current, 'animate-egg-bounce');
          break;
        }
        case 'enemyHit': {
          triggerEnemyHit(event.targetEnemyUid);
          break;
        }
        case 'shake': {
          triggerArenaShake(Boolean(event.heavy), Boolean(event.duringMicrowave));
          break;
        }
        case 'hitStop': {
          const uid = event.targetEnemyUid || enemies[0]?.uid;
          const el = uid ? enemyRefs.current[uid] : null;
          const ms = event.durationMs || 50;
          if (uid && hitStopTimersRef.current[uid]) clearTimeout(hitStopTimersRef.current[uid]);
          if (el) {
            el.classList.remove('animate-enemy-hit');
            el.classList.add('animate-enemy-hitstop');
          }
          if (uid) {
            hitStopTimersRef.current[uid] = window.setTimeout(() => {
              delete hitStopTimersRef.current[uid];
              if (enemyRefs.current[uid]) {
                restartCssAnim(enemyRefs.current[uid], 'animate-enemy-hit', ['animate-enemy-hit', 'animate-enemy-hitstop']);
              }
            }, ms);
          }
          break;
        }
        case 'vfx': {
          if (!canvas) return;
          const isEnemyToHero = event.vfxType === 'enemy_freeze' || event.vfxType === 'enemy_spicy';
          const fromPos = isEnemyToHero
            ? getEnemyCenter(event.enemyUid)
            : (event.heroId ? getHeroCenter(event.heroId) : getHeroCenter('egg'));

          let toPos;
          if (isEnemyToHero) {
            toPos = getHeroCenter(event.heroId);
          } else if (event.vfxType === 'egg_tap' && event.clickPos) {
            toPos = event.clickPos;
          } else if (event.targetEnemyUid) {
            toPos = getEnemyCenter(event.targetEnemyUid);
          } else if (Array.isArray(event.targetEnemyUids) && event.targetEnemyUids.length > 0) {
            toPos = getEnemyFormationCenter();
          } else {
            toPos = getEnemyCenter();
          }

          const options = {
            heavy: Boolean(event.heavy),
            color: event.color,
            goldOutline: (battleUI.microwaveActive || 0) > 0,
          };
          if (Array.isArray(event.targetHeroIds)) {
            options.targets = event.targetHeroIds.map((tid) => getHeroCenter(tid));
          } else if (Array.isArray(event.targetEnemyUids)) {
            options.targets = event.targetEnemyUids.map((uid) => getEnemyCenter(uid));
          }
          canvas.spawnVfx(event.vfxType, fromPos, toPos, options);
          break;
        }
        case 'floater': {
          if (!canvas) return;
          const pos = event.targetEnemyUid
            ? getEnemyCenter(event.targetEnemyUid)
            : event.heroId
            ? getHeroCenter(event.heroId)
            : getEnemyFormationCenter();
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

  // ---------- 点击战场砸蛋（抽屉打开时点上方露出战场先收起抽屉） ----------
  const handleStageClick = (e, specificEnemyUid = null) => {
    if (drawerOpen) {
      onCloseDrawer?.();
      return;
    }
    if (formationEditMode) return;

    const arena = arenaRef.current;
    let clickPos = null;
    if (arena && typeof e.clientX === 'number' && typeof e.clientY === 'number') {
      const rect = arena.getBoundingClientRect();
      clickPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    const now = performance.now();
    const streak = tapStreakRef.current;
    streak.count = (now - streak.lastTapAt < 450) ? streak.count + 1 : 1;
    streak.lastTapAt = now;
    if (streak.count >= 3) triggerArenaShake(false);

    onStageTap(clickPos, specificEnemyUid);
  };

  // ---------- 我方阵位点击换位 & Pointer 拖拽换位 ----------
  const handleAllySlotClick = (e, slotIdx) => {
    e.stopPropagation();
    if (!formationEditMode) return;
    if (selectedSlot === null) {
      setSelectedSlot(slotIdx);
      return;
    }
    if (selectedSlot === slotIdx) {
      setSelectedSlot(null);
      return;
    }
    onSwapOrMoveSlot(selectedSlot, slotIdx);
    setSelectedSlot(null);
  };

  const handleSlotPointerDown = (e, slotIdx) => {
    if (!formationEditMode || !formation[slotIdx]) return;
    dragSlotRef.current = slotIdx;
  };

  const handleArenaPointerMove = (e) => {
    if (!formationEditMode || dragSlotRef.current === null) return;
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    const slotEl = hit?.closest?.('[data-ally-slot]');
    if (slotEl) {
      const targetIdx = Number(slotEl.getAttribute('data-ally-slot'));
      setDragHoverSlot(Number.isNaN(targetIdx) ? null : targetIdx);
    } else {
      setDragHoverSlot(null);
    }
  };

  const handleArenaPointerUp = (e) => {
    if (!formationEditMode || dragSlotRef.current === null) return;
    const fromSlot = dragSlotRef.current;
    dragSlotRef.current = null;
    setDragHoverSlot(null);
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    const slotEl = hit?.closest?.('[data-ally-slot]');
    if (slotEl) {
      const toSlot = Number(slotEl.getAttribute('data-ally-slot'));
      if (!Number.isNaN(toSlot) && toSlot !== fromSlot) {
        onSwapOrMoveSlot(fromSlot, toSlot);
        setSelectedSlot(null);
      }
    }
  };

  const benchHeroes = HEROES.filter((h) => save.heroes[h.id]?.unlocked && !formation.includes(h.id));

  const handlePickBenchHero = (heroId) => {
    const targetSlot = selectedSlot !== null
      ? selectedSlot
      : formation.indexOf(null) >= 0
      ? formation.indexOf(null)
      : 4;
    onAssignHeroToSlot(heroId, targetSlot);
    setSelectedSlot(null);
  };

  const showBossBanner = battleMode !== 'main' || (stageInfo.isBoss && !save.bossFailed);

  return (
    <section
      ref={arenaRef}
      onClick={(e) => handleStageClick(e, null)}
      onPointerMove={handleArenaPointerMove}
      onPointerUp={handleArenaPointerUp}
      onPointerCancel={() => { dragSlotRef.current = null; setDragHoverSlot(null); }}
      onAnimationEnd={(e) => {
        if (e.target === arenaRef.current) {
          arenaRef.current.classList.remove('animate-arena-shake', 'animate-arena-shake-heavy');
        }
      }}
      className={`relative flex-1 w-full bg-gradient-to-b ${
        battleMode === 'dailyBoss'
          ? 'from-indigo-950 via-purple-950 to-slate-950'
          : battleMode === 'tower'
          ? 'from-fuchsia-950 via-slate-900 to-slate-950'
          : stageInfo.zone.bg
      } overflow-hidden select-none cursor-pointer`}
    >
      {/* ================= 冰箱层架环境背景层 ================= */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        {/* 顶部冷气薄雾光晕 */}
        <div
          className="absolute -top-12 left-1/2 -translate-x-1/2 w-[130%] h-44 rounded-full opacity-30 blur-2xl"
          style={{ background: 'radial-gradient(circle, rgba(186,230,253,0.45) 0%, rgba(15,23,42,0) 72%)' }}
        />
        {/* 透视冰箱玻璃层架地板 */}
        <svg className="absolute inset-0 w-full h-full opacity-30" viewBox="0 0 390 600" preserveAspectRatio="none">
          <defs>
            <linearGradient id="shelfGlass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {/* 后墙反光格栅 */}
          <line x1="0" y1="165" x2="390" y2="165" stroke="#7dd3fc" strokeWidth="1" strokeOpacity="0.35" />
          {/* 玻璃层架台面 */}
          <polygon points="0,165 390,165 390,540 0,540" fill="url(#shelfGlass)" />
          {/* 透视中线（左右阵营分界） */}
          <line x1="195" y1="172" x2="195" y2="515" stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="6 6" strokeOpacity="0.35" />
          {/* 层架横向深度辅助线 */}
          <line x1="16" y1="255" x2="374" y2="255" stroke="#bae6fd" strokeWidth="0.8" strokeOpacity="0.18" />
          <line x1="8" y1="355" x2="382" y2="355" stroke="#bae6fd" strokeWidth="0.9" strokeOpacity="0.22" />
          <line x1="0" y1="470" x2="390" y2="470" stroke="#bae6fd" strokeWidth="1.2" strokeOpacity="0.28" />
        </svg>
      </div>

      {/* 微波炉暴走氛围边框 */}
      {battleUI.microwaveActive > 0 && (
        <div className="absolute inset-0 bg-orange-600/12 border-2 border-orange-400/70 pointer-events-none animate-microwave-pulse z-10" />
      )}

      {/* ================= 1. 顶部悬浮信息区 ================= */}
      <div className="relative z-30 px-2.5 pt-2 flex flex-col gap-1.5 pointer-events-none">
        {/* 第一行：左侧阵营光环 + 阵型信息｜右侧返回/挑战Boss */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 min-w-0">
            <div className={`text-[10px] px-2 py-0.5 rounded-full border font-bold truncate ${
              platterBonus.active ? 'bg-amber-500/20 border-amber-400/60 text-amber-200' : 'bg-slate-950/70 border-slate-700 text-slate-400'
            }`}>
              🍱 {platterBonus.label}
            </div>
            {battleMode !== 'dailyBoss' && (
              <span className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-slate-950/75 border border-sky-700/60 text-sky-300">
                {battleUI.formationName || stageInfo.formationName} ({battleUI.aliveEnemyCount ?? enemies.length}/{enemies.length})
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0 pointer-events-auto">
            {battleMode !== 'main' ? (
              <button
                onClick={(e) => { e.stopPropagation(); onReturnMain(); }}
                className="px-2 py-0.5 rounded-full bg-slate-900/90 border border-sky-400/60 text-sky-200 text-[10px] font-black flex items-center gap-1 active:scale-95"
              >
                <ArrowLeft className="w-3 h-3" /> 返回主线
              </button>
            ) : save.bossFailed && (
              <button
                onClick={(e) => { e.stopPropagation(); onRetryBoss(); }}
                className="px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black shadow flex items-center gap-1 animate-bounce active:scale-95"
              >
                <Crown className="w-3 h-3" /> 挑战 Boss
              </button>
            )}
          </div>
        </div>

        {/* 第二行：居中总血条 / 倒计时 / 主怪特性胶囊 */}
        <div className="flex flex-col items-center gap-1">
          {showBossBanner && (
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-950/90 border border-red-500/80 text-red-200 text-[10px] font-black shadow">
              <Clock className="w-3 h-3" />
              <span>
                {battleMode === 'dailyBoss'
                  ? `深夜饿死鬼 · ${battleUI.timer.toFixed(1)}s`
                  : battleMode === 'tower'
                  ? `大扫除 第${save.towerFloor}层 · ${battleUI.timer.toFixed(1)}s`
                  : `温区 BOSS 倒计时 ${battleUI.timer.toFixed(1)}s`}
              </span>
            </div>
          )}

          <div className="flex items-center justify-center flex-wrap gap-1">
            <span className="text-[11px] font-black text-white drop-shadow">
              {battleMode === 'dailyBoss'
                ? '👻 深夜饿死鬼 (累计伤害模式)'
                : battleMode === 'tower'
                ? `${towerInfo?.isBoss ? '👑 ' : '🧹 '}${towerInfo?.name || '大扫除'} · 第${save.towerFloor}层`
                : `${stageInfo.isBoss ? '👑 ' : stageInfo.isMiniBoss ? '⚔️ ' : ''}${primaryBoss?.monster?.displayName || stageInfo.name}`}
            </span>
            {activeTrait && (
              <button
                onClick={(e) => { e.stopPropagation(); setShowTraitTip((v) => !v); }}
                className={`pointer-events-auto text-[9px] font-black px-1.5 py-0.5 rounded-full border ${activeTrait.badgeClass} active:scale-95`}
              >
                {activeTrait.icon} {activeTrait.name}
              </button>
            )}
          </div>

          {showTraitTip && activeTrait && (
            <div
              onClick={(e) => { e.stopPropagation(); setShowTraitTip(false); }}
              className="pointer-events-auto px-2.5 py-0.5 rounded-md bg-slate-950/95 border border-sky-500/60 text-[9px] text-sky-200 font-bold max-w-[92%] text-center shadow"
            >
              {activeTrait.desc} · {activeTrait.counterTip}
            </div>
          )}

          {battleMode === 'dailyBoss' ? (
            <div className="px-3 py-0.5 rounded-full bg-purple-950/90 border border-purple-400 text-amber-300 text-xs font-black">
              累计伤害: {formatNum(battleUI.dailyDamage)}
            </div>
          ) : (
            <div className="w-56 h-3.5 bg-slate-950/90 rounded-full border border-slate-700 overflow-hidden relative shadow">
              <div
                className="h-full bg-gradient-to-r from-rose-600 to-amber-500 transition-all duration-100"
                style={{ width: `${hpPct}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-[9px] font-black text-white drop-shadow">
                敌方总血量 {formatNum(totalEnemyHp)} / {formatNum(totalEnemyMaxHp)}
              </span>
            </div>
          )}
        </div>

        {/* 战败智能引导条 */}
        {battleMode === 'main' && bossFailTip && !formationEditMode && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="pointer-events-auto px-2.5 py-1 rounded-lg bg-amber-950/92 border border-amber-400/70 text-amber-200 text-[10px] font-bold flex items-center justify-between gap-1.5 shadow-lg"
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
      </div>

      {/* ================= 2. 中央左右 2-3 对峙战场舞台 ================= */}
      {/* 抽屉打开时将舞台完整缩放至顶部 34% 透视窗口内，避免与顶部血条或抽屉重叠 */}
      <div
        style={drawerOpen ? { transform: 'translateY(-4%) scale(0.49)', transformOrigin: '50% 0%' } : undefined}
        className="absolute inset-0 z-10 transition-transform duration-200"
      >
        {/* ---- 左侧：我方 2-3 阵型 5 格 ---- */}
        {ALLY_SLOTS.map((slotDef) => {
          const hid = formation[slotDef.slot];
          if (!hid && !formationEditMode) return null;

          const cfg = hid ? HEROES.find((h) => h.id === hid) : null;
          const st = hid
            ? (battleUI.heroStates[hid] || { hp: 100, maxHp: 100, energy: 0, alive: true, berserked: false, frozen: 0, colaStacks: 0 })
            : null;
          const rStyle = cfg ? RARITY_STYLES[cfg.rarity] : null;
          const isFrozen = st?.alive && (st.frozen || 0) > 0;
          const isSelected = formationEditMode && selectedSlot === slotDef.slot;
          const isDragOver = formationEditMode && dragHoverSlot === slotDef.slot;
          const isFront = slotDef.row === 'front';

          return (
            <div
              key={`ally_${slotDef.slot}`}
              data-ally-slot={slotDef.slot}
              onClick={(e) => handleAllySlotClick(e, slotDef.slot)}
              onPointerDown={(e) => handleSlotPointerDown(e, slotDef.slot)}
              style={{
                left: `${slotDef.xPct}%`,
                top: `${slotDef.yPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute flex flex-col items-center ${formationEditMode ? 'z-30 cursor-pointer' : 'z-10'}`}
            >
              {/* 脚底站位圆盘 / 地面投影 */}
              <div
                className={`absolute left-1/2 -translate-x-1/2 bottom-2.5 w-12 h-3.5 rounded-full pointer-events-none transition ${
                  isSelected
                    ? 'bg-amber-400/55 ring-2 ring-amber-300 scale-110'
                    : isDragOver
                    ? 'bg-sky-400/55 ring-2 ring-sky-300 scale-110'
                    : isFront
                    ? 'bg-sky-400/20 border border-sky-400/35'
                    : 'bg-slate-950/55 border border-slate-500/25'
                }`}
              />

              {hid && cfg && st ? (
                <div
                  ref={(el) => {
                    if (el) heroRefs.current[hid] = el;
                    else delete heroRefs.current[hid];
                  }}
                  onAnimationEnd={(e) => e.currentTarget.classList.remove('animate-hero-lunge', 'animate-hero-hit')}
                  className={`relative flex flex-col items-center ${!st.alive && !formationEditMode ? 'opacity-30 grayscale' : ''}`}
                >
                  {/* 阵位标签（编辑态显示前排/后排战术提示） */}
                  {formationEditMode && (
                    <span className={`mb-0.5 text-[8px] font-black px-1 rounded ${
                      isFront ? 'bg-amber-500 text-slate-950' : 'bg-sky-700 text-sky-100'
                    }`}>
                      {slotDef.shortLabel}
                    </span>
                  )}

                  {/* 角色主体框 */}
                  <div className={`relative w-11 h-11 rounded-xl border-2 transition ${
                    isSelected
                      ? 'border-amber-300 ring-2 ring-amber-400/70 scale-110'
                      : isDragOver
                      ? 'border-sky-300 ring-2 ring-sky-400/70 scale-105'
                      : isFrozen
                      ? 'border-cyan-300 shadow-cyan-400/70 shadow-md'
                      : st.berserked
                      ? 'border-orange-400 shadow-orange-500/70 shadow-md'
                      : rStyle.border
                  } bg-slate-900/90 flex items-center justify-center overflow-hidden shadow-lg`}>
                    <HeroAvatar id={hid} size={38} className={isFrozen ? 'opacity-80' : ''} />
                    {isFrozen && (
                      <div className="absolute inset-0 bg-cyan-400/35 flex items-center justify-center text-sm">❄️</div>
                    )}
                    {st.berserked && st.alive && (
                      <span className="absolute bottom-0 right-0 text-[9px] bg-orange-600/90 px-0.5 rounded-tl font-black">🔥</span>
                    )}
                    {hid === 'shaken_cola' && (st.colaStacks || 0) > 0 && st.alive && (
                      <span className="absolute top-0 left-0 text-[8px] bg-amber-600/95 text-white px-1 rounded-br font-black">
                        {st.colaStacks}
                      </span>
                    )}
                  </div>

                  {/* 布阵模式右上角下阵按钮 */}
                  {formationEditMode && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onRemoveFromSlot(slotDef.slot); }}
                      className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center shadow active:scale-90 z-40"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}

                  {/* 独立微型血条 + 怒气条 */}
                  <div className="w-11 h-1.5 bg-slate-950/90 rounded-full mt-0.5 overflow-hidden border border-slate-800">
                    <div className="h-full bg-emerald-400 transition-all duration-100" style={{ width: `${Math.max(0, (st.hp / st.maxHp) * 100)}%` }} />
                  </div>
                  <div className="w-11 h-1 bg-slate-950/90 rounded-full mt-0.5 overflow-hidden">
                    <div className="h-full bg-amber-400 transition-all duration-100" style={{ width: `${Math.min(100, st.energy)}%` }} />
                  </div>
                </div>
              ) : (
                /* 空阵位占位框（仅布阵模式可见） */
                <div className={`flex flex-col items-center`}>
                  <span className={`mb-0.5 text-[8px] font-black px-1 rounded ${
                    isFront ? 'bg-amber-500/80 text-slate-950' : 'bg-sky-800/80 text-sky-200'
                  }`}>
                    {slotDef.shortLabel}
                  </span>
                  <div className={`w-11 h-11 rounded-xl border-2 border-dashed flex flex-col items-center justify-center text-[9px] font-black transition ${
                    isSelected || isDragOver
                      ? 'border-amber-300 bg-amber-500/25 text-amber-200 scale-105'
                      : isFront
                      ? 'border-amber-400/50 bg-slate-900/55 text-amber-200/80'
                      : 'border-sky-400/40 bg-slate-900/45 text-sky-300/75'
                  }`}>
                    <span>{isFront ? '🛡️' : '⚔️'}</span>
                    <span className="text-[8px]">空位</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* ---- 右侧：敌方 2-3 阵型多怪物渲染 ---- */}
        {enemies.map((enemy) => {
          const slotDef = enemy.centered
            ? SOLO_BOSS_SLOT
            : (ENEMY_SLOTS[enemy.slot] || ENEMY_SLOTS[0]);
          const eHpPct = battleMode === 'dailyBoss'
            ? 100
            : Math.max(0, Math.min(100, (enemy.hp / Math.max(1, enemy.maxHp)) * 100));
          const spriteSize = enemy.centered ? 90 : (enemy.isBoss ? 60 : enemy.isMiniBoss ? 54 : 46);

          return (
            <div
              key={enemy.uid}
              onClick={(e) => {
                if (!enemy.alive) return;
                e.stopPropagation();
                handleStageClick(e, enemy.uid);
              }}
              style={{
                left: `${slotDef.xPct}%`,
                top: `${slotDef.yPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute flex flex-col items-center transition-all duration-200 ${
                enemy.alive ? 'opacity-100 scale-100 z-10' : 'opacity-0 scale-75 pointer-events-none z-0'
              }`}
            >
              {/* 怪物脚底投影 */}
              <div
                className={`absolute left-1/2 -translate-x-1/2 bottom-3 rounded-full pointer-events-none ${
                  enemy.isBoss || enemy.centered
                    ? 'w-16 h-4 bg-rose-500/25 border border-rose-400/35'
                    : 'w-11 h-3 bg-slate-950/60 border border-rose-500/20'
                }`}
              />

              {/* 怪物形象 + 独立受击/冲锋目标 */}
              <div
                ref={(el) => {
                  if (el) enemyRefs.current[enemy.uid] = el;
                  else delete enemyRefs.current[enemy.uid];
                }}
                onAnimationEnd={(e) => e.currentTarget.classList.remove('animate-enemy-hit', 'animate-enemy-lunge')}
                className="relative flex flex-col items-center"
              >
                {/* 头顶状态小图标（不与血条重叠） */}
                <div className="flex items-center gap-0.5 mb-0.5 min-h-[12px]">
                  {enemy.monster?.trait && (
                    <span className="text-[8px] px-1 rounded bg-slate-950/85 border border-slate-600">
                      {enemy.monster.trait.icon}
                    </span>
                  )}
                  {enemy.debuffs?.burn > 0 && <span className="text-[8px] bg-red-600/90 px-0.5 rounded">🔥</span>}
                  {enemy.debuffs?.poison > 0 && <span className="text-[8px] bg-lime-600/90 px-0.5 rounded">☠️</span>}
                  {enemy.debuffs?.defDown > 0 && <span className="text-[8px] bg-sky-600/90 px-0.5 rounded">💧</span>}
                  {enemy.debuffs?.stun > 0 && <span className="text-[8px] bg-purple-600/90 px-0.5 rounded">💫</span>}
                  {enemy.debuffs?.vuln > 0 && <span className="text-[8px] bg-rose-600/90 px-0.5 rounded">💔</span>}
                </div>

                <EnemyAvatar
                  mode={battleMode}
                  zoneIdx={battleMode === 'tower' ? save.towerFloor : stageInfo.zoneIdx}
                  isBoss={enemy.isBoss || enemy.isMiniBoss || battleMode === 'dailyBoss'}
                  size={spriteSize}
                  monster={enemy.monster}
                />

                {/* 单体微型血条 */}
                {battleMode !== 'dailyBoss' && (
                  <div className={`${enemy.isBoss ? 'w-14 h-1.5' : 'w-11 h-1.5'} bg-slate-950/90 rounded-full mt-0.5 overflow-hidden border border-slate-800`}>
                    <div className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-100" style={{ width: `${eHpPct}%` }} />
                  </div>
                )}

                {/* 怪物简称 */}
                <span className="text-[8px] font-bold text-slate-200/90 max-w-[64px] truncate drop-shadow mt-0.5">
                  {enemy.isBoss ? `👑${enemy.monster?.name || ''}` : (enemy.monster?.name || '')}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* ================= 3. 底部战场操作层 / 原地布阵工具条 ================= */}
      {!drawerOpen && (
        formationEditMode ? (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-2 inset-x-2 z-30 rounded-2xl bg-slate-950/92 border border-sky-500/60 p-2.5 space-y-2 shadow-2xl backdrop-blur-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-[10px] font-bold text-sky-200 leading-tight">
                <div>🛡️ 前排(先承伤) · ⚔️ 后排(受保护)</div>
                <div className="text-[9px] text-slate-400 mt-0.5">点击或拖动我方阵位即可换位</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={onAutoSmartFormation}
                  className="px-2 py-1 rounded-lg bg-sky-600 text-white text-[10px] font-black flex items-center gap-1 active:scale-95"
                >
                  <Sparkles className="w-3 h-3" /> 最优布阵
                </button>
                <button
                  onClick={() => onToggleFormationMode(false)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-black flex items-center gap-0.5 active:scale-95"
                >
                  <Check className="w-3 h-3" /> 完成
                </button>
              </div>
            </div>

            {/* 未上阵备选食材栏 */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {benchHeroes.length === 0 ? (
                <span className="text-[10px] text-slate-400 py-1">已解锁食材均已上阵（点击阵位右上角 × 可下阵）</span>
              ) : (
                benchHeroes.map((cfg) => {
                  const rStyle = RARITY_STYLES[cfg.rarity];
                  const h = save.heroes[cfg.id];
                  return (
                    <button
                      key={cfg.id}
                      onClick={() => handlePickBenchHero(cfg.id)}
                      className={`shrink-0 flex items-center gap-1.5 px-2 py-1 rounded-xl bg-slate-900 border ${rStyle.border} active:scale-95`}
                    >
                      <HeroAvatar id={cfg.id} size={26} />
                      <div className="text-left">
                        <div className="text-[10px] font-black text-white max-w-[68px] truncate">{cfg.name}</div>
                        <div className="text-[9px] text-amber-300 font-bold">Lv.{h?.level || 1} · 点此上阵</div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <div className="absolute bottom-3 inset-x-3 z-30 flex items-end justify-between pointer-events-none">
            {/* 左下角：主角临期鸡蛋督战位 */}
            <div className="flex flex-col items-center pointer-events-none">
              <div
                ref={eggRef}
                onAnimationEnd={() => eggRef.current?.classList.remove('animate-egg-bounce')}
                className="drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)]"
              >
                <HeroAvatar id="egg" size={50} />
              </div>
              <span className="text-[9px] font-black bg-amber-500/25 text-amber-200 px-1.5 py-0.5 rounded-full border border-amber-400/50 mt-0.5">
                点屏 / 点怪砸蛋
              </span>
            </div>

            {/* 右下角：快捷布阵按钮 + 微波炉加热大按钮 */}
            <div className="flex items-end gap-2 pointer-events-auto">
              <button
                onClick={(e) => { e.stopPropagation(); onToggleFormationMode(true); }}
                className="w-12 h-12 rounded-2xl bg-slate-900/90 border-2 border-sky-400/70 text-sky-200 flex flex-col items-center justify-center shadow-lg active:scale-95"
              >
                <LayoutGrid className="w-4 h-4" />
                <span className="text-[9px] font-black mt-0.5">布阵</span>
              </button>

              <button
                onClick={(e) => { e.stopPropagation(); onActivateMicrowave(); }}
                disabled={battleUI.microwaveEnergy < 100 && battleUI.microwaveActive <= 0}
                className={`w-14 h-14 rounded-2xl border-2 flex flex-col items-center justify-center transition active:scale-95 shadow-xl ${
                  battleUI.microwaveActive > 0
                    ? 'bg-orange-600 border-yellow-300 text-white animate-pulse shadow-orange-500/60'
                    : battleUI.microwaveEnergy >= 100
                    ? 'bg-gradient-to-br from-orange-500 to-red-600 border-amber-300 text-white shadow-orange-600/50 animate-bounce'
                    : 'bg-slate-900/90 border-slate-700 text-slate-400'
                }`}
              >
                <Flame className="w-5 h-5" />
                <span className="text-[10px] font-black leading-tight mt-0.5">
                  {battleUI.microwaveActive > 0
                    ? `${battleUI.microwaveActive.toFixed(0)}s`
                    : battleUI.microwaveEnergy >= 100
                    ? '微波炉!'
                    : `${Math.floor(battleUI.microwaveEnergy)}%`}
                </span>
              </button>
            </div>
          </div>
        )
      )}

      {/* 高性能 2D Canvas 攻击特效与飘字覆盖层 */}
      <BattleVfxCanvas ref={vfxRef} />
    </section>
  );
});

export default BattleArena;
