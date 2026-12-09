import React, { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import {
  ArrowLeft, Check, ChevronRight, Clock, Crown, FastForward, Flame, Gift,
  LayoutGrid, Lock, Package, PackageOpen, Sparkles, Swords, TrendingUp, Wrench, X, Zap,
} from 'lucide-react';
import { HEROES, RARITY_STYLES } from '../data/heroes';
import { DUNGEON_BG_IMAGES } from '../data/stages';
import { ALLY_SLOTS, ENEMY_SLOTS, SOLO_BOSS_SLOT, BATTLE_STAGE_LAYOUT } from '../data/formations';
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

// 去掉方框后用稀有度脚底光环区分红/橙/紫将
const RARITY_AURA = {
  red: 'bg-rose-500/28 border-rose-400/60 shadow-[0_0_12px_rgba(244,63,94,0.45)]',
  orange: 'bg-amber-500/26 border-amber-400/55 shadow-[0_0_10px_rgba(245,158,11,0.4)]',
  purple: 'bg-purple-500/26 border-purple-400/50 shadow-[0_0_10px_rgba(168,85,247,0.38)]',
};

const QUICK_TONE_BTN = {
  gold: 'comic-btn-gold text-[#080d18]',
  emerald: 'comic-btn-emerald text-[#052e16]',
  sky: 'comic-btn-sky text-white',
  crimson: 'comic-btn-crimson text-white',
  slate: 'comic-btn-slate text-slate-200',
};

const QUICK_TONE_DOT = {
  gold: 'bg-amber-400 text-amber-300',
  emerald: 'bg-emerald-400 text-emerald-300',
  sky: 'bg-sky-400 text-sky-300',
  crimson: 'bg-rose-500 text-rose-300',
  slate: 'bg-slate-400 text-slate-300',
};

const renderQuickIcon = (iconKey, cls = 'w-3 h-3 shrink-0') => {
  switch (iconKey) {
    case 'box': return <Package className={cls} />;
    case 'idle': return <Zap className={cls} />;
    case 'formation': return <Swords className={cls} />;
    case 'gift': return <Gift className={cls} />;
    case 'upgrade': return <TrendingUp className={cls} />;
    case 'equip': return <Wrench className={cls} />;
    case 'flame': return <Flame className={cls} />;
    default: return <Sparkles className={cls} />;
  }
};

const BattleArena = forwardRef(function BattleArena(
  {
    battleMode,
    stageInfo,
    save,
    battleUI,
    platterBonus,
    bossFailTip,
    bossFailActions = [],
    stageBanner,
    nextStageMilestone,
    smartGoal = null,
    idleElapsedSec = 0,
    quickIdleLeft = 0,
    hasEmptyFormationSlot = false,
    drawerOpen,
    drawerFull = false,
    uiScale = 'large',
    battleSpeed = 1,
    speedUnlocked = false,
    formationEditMode,
    onToggleFormationMode,
    onToggleBattleSpeed,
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
    onClaimStageMilestone,
    onOpenStageMap,
    onOpenIdleChest,
    onTriggerSmartGoal,
    onQuickJump,
  },
  ref
) {
  const arenaRef = useRef(null);
  const eggRef = useRef(null);
  const heroRefs = useRef({});
  const enemyRefs = useRef({});
  const vfxRef = useRef(null);
  const hitStopTimersRef = useRef({});
  const calloutTimersRef = useRef({});
  const calloutSeqRef = useRef(0);
  const tapStreakRef = useRef({ lastTapAt: 0, count: 0 });
  const dragSlotRef = useRef(null);

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [dragHoverSlot, setDragHoverSlot] = useState(null);
  const [showTraitTip, setShowTraitTip] = useState(false);
  const [heroCallouts, setHeroCallouts] = useState({});

  const formation = normalizeFormation(save.formation, save.team, save.heroes);
  const enemies = Array.isArray(battleUI.enemies) ? battleUI.enemies : [];
  const totalEnemyHp = battleUI.totalEnemyHp ?? battleUI.enemyHp ?? 0;
  const totalEnemyMaxHp = Math.max(1, battleUI.totalEnemyMaxHp ?? battleUI.enemyMaxHp ?? 1);
  const hpPct = battleMode === 'dailyBoss' ? 100 : Math.max(0, Math.min(100, (totalEnemyHp / totalEnemyMaxHp) * 100));

  const towerInfo = battleMode === 'tower' ? FORMULAS.getTowerInfo(save.towerFloor) : null;
  const primaryBoss = enemies.find((e) => e.isBoss || e.isMiniBoss) || enemies[0] || null;
  const activeTrait = battleMode === 'dailyBoss' ? null : (battleUI.monsterTrait || primaryBoss?.monster?.trait || null);

  const triggerHeroCallout = (heroId, rawText) => {
    if (!heroId || !rawText) return;
    const cleaned = String(rawText).replace(/^[^\u4e00-\u9fa5【]+/, '').slice(0, 12);
    if (!cleaned) return;
    const seq = ++calloutSeqRef.current;
    if (calloutTimersRef.current[heroId]) clearTimeout(calloutTimersRef.current[heroId]);
    setHeroCallouts((prev) => ({ ...prev, [heroId]: { id: seq, text: cleaned } }));
    calloutTimersRef.current[heroId] = window.setTimeout(() => {
      delete calloutTimersRef.current[heroId];
      setHeroCallouts((prev) => {
        if (!prev[heroId] || prev[heroId].id !== seq) return prev;
        const next = { ...prev };
        delete next[heroId];
        return next;
      });
    }, 860);
  };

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
      return getRelCenter(enemyRefs.current[enemyUid], 0.73, 0.62);
    }
    const alive = enemies.find((e) => e.alive) || enemies[0];
    if (alive && enemyRefs.current[alive.uid]) {
      return getRelCenter(enemyRefs.current[alive.uid], 0.73, 0.62);
    }
    return getRelCenter(null, 0.73, 0.62);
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
    if (alive.length === 0) return getRelCenter(null, 0.73, 0.62);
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
    if (heroId === 'egg') return getRelCenter(eggRef.current, 0.13, 0.9);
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

  // ---------- 持续环境特效同步（支持多怪眩晕星 & 多怪灼烧火星 + 过渡后锚点重校准） ----------
  useEffect(() => {
    const syncAmbientVfx = () => {
      const canvas = vfxRef.current;
      if (!canvas) return;
      if (drawerFull) {
        canvas.clearAll();
        canvas.setAmbientState({
          stunActive: false,
          burnActive: false,
          stunHeadPositions: [],
          burnPositions: [],
          microwaveActive: false,
          berserkPos: null,
          colaPos: null,
        });
        return;
      }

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
    };

    syncAmbientVfx();
    const resyncTimer = window.setTimeout(syncAmbientVfx, 220);
    return () => clearTimeout(resyncTimer);
  }, [
    battleUI.enemies,
    battleUI.microwaveActive,
    battleUI.heroStates,
    save.formation,
    battleMode,
    drawerOpen,
    drawerFull,
    formationEditMode,
  ]);

  useEffect(() => {
    return () => {
      Object.values(hitStopTimersRef.current).forEach((id) => clearTimeout(id));
      hitStopTimersRef.current = {};
      Object.values(calloutTimersRef.current).forEach((id) => clearTimeout(id));
      calloutTimersRef.current = {};
    };
  }, []);

  // ---------- 暴露给 App 的轻量事件触发入口 ----------
  useImperativeHandle(ref, () => ({
    handleVfxEvent(event) {
      if (drawerFull) return;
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
          if (event.vfxType === 'cola_ult' && event.heroId) {
            triggerHeroCallout(event.heroId, '【开盖喷射】');
          } else if (event.vfxType === 'zombie_berserk' && event.heroId) {
            triggerHeroCallout(event.heroId, '【解冻狂暴】');
          }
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
          if (event.floaterType === 'ult' && event.heroId && typeof event.text === 'string' && event.text.includes('【')) {
            triggerHeroCallout(event.heroId, event.text);
          }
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
      setHeroCallouts({});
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
  const activeBgImage = battleMode === 'dailyBoss'
    ? DUNGEON_BG_IMAGES.dailyBoss
    : battleMode === 'tower'
    ? DUNGEON_BG_IMAGES.tower
    : stageInfo.zone?.bgImage;

  const stageTransformStyle = drawerFull
    ? BATTLE_STAGE_LAYOUT.stageTransforms.drawerFull
    : drawerOpen
    ? BATTLE_STAGE_LAYOUT.stageTransforms.drawerOpen
    : formationEditMode
    ? BATTLE_STAGE_LAYOUT.stageTransforms.formationEdit
    : BATTLE_STAGE_LAYOUT.stageTransforms.normal;

  return (
    <section
      id="fk-battle-arena"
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
      {/* ================= 冰箱层架手绘战斗场景层（5 大温区 + 双副本专属背景） ================= */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        {activeBgImage && (
          <img
            key={activeBgImage}
            src={activeBgImage}
            alt=""
            draggable={false}
            className="fk-arena-bg-img absolute inset-0 w-full h-full object-cover object-center opacity-85 transition-opacity duration-500"
          />
        )}
        {/* 对比度暗角遮罩：保障顶部 HUD、角色立绘、血条与伤害飘字清晰锐利 */}
        <div className="fk-arena-vignette absolute inset-0 bg-gradient-to-b from-slate-950/42 via-transparent to-slate-950/48" />
        {/* 白天模式「冰箱开灯」暖白提亮滤镜层（黑夜模式默认透明） */}
        <div className="fk-arena-day-light absolute inset-0 pointer-events-none" />

        {/* 顶部温区氛围微光 */}
        <div
          className="absolute -top-12 left-1/2 -translate-x-1/2 w-[135%] h-40 rounded-full opacity-25 blur-2xl"
          style={{
            background:
              battleMode === 'dailyBoss'
                ? 'radial-gradient(circle, rgba(192,132,252,0.5) 0%, rgba(15,23,42,0) 72%)'
                : battleMode === 'tower'
                ? 'radial-gradient(circle, rgba(244,114,182,0.45) 0%, rgba(15,23,42,0) 72%)'
                : stageInfo.zoneIdx === 0
                ? 'radial-gradient(circle, rgba(251,191,36,0.42) 0%, rgba(15,23,42,0) 72%)'
                : stageInfo.zoneIdx === 1
                ? 'radial-gradient(circle, rgba(74,222,128,0.4) 0%, rgba(15,23,42,0) 72%)'
                : stageInfo.zoneIdx === 2
                ? 'radial-gradient(circle, rgba(251,146,60,0.4) 0%, rgba(15,23,42,0) 72%)'
                : 'radial-gradient(circle, rgba(125,211,252,0.5) 0%, rgba(15,23,42,0) 72%)',
          }}
        />

        {/* 低温区寒霜氛围点缀 */}
        {battleMode === 'main' && stageInfo.zoneIdx >= 3 && (
          <svg className="absolute inset-0 w-full h-full opacity-45" viewBox="0 0 390 600" preserveAspectRatio="none">
            <g fill="#e0f2fe" opacity="0.6">
              <circle cx="48" cy="185" r="2" />
              <circle cx="132" cy="212" r="1.5" />
              <circle cx="268" cy="176" r="2.2" />
              <circle cx="342" cy="228" r="1.8" />
              <circle cx="204" cy="272" r="1.6" />
              <circle cx="88" cy="390" r="1.5" />
              <circle cx="315" cy="412" r="2" />
            </g>
          </svg>
        )}
      </div>

      {/* 微波炉暴走氛围边框 */}
      {battleUI.microwaveActive > 0 && (
        <div className="absolute inset-0 bg-orange-600/12 border-2 border-orange-400/70 pointer-events-none animate-microwave-pulse z-10" />
      )}

      {/* ================= 1. 顶部悬浮毛玻璃 HUD（2 精简层，把主视窗还给冰箱战场） ================= */}
      <div className={`relative z-30 px-2.5 flex flex-col pointer-events-none ${drawerOpen ? 'pt-1 gap-1' : 'pt-2 gap-1.5'}`}>
        {/* Layer 1：关卡节点进度 + 波次 + 单个主上下文按钮（抽屉打开时隐去，腾出 34% 观战视窗） */}
        {!drawerOpen && (
          <div className="flex items-center justify-between gap-1.5">
            {battleMode === 'main' ? (() => {
              const curStage = save.stage || 1;
              const blockStart = Math.floor((curStage - 1) / 5) * 5 + 1;
              const nodes = [0, 1, 2, 3, 4].map((offset) => blockStart + offset);
              const waveIdx = battleUI.waveIndex || 0;
              const totalWaves = battleUI.totalWaves || stageInfo.totalWaves || 1;
              return (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onOpenStageMap?.('zones'); }}
                  className="pointer-events-auto fk-hud-glass rounded-full px-2.5 py-1 flex items-center gap-1.5 hover:border-sky-400/50 active:scale-[0.98] transition fk-num min-w-0"
                  title="查看 5 大温区与关卡进度"
                >
                  <div className="flex items-center gap-1">
                    {nodes.map((n) => {
                      const isCurrent = n === curStage;
                      const isCleared = n < curStage;
                      const isBossNode = n % 10 === 0;
                      const isMiniNode = n % 5 === 0 && !isBossNode;
                      return (
                        <span
                          key={n}
                          className={`text-[0.625rem] leading-none inline-flex items-center gap-0.5 ${
                            isCurrent
                              ? `px-1.5 py-[2px] rounded-full font-black shadow-sm ${
                                  isBossNode ? 'bg-rose-500 text-white' : 'bg-amber-400 text-[#080d18]'
                                }`
                              : isCleared
                              ? 'font-bold text-emerald-400/75 px-0.5'
                              : isBossNode
                              ? 'font-black text-rose-300/90 px-0.5'
                              : isMiniNode
                              ? 'font-black text-amber-300/90 px-0.5'
                              : 'font-bold text-slate-400 px-0.5'
                          }`}
                        >
                          {isBossNode && <Crown className="w-2.5 h-2.5 shrink-0" />}
                          {isMiniNode && !isCurrent && <Swords className="w-2.5 h-2.5 shrink-0" />}
                          <span>{isCurrent ? `第${n}关` : n}</span>
                        </span>
                      );
                    })}
                  </div>
                  <span className="w-px h-3 bg-white/15 shrink-0" />
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[0.59375rem] font-extrabold text-sky-200">
                      {save.bossFailed ? '蓄力' : `${waveIdx + 1}/${totalWaves}`}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: totalWaves }).map((_, idx) => {
                        const isFinal = idx === totalWaves - 1;
                        const done = idx < waveIdx;
                        const active = idx === waveIdx;
                        return (
                          <span
                            key={idx}
                            className={`w-1.5 h-1.5 rounded-full ${
                              done
                                ? 'bg-emerald-400'
                                : active
                                ? (isFinal && (stageInfo.isBoss || stageInfo.isMiniBoss) ? 'bg-rose-400 scale-125' : 'bg-amber-300 scale-125')
                                : (isFinal && stageInfo.isBoss ? 'bg-rose-800' : 'bg-slate-600')
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </button>
              );
            })() : (
              <div className="fk-hud-glass rounded-full px-3 py-1 text-[0.65625rem] font-black text-sky-200 inline-flex items-center gap-1.5 fk-num">
                <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-400 animate-pulse" />
                <span>{battleMode === 'dailyBoss' ? '深夜饿死鬼 · 30s 竞速' : `无尽大扫除 · 第${save.towerFloor}层`}</span>
              </div>
            )}

            <div className="flex items-center gap-1 shrink-0 pointer-events-auto">
              {battleMode !== 'main' ? (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onReturnMain(); }}
                  className="fk-hud-glass px-2.5 py-1 rounded-full text-[0.65625rem] font-bold text-slate-100 inline-flex items-center gap-1 hover:border-sky-400/50 active:scale-95 transition whitespace-nowrap"
                >
                  <ArrowLeft className="w-3 h-3" /> 返回主线
                </button>
              ) : save.bossFailed ? (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onRetryBoss(); }}
                  className="px-2.5 py-1 rounded-full comic-btn comic-btn-crimson text-[0.65625rem] font-black inline-flex items-center gap-1 animate-bounce whitespace-nowrap"
                >
                  <Crown className="w-3 h-3" /> 挑战第{Math.ceil(save.stage / 10) * 10}关Boss
                </button>
              ) : nextStageMilestone?.milestone && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (nextStageMilestone.claimable) {
                      onClaimStageMilestone?.(nextStageMilestone.milestone.stage);
                    } else {
                      onOpenStageMap?.('milestones');
                    }
                  }}
                  className={`px-2.5 py-1 rounded-full text-[0.625rem] font-black inline-flex items-center gap-1 whitespace-nowrap active:scale-95 transition ${
                    nextStageMilestone.claimable
                      ? 'comic-btn comic-btn-emerald'
                      : 'fk-hud-glass text-amber-200 hover:border-amber-400/45'
                  }`}
                >
                  <Gift className="w-3 h-3 shrink-0" />
                  <span>
                    {nextStageMilestone.claimable
                      ? `领礼盒${nextStageMilestone.claimableCount > 1 ? `(${nextStageMilestone.claimableCount})` : ''}`
                      : `${nextStageMilestone.milestone.stage}关礼盒`}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Layer 2：聚焦敌方名称 + 特性/激活拼盘 + 高亮血条/倒计时 */}
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center justify-center flex-wrap gap-1.5">
            <span className="text-[0.75rem] font-black text-white comic-text-stroke tracking-tight inline-flex items-center gap-1">
              {battleMode === 'dailyBoss' ? (
                '深夜饿死鬼 · 伤害竞速'
              ) : battleMode === 'tower' ? (
                <>
                  {towerInfo?.isBoss && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                  <span>{towerInfo?.name || '大扫除'} · 第{save.towerFloor}层</span>
                </>
              ) : (
                <>
                  {(stageInfo.isZoneFinalBoss || stageInfo.isBoss) && (
                    <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  )}
                  {stageInfo.isMiniBoss && !stageInfo.isBoss && (
                    <Swords className="w-3 h-3 text-sky-300 shrink-0" />
                  )}
                  <span>{primaryBoss?.monster?.displayName || stageInfo.name}</span>
                </>
              )}
            </span>

            {activeTrait && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setShowTraitTip((v) => !v); }}
                className={`pointer-events-auto text-[0.59375rem] font-black px-2 py-0.5 rounded-full border border-white/15 shadow-sm ${activeTrait.badgeClass} active:scale-95 transition`}
              >
                {activeTrait.icon} {activeTrait.name}
              </button>
            )}

            {platterBonus.active && !drawerOpen && (
              <span className="fk-hud-pill px-2 py-0.5 rounded-full text-[0.59375rem] font-bold text-amber-300 border border-amber-400/35 inline-flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 shrink-0" />
                <span>{platterBonus.label}</span>
              </span>
            )}
          </div>

          {showTraitTip && activeTrait && (
            <div
              onClick={(e) => { e.stopPropagation(); setShowTraitTip(false); }}
              className="pointer-events-auto fk-hud-glass px-3 py-1 rounded-full text-[0.625rem] text-sky-200 font-bold max-w-[92%] text-center"
            >
              {activeTrait.desc} · {activeTrait.counterTip}
            </div>
          )}

          <div className="flex items-center justify-center gap-1.5">
            {showBossBanner && (
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600/90 border border-rose-300/35 text-white text-[0.625rem] font-black fk-num shrink-0 shadow-sm">
                <Clock className="w-3 h-3" />
                <span>{battleUI.timer.toFixed(1)}s</span>
              </div>
            )}

            {battleMode === 'dailyBoss' ? (
              <div className="fk-hud-glass px-3.5 py-0.5 rounded-full text-amber-300 text-xs font-black fk-num">
                累计伤害 {formatNum(battleUI.dailyDamage)}
              </div>
            ) : (
              <div className={`${drawerOpen ? 'w-48 h-[0.9375rem]' : 'w-56 h-[1.0625rem]'} fk-hud-glass rounded-full p-[2px] overflow-hidden relative`}>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-500 via-orange-500 to-amber-400 transition-all duration-100 relative"
                  style={{ width: `${hpPct}%` }}
                >
                  <div className="absolute inset-x-0 top-0 h-[38%] bg-white/30 rounded-full" />
                </div>
                <span className="absolute inset-0 flex items-center justify-center text-[0.625rem] font-black text-white fk-num comic-text-stroke">
                  {battleUI.waveCooldownTicks > 0 ? '下一波怪进场中...' : `${formatNum(totalEnemyHp)} / ${formatNum(totalEnemyMaxHp)}`}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 单个动态悬浮提示槽（横幅 / 战败调优 / 下一步目标 三者互斥，无叠加） */}
        {stageBanner && !drawerOpen && (
          <div
            key={stageBanner.id}
            className="mx-auto mt-0.5 pointer-events-none w-[90%] max-w-[20.625rem] animate-comic-pop"
          >
            <div className={`px-3.5 py-2 rounded-2xl comic-card text-center ${
              stageBanner.kind === 'zoneClear'
                ? 'bg-gradient-to-b from-amber-400 via-amber-500 to-orange-600 text-[#080d18]'
                : stageBanner.kind === 'bossWarning'
                ? 'bg-gradient-to-b from-rose-500 via-red-600 to-rose-800 text-white'
                : stageBanner.kind === 'hundredClear'
                ? 'bg-gradient-to-b from-fuchsia-500 via-purple-600 to-indigo-800 text-amber-200'
                : 'bg-gradient-to-b from-emerald-500 to-teal-700 text-white'
            }`}>
              <div className={`text-xs font-black tracking-wide ${stageBanner.kind === 'zoneClear' ? '' : 'fk-title-stroke'}`}>
                {stageBanner.title}
              </div>
              {stageBanner.subtitle && (
                <div className="text-[0.625rem] font-extrabold opacity-95 mt-0.5">{stageBanner.subtitle}</div>
              )}
            </div>
          </div>
        )}

        {battleMode === 'main' && bossFailTip && !stageBanner && !formationEditMode && !drawerOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="pointer-events-auto mx-auto w-full max-w-[21.5rem] px-3 py-2 rounded-2xl fk-hud-glass text-amber-100 text-[0.65625rem] font-bold space-y-1.5 animate-comic-pop"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="leading-snug">{bossFailTip}</span>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onDismissFailTip?.(); }}
                className="shrink-0 w-5 h-5 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center transition"
                aria-label="关闭战败提示"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            {bossFailActions.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {bossFailActions.map((act) => (
                  <button
                    key={act.action + act.label}
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onQuickJump?.(act.action); }}
                    className={`px-2.5 py-1 rounded-full comic-btn text-[0.625rem] font-black inline-flex items-center gap-1 whitespace-nowrap ${
                      QUICK_TONE_BTN[act.tone] || QUICK_TONE_BTN.gold
                    }`}
                  >
                    {renderQuickIcon(act.icon, 'w-3 h-3 shrink-0')}
                    <span>{act.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {battleMode === 'main' && smartGoal && !bossFailTip && !stageBanner && !formationEditMode && !drawerOpen && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onTriggerSmartGoal?.(smartGoal); }}
              className="pointer-events-auto fk-hud-glass px-3 py-1 rounded-full text-[0.65625rem] font-bold text-slate-100 inline-flex items-center gap-1.5 hover:border-white/30 active:scale-95 transition whitespace-nowrap animate-comic-pop"
            >
              <span className={`w-4 h-4 rounded-full bg-white/10 inline-flex items-center justify-center ${
                (QUICK_TONE_DOT[smartGoal.tone] || QUICK_TONE_DOT.gold).split(' ')[1]
              }`}>
                {renderQuickIcon(smartGoal.icon, 'w-2.5 h-2.5')}
              </span>
              <span>{smartGoal.label}</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>
          </div>
        )}
      </div>

      {/* ================= 2. 冰箱玻璃层架透视 2-3 对峙战场舞台 ================= */}
      {/* 常态全员落脚玻璃层架；布阵态轻抬避让底部备选栏；抽屉打开时自动居中缩放至顶部 34% 视窗 */}
      <div
        style={stageTransformStyle}
        className="absolute inset-0 z-10 transition-transform duration-200 ease-out will-change-transform"
      >
        {/* 布阵模式：贴合冰箱玻璃层架的透视战术网格（明确区分前排承伤区 / 后排保护区 / 中线） */}
        {formationEditMode && (
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none z-0"
            viewBox="0 0 390 600"
            preserveAspectRatio="none"
          >
            {/* 后排保护区透视梯形 */}
            <polygon
              points="38,274 114,274 112,452 22,452"
              fill="rgba(14, 165, 233, 0.12)"
              stroke="rgba(56, 189, 248, 0.42)"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
            {/* 前排承伤区透视梯形 */}
            <polygon
              points="118,274 186,274 189,452 116,452"
              fill="rgba(251, 191, 36, 0.12)"
              stroke="rgba(251, 191, 36, 0.48)"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
            {/* 敌我交锋中线 */}
            <line
              x1="195"
              y1="266"
              x2="195"
              y2="460"
              stroke="#38bdf8"
              strokeWidth="1.6"
              strokeDasharray="6 5"
              strokeOpacity="0.65"
            />
            {/* 台面底部战术分区文字标注 */}
            <text x="69" y="446" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="900" opacity="0.85">
              后排 · 受保护
            </text>
            <text x="152" y="446" textAnchor="middle" fill="#fde68a" fontSize="9.5" fontWeight="900" opacity="0.9">
              前排 · 先承伤
            </text>
          </svg>
        )}
        {/* ---- 左侧：我方 2-3 阵型 5 格（去框高精自由立绘 + 稀有度脚底光环 + 景深排序） ---- */}
        {ALLY_SLOTS.map((slotDef) => {
          const hid = formation[slotDef.slot];
          if (!hid && !formationEditMode) return null;

          const cfg = hid ? HEROES.find((h) => h.id === hid) : null;
          const hSave = hid ? save.heroes[hid] : null;
          const st = hid
            ? (battleUI.heroStates[hid] || { hp: 100, maxHp: 100, energy: 0, alive: true, berserked: false, frozen: 0, colaStacks: 0 })
            : null;
          const isFrozen = st?.alive && (st.frozen || 0) > 0;
          const isFullEnergy = st?.alive && (st.energy >= 95 || st.berserked);
          const isSelected = formationEditMode && selectedSlot === slotDef.slot;
          const isDragOver = formationEditMode && dragHoverSlot === slotDef.slot;
          const isFront = slotDef.row === 'front';
          const slotScale = slotDef.scale || 1;
          const baseZ = slotDef.zIndex || 12;
          const callout = hid ? heroCallouts[hid] : null;
          const rarityAura = cfg ? (RARITY_AURA[cfg.rarity] || RARITY_AURA.purple) : '';
          const actorOrderIdx = (hid && !formationEditMode && st?.alive && Array.isArray(battleUI.nextActors))
            ? battleUI.nextActors.indexOf(hid)
            : -1;
          const ORDER_LABELS = ['①', '②', '③'];

          return (
            <div
              key={`ally_${slotDef.slot}`}
              data-ally-slot={slotDef.slot}
              onClick={(e) => handleAllySlotClick(e, slotDef.slot)}
              onPointerDown={(e) => handleSlotPointerDown(e, slotDef.slot)}
              style={{
                left: `${slotDef.xPct}%`,
                top: `${slotDef.yPct}%`,
                zIndex: formationEditMode ? (isSelected ? 40 : 25 + slotDef.slot) : baseZ,
                transform: `translate(-50%, -50%) scale(${slotScale})`,
              }}
              className={`absolute flex flex-col items-center ${formationEditMode ? 'cursor-pointer' : ''}`}
            >
              {/* 脚底透视落地阴影 + 稀有度光环 / 满怒脉冲阵盘 / 布阵选中高亮 */}
              <div className="absolute left-1/2 -translate-x-1/2 bottom-[1.375rem] w-14 h-3 rounded-full bg-slate-950/70 blur-[2px] pointer-events-none" />
              <div
                className={`absolute left-1/2 -translate-x-1/2 bottom-[1.3125rem] ${isFront ? 'w-16 h-4' : 'w-14 h-3.5'} rounded-full border pointer-events-none transition ${
                  isSelected
                    ? 'bg-amber-400/60 border-amber-200 ring-2 ring-amber-300 scale-115'
                    : isDragOver
                    ? 'bg-sky-400/60 border-sky-200 ring-2 ring-sky-300 scale-115'
                    : !hid
                    ? (isFront ? 'bg-amber-500/20 border-amber-400/40' : 'bg-slate-950/55 border-sky-400/30')
                    : !st.alive && !formationEditMode
                    ? 'bg-slate-950/40 border-slate-700/30'
                    : st.berserked
                    ? 'bg-orange-500/45 border-yellow-300 shadow-[0_0_16px_rgba(249,115,22,0.85)] animate-aura-pulse'
                    : isFullEnergy
                    ? 'bg-amber-400/40 border-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.75)] animate-aura-pulse'
                    : rarityAura
                }`}
              />

              {hid && cfg && st ? (
                <div
                  ref={(el) => {
                    if (el) heroRefs.current[hid] = el;
                    else delete heroRefs.current[hid];
                  }}
                  onAnimationEnd={(e) => e.currentTarget.classList.remove('animate-hero-lunge', 'animate-hero-hit')}
                  className="relative flex flex-col items-center"
                >
                  {/* 大招魔性喊招气泡 */}
                  {callout && !formationEditMode && (
                    <div
                      key={callout.id}
                      className="absolute -top-6 left-1/2 pointer-events-none z-40 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 border border-slate-950 text-slate-950 text-[0.5625rem] font-black whitespace-nowrap shadow-lg animate-ult-callout"
                    >
                      {callout.text}
                    </div>
                  )}

                  {/* 角色出手顺序角标（① 高亮脉冲提示下一位出手，②③ 半透明预告） */}
                  {!callout && !formationEditMode && actorOrderIdx >= 0 && actorOrderIdx < 3 && (
                    <span
                      className={`pointer-events-none mb-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[0.5625rem] font-black leading-none fk-num ${
                        actorOrderIdx === 0
                          ? 'bg-sky-300 text-[#080d18] ring-2 ring-sky-200/80 shadow-sm animate-pulse'
                          : 'bg-[#080e1a]/78 border border-white/15 text-sky-200/90'
                      }`}
                    >
                      {ORDER_LABELS[actorOrderIdx]}
                    </span>
                  )}

                  {/* 布阵模式阵位标签（前排/后排战术提示） */}
                  {formationEditMode && (
                    <span className={`mb-0.5 text-[0.5625rem] font-black px-1.5 py-[1px] rounded-full shadow ${
                      isFront ? 'bg-amber-400 text-slate-950' : 'bg-sky-600 text-white'
                    }`}>
                      {slotDef.shortLabel}
                    </span>
                  )}

                  {/* 角色无框自由立绘主体（独立待机呼吸层，前排突出立体投影） */}
                  <div
                    className={`relative flex items-center justify-center transition-all duration-200 ${
                      !st.alive && !formationEditMode
                        ? 'opacity-35 grayscale -rotate-12 translate-y-1'
                        : isSelected
                        ? 'scale-110 drop-shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                        : isDragOver
                        ? 'scale-105 drop-shadow-[0_0_10px_rgba(56,189,248,0.85)]'
                        : st.berserked
                        ? 'drop-shadow-[0_0_10px_rgba(249,115,22,0.85)]'
                        : isFront
                        ? 'drop-shadow-[0_7px_9px_rgba(2,6,23,0.85)]'
                        : 'drop-shadow-[0_5px_7px_rgba(2,6,23,0.72)]'
                    }`}
                  >
                    <div
                      className={st.alive && !isFrozen && !formationEditMode ? 'animate-unit-idle' : ''}
                      style={st.alive && !isFrozen && !formationEditMode ? { animationDelay: `${slotDef.slot * 0.34}s` } : undefined}
                    >
                      <HeroAvatar id={hid} size={BATTLE_STAGE_LAYOUT.heroSpriteSize} className={isFrozen ? 'opacity-85 brightness-110' : ''} />
                    </div>

                    {/* 阵亡小灵魂图标（凸显献祭/战损状态） */}
                    {!st.alive && !formationEditMode && (
                      <span className="absolute -top-2 right-0 text-xs drop-shadow pointer-events-none">👻</span>
                    )}

                    {/* 冰封水晶覆盖态 */}
                    {isFrozen && (
                      <div className="absolute inset-1 rounded-2xl bg-cyan-400/30 border border-cyan-200/75 flex items-center justify-center text-base backdrop-blur-[1px] pointer-events-none">
                        ❄️
                      </div>
                    )}

                    {/* 狂暴烈焰角标 */}
                    {st.berserked && st.alive && (
                      <span className="absolute -top-1 right-0 text-[0.625rem] bg-orange-600/95 border border-yellow-300/80 px-1 rounded-full font-black shadow">
                        🔥
                      </span>
                    )}

                    {/* 护盾/反伤角标 */}
                    {st.alive && (st.shield || 0) > 0 && (
                      <span className="absolute bottom-1 right-0 text-[0.5625rem] bg-cyan-500/95 border border-white/80 text-slate-950 px-1 rounded-full font-black shadow">
                        🛡️
                      </span>
                    )}

                    {/* 可乐气压层数徽章 */}
                    {hid === 'shaken_cola' && (st.colaStacks || 0) > 0 && st.alive && (
                      <span className="absolute top-0 -left-1 text-[0.5625rem] bg-amber-500 border border-slate-950 text-slate-950 px-1.5 rounded-full font-black shadow">
                        ⚡{st.colaStacks}
                      </span>
                    )}
                  </div>

                  {/* 布阵模式右上角下阵按钮 */}
                  {formationEditMode && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onRemoveFromSlot(slotDef.slot); }}
                      className="absolute top-2 -right-1 w-5 h-5 rounded-full bg-rose-600 border border-white/70 text-white flex items-center justify-center shadow-md active:scale-90 z-40"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}

                  {/* 紧凑统一微胶囊（HP + 护盾 / 怒气 / 行动条） */}
                  <div className="w-14 p-[1.5px] rounded-md bg-slate-950/75 border border-white/10 space-y-[1.5px] -mt-1 shadow">
                    <div className="relative w-full h-1.5 bg-slate-900/90 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-emerald-500 to-lime-300 transition-all duration-100" style={{ width: `${Math.max(0, (st.hp / st.maxHp) * 100)}%` }} />
                      {(st.shield || 0) > 0 && (
                        <div
                          className="absolute inset-y-0 left-0 bg-gradient-to-r from-cyan-200/90 to-white/95 transition-all duration-100"
                          style={{ width: `${Math.min(100, (st.shield / Math.max(1, st.maxHp)) * 100)}%` }}
                        />
                      )}
                    </div>
                    <div className="w-full h-[0.1875rem] bg-slate-900/90 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-100 ${st.energy >= 95 ? 'bg-yellow-300' : 'bg-amber-400'}`}
                        style={{ width: `${Math.min(100, st.energy)}%` }}
                      />
                    </div>
                    <div className="w-full h-[0.1875rem] bg-slate-900/90 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-100 ${(st.atb || 0) >= 90 ? 'bg-cyan-200' : 'bg-sky-400'}`}
                        style={{ width: `${Math.min(100, Math.max(0, st.atb || 0))}%` }}
                      />
                    </div>
                  </div>
                  {/* 角色简称 + 等级 + 彩色星阶微标 */}
                  <div className="flex items-center justify-center gap-0.5 mt-0.5 whitespace-nowrap">
                    <span className="text-[0.5625rem] font-extrabold text-slate-100 comic-text-stroke fk-num">
                      {cfg.shortName || cfg.name} <span className="text-amber-300">Lv.{hSave?.level || 1}</span>
                    </span>
                    {(hSave?.stars || 1) >= 6 && (() => {
                      const stTier = FORMULAS.getStarTierInfo(hSave.stars);
                      return (
                        <span className={`text-[0.4375rem] px-1 rounded border font-black leading-tight ${stTier.badgeClass}`}>
                          {stTier.shortBadge}
                        </span>
                      );
                    })()}
                  </div>
                </div>
              ) : (
                /* 空阵位占位框（仅布阵模式可见，放大匹配新比例） */
                <div className="flex flex-col items-center">
                  <span className={`mb-0.5 text-[0.5625rem] font-black px-1.5 rounded-full ${
                    isFront ? 'bg-amber-400/90 text-slate-950' : 'bg-sky-700/90 text-sky-100'
                  }`}>
                    {slotDef.shortLabel}
                  </span>
                  <div className={`w-14 h-14 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-[0.625rem] font-black transition ${
                    isSelected || isDragOver
                      ? 'border-amber-300 bg-amber-500/25 text-amber-200 scale-105'
                      : isFront
                      ? 'border-amber-400/55 bg-slate-900/55 text-amber-200/85'
                      : 'border-sky-400/45 bg-slate-900/45 text-sky-300/80'
                  }`}>
                    <span className="text-sm">{isFront ? '🛡️' : '⚔️'}</span>
                    <span className="text-[0.5625rem]">空位</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* ---- 右侧：敌方 2-3 透视梯形多怪物渲染（按定位分层尺寸 + 落地阴影 + 景深排序） ---- */}
        {enemies.map((enemy, idx) => {
          const slotDef = enemy.centered
            ? SOLO_BOSS_SLOT
            : (ENEMY_SLOTS[enemy.slot] || ENEMY_SLOTS[0]);
          const eHpPct = battleMode === 'dailyBoss'
            ? 100
            : Math.max(0, Math.min(100, (enemy.hp / Math.max(1, enemy.maxHp)) * 100));
          const { enemySpriteSizes } = BATTLE_STAGE_LAYOUT;
          const spriteSize = enemy.centered
            ? enemySpriteSizes.soloBoss
            : enemy.isBoss
            ? enemySpriteSizes.boss
            : enemy.isMiniBoss
            ? enemySpriteSizes.miniBoss
            : enemySpriteSizes.mob;
          const slotScale = slotDef.scale || 1;
          const baseZ = (slotDef.zIndex || 12) + (enemy.isBoss ? 2 : 0);
          const isStunned = (enemy.debuffs?.stun || 0) > 0;
          const isEnemyFrozen = (enemy.debuffs?.freeze || 0) > 0;
          const isControlled = isStunned || isEnemyFrozen;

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
                zIndex: enemy.alive ? baseZ : 1,
                transform: `translate(-50%, -50%) scale(${slotScale})`,
              }}
              className={`absolute flex flex-col items-center transition-all duration-200 ${
                enemy.alive ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              {/* 怪物脚底透视落地阴影 + Boss 威压阵环 */}
              <div
                className={`absolute left-1/2 -translate-x-1/2 bottom-[1.1875rem] rounded-full bg-slate-950/75 blur-[2px] pointer-events-none ${
                  enemy.centered ? 'w-26 h-5' : enemy.isBoss ? 'w-20 h-4' : 'w-14 h-3'
                }`}
              />
              <div
                className={`absolute left-1/2 -translate-x-1/2 bottom-[1.125rem] rounded-full pointer-events-none ${
                  enemy.centered
                    ? 'w-28 h-6 bg-purple-500/30 border border-purple-400/45 shadow-[0_0_18px_rgba(168,85,247,0.45)]'
                    : enemy.isBoss
                    ? 'w-22 h-5 bg-rose-500/30 border border-rose-400/45 shadow-[0_0_14px_rgba(244,63,94,0.4)]'
                    : 'w-14 h-3.5 bg-slate-950/60 border border-rose-500/25'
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
                {/* 头顶状态小图标（含冰冻/沉默/重伤/降攻） */}
                <div className="flex items-center justify-center flex-wrap gap-0.5 mb-0.5 min-h-[0.875rem] max-w-[5.125rem]">
                  {enemy.monster?.trait && (
                    <span className="text-[0.5625rem] px-1 rounded bg-slate-950/85 border border-slate-600 shadow">
                      {enemy.monster.trait.icon}
                    </span>
                  )}
                  {enemy.debuffs?.burn > 0 && <span className="text-[0.5625rem] bg-red-600/90 px-0.5 rounded">🔥</span>}
                  {enemy.debuffs?.poison > 0 && <span className="text-[0.5625rem] bg-lime-600/90 px-0.5 rounded">☠️</span>}
                  {enemy.debuffs?.defDown > 0 && <span className="text-[0.5625rem] bg-sky-600/90 px-0.5 rounded">💧</span>}
                  {isStunned && <span className="text-[0.5625rem] bg-purple-600/90 px-0.5 rounded">💫</span>}
                  {isEnemyFrozen && <span className="text-[0.5625rem] bg-cyan-500/95 px-0.5 rounded">❄️</span>}
                  {enemy.debuffs?.silence > 0 && <span className="text-[0.5625rem] bg-emerald-600/95 px-0.5 rounded">🔇</span>}
                  {enemy.debuffs?.antiHeal > 0 && <span className="text-[0.5625rem] bg-rose-700/95 px-0.5 rounded">🩸</span>}
                  {enemy.debuffs?.atkDown > 0 && <span className="text-[0.5625rem] bg-slate-600/95 px-0.5 rounded">⬇️</span>}
                  {enemy.debuffs?.vuln > 0 && <span className="text-[0.5625rem] bg-rose-600/90 px-0.5 rounded">💔</span>}
                </div>

                {/* 怪物待机呼吸层 + 漫画投影（冰冻态叠加微冰光） */}
                <div
                  className={`relative drop-shadow-[0_6px_8px_rgba(2,6,23,0.75)] ${enemy.alive && !isControlled ? 'animate-unit-idle' : ''} ${
                    isEnemyFrozen ? 'brightness-110 drop-shadow-[0_0_10px_rgba(56,189,248,0.85)]' : ''
                  }`}
                  style={enemy.alive && !isControlled ? { animationDelay: `${(idx + 1) * 0.41}s` } : undefined}
                >
                  <EnemyAvatar
                    mode={battleMode}
                    zoneIdx={battleMode === 'tower' ? save.towerFloor : stageInfo.zoneIdx}
                    isBoss={enemy.isBoss || enemy.isMiniBoss || battleMode === 'dailyBoss'}
                    size={spriteSize}
                    monster={enemy.monster}
                  />
                </div>

                {/* 单体血条 */}
                {battleMode !== 'dailyBoss' && (
                  <div className={`${enemy.isBoss ? 'w-18 h-2' : 'w-14 h-1.5'} bg-slate-950/85 rounded-full -mt-0.5 overflow-hidden border border-white/15 shadow`}>
                    <div className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-100" style={{ width: `${eHpPct}%` }} />
                  </div>
                )}

                {/* 怪物简称 */}
                <span className="text-[0.5625rem] font-extrabold text-slate-100 max-w-[5rem] truncate comic-text-stroke mt-0.5 inline-flex items-center gap-0.5">
                  {enemy.isBoss && <Crown className="w-2.5 h-2.5 text-amber-400 shrink-0" />}
                  <span className="truncate">{enemy.monster?.name || ''}</span>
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
            className="absolute bottom-2 inset-x-2 z-30 rounded-2xl comic-modal bg-[#0f1c33]/96 p-2.5 space-y-2 animate-comic-pop"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-[0.625rem] font-black text-sky-200 leading-tight">
                <div>🛡️ 前排(先承伤) · ⚔️ 后排(受保护)</div>
                <div className="text-[0.59375rem] text-slate-400 font-bold mt-0.5">点击或拖动我方阵位即可换位</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onAutoSmartFormation}
                  className="px-2.5 py-1.5 rounded-xl comic-btn comic-btn-sky text-[0.625rem] font-black flex items-center gap-1 whitespace-nowrap"
                >
                  <Sparkles className="w-3 h-3" /> 最优布阵
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFormationMode(false)}
                  className="px-3 py-1.5 rounded-xl comic-btn comic-btn-emerald text-[0.625rem] font-black flex items-center gap-0.5 whitespace-nowrap"
                >
                  <Check className="w-3 h-3" /> 完成
                </button>
              </div>
            </div>

            {/* 未上阵备选食材栏 */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {benchHeroes.length === 0 ? (
                <span className="text-[0.625rem] text-slate-400 py-1 font-bold">已解锁食材均已上阵（点击阵位右上角 × 可下阵）</span>
              ) : (
                benchHeroes.map((cfg) => {
                  const rStyle = RARITY_STYLES[cfg.rarity];
                  const h = save.heroes[cfg.id];
                  return (
                    <button
                      type="button"
                      key={cfg.id}
                      onClick={() => handlePickBenchHero(cfg.id)}
                      className={`shrink-0 flex items-center gap-1.5 px-2 py-1 rounded-xl comic-card-sm bg-[#162642] active:translate-y-[2px] transition ${rStyle.border}`}
                    >
                      <HeroAvatar id={cfg.id} size={30} />
                      <div className="text-left">
                        <div className="text-[0.625rem] font-black text-white max-w-[4.25rem] truncate">{cfg.name}</div>
                        <div className="text-[0.5625rem] text-amber-300 font-bold tabular-nums">Lv.{h?.level || 1} · 点此上阵</div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <div className="absolute bottom-2.5 inset-x-3 z-30 flex items-end justify-between pointer-events-none">
            {/* 左下角：主角「临期鸡蛋」+ 轻量毛玻璃「挂机箱」胶囊 */}
            <div className="flex items-end gap-1.5">
              <div className="relative flex flex-col items-center pointer-events-none">
                <div className="absolute left-1/2 -translate-x-1/2 bottom-3.5 w-14 h-3 rounded-full bg-slate-950/75 blur-[2px]" />
                <div className="absolute left-1/2 -translate-x-1/2 bottom-3 w-15 h-3.5 rounded-full bg-amber-400/24 border border-amber-300/45 shadow-[0_0_12px_rgba(251,191,36,0.35)]" />
                <div
                  ref={eggRef}
                  onAnimationEnd={() => eggRef.current?.classList.remove('animate-egg-bounce')}
                  className="relative drop-shadow-[0_6px_9px_rgba(2,6,23,0.82)]"
                >
                  <div className="animate-egg-idle">
                    <HeroAvatar id="egg" size={BATTLE_STAGE_LAYOUT.eggSpriteSize} />
                  </div>
                  <span className="absolute -top-0.5 -right-1 text-[0.5625rem] font-black fk-num px-1.5 py-[1px] rounded-full bg-amber-400 border border-[#080d18] text-[#080d18] shadow-sm">
                    Lv.{save.eggLevel}
                  </span>
                </div>
                <span className="text-[0.5625rem] font-extrabold text-amber-100 tracking-tight comic-text-stroke -mt-0.5 whitespace-nowrap">
                  点屏砸蛋
                </span>
              </div>

              {(() => {
                const isFull = idleElapsedSec >= 8 * 3600;
                const isReady = idleElapsedSec >= 60;
                const label = isFull
                  ? '已满'
                  : idleElapsedSec >= 3600
                  ? `${(idleElapsedSec / 3600).toFixed(1)}h`
                  : isReady
                  ? `${Math.floor(idleElapsedSec / 60)}分`
                  : quickIdleLeft > 0
                  ? `快挂×${quickIdleLeft}`
                  : '挂机';
                const ringCls = isFull
                  ? 'ring-1 ring-amber-400/80 text-amber-300 animate-bounce'
                  : isReady
                  ? 'ring-1 ring-emerald-400/65 text-emerald-300'
                  : 'text-sky-200 hover:border-white/25';

                return (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onOpenIdleChest?.(); }}
                    title="打开冰箱挂机收菜箱（随时领食盐与保鲜盒 / 每日快速挂机）"
                    className={`pointer-events-auto relative h-8 px-2.5 mb-0.5 rounded-full fk-hud-glass inline-flex items-center gap-1 text-[0.625rem] font-black fk-num whitespace-nowrap active:scale-95 transition ${ringCls}`}
                  >
                    {(!isReady && quickIdleLeft > 0) ? (
                      <Zap className="w-3 h-3 shrink-0" strokeWidth={2.4} />
                    ) : (
                      <PackageOpen className="w-3 h-3 shrink-0" strokeWidth={2.4} />
                    )}
                    <span>{label}</span>
                    {(isReady || quickIdleLeft > 0) && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.85)] shrink-0" />
                    )}
                  </button>
                );
              })()}
            </div>

            {/* 右下角：纵向双层战术胶囊（倍速 + 布阵）+ 圆形立体「微波炉」能量核心 */}
            <div className="flex items-center gap-2 pointer-events-auto">
              <div className="flex flex-col items-end gap-1.5">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onToggleBattleSpeed?.(); }}
                  title={speedUnlocked ? '切换战斗倍速 (×1 / ×2)' : '通关第 30 关解锁二倍速'}
                  className={`h-[1.6875rem] px-2.5 rounded-full fk-hud-glass inline-flex items-center gap-1 text-[0.625rem] font-black fk-num whitespace-nowrap active:scale-95 transition ${
                    speedUnlocked && battleSpeed === 2
                      ? 'border-amber-400/60 text-amber-300'
                      : speedUnlocked
                      ? 'text-slate-100 hover:border-white/25'
                      : 'text-slate-400 opacity-80'
                  }`}
                >
                  {speedUnlocked ? (
                    <FastForward className="w-3 h-3 shrink-0" strokeWidth={2.4} />
                  ) : (
                    <Lock className="w-3 h-3 shrink-0" strokeWidth={2.4} />
                  )}
                  <span>{speedUnlocked ? `×${battleSpeed === 2 ? 2 : 1}` : '×2'}</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onToggleFormationMode(true); }}
                  className="relative h-[1.6875rem] px-2.5 rounded-full fk-hud-glass text-sky-200 hover:border-sky-400/50 inline-flex items-center gap-1 text-[0.625rem] font-black whitespace-nowrap active:scale-95 transition"
                >
                  <LayoutGrid className="w-3 h-3 shrink-0" strokeWidth={2.4} />
                  <span>布阵</span>
                  {hasEmptyFormationSlot && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 border border-[#080e1a] animate-pulse shadow-[0_0_6px_rgba(52,211,153,0.85)]" />
                  )}
                </button>
              </div>

              {(() => {
                const isMwActive = battleUI.microwaveActive > 0;
                const isMwReady = !isMwActive && battleUI.microwaveEnergy >= 100;
                const mwFrac = isMwActive
                  ? Math.max(0, Math.min(1, battleUI.microwaveActive / 10))
                  : Math.max(0, Math.min(1, (battleUI.microwaveEnergy || 0) / 100));
                const circ = 150.8;
                return (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onActivateMicrowave(); }}
                    disabled={!isMwReady && !isMwActive}
                    className={`relative w-[3.45rem] h-[3.45rem] rounded-full flex flex-col items-center justify-center whitespace-nowrap shrink-0 active:scale-95 transition ${
                      isMwActive
                        ? 'comic-btn comic-btn-gold animate-pulse'
                        : isMwReady
                        ? 'comic-btn comic-btn-crimson animate-bounce shadow-[0_0_22px_rgba(244,63,94,0.55)]'
                        : 'fk-hud-glass text-slate-200 disabled:opacity-90'
                    }`}
                  >
                    <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 56 56">
                      <circle
                        cx="28"
                        cy="28"
                        r="24"
                        fill="none"
                        stroke={isMwActive ? 'rgba(8,13,24,0.18)' : 'rgba(255,255,255,0.12)'}
                        strokeWidth="3"
                      />
                      <circle
                        cx="28"
                        cy="28"
                        r="24"
                        fill="none"
                        stroke={isMwActive ? '#080d18' : isMwReady ? '#fde047' : '#fb923c'}
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeDasharray={circ}
                        strokeDashoffset={circ * (1 - mwFrac)}
                        className="transition-[stroke-dashoffset] duration-150"
                      />
                    </svg>
                    <Flame className="w-4 h-4 relative z-10" strokeWidth={2.5} />
                    <span className="relative z-10 text-[0.5625rem] font-black fk-num leading-none mt-0.5">
                      {isMwActive
                        ? `${battleUI.microwaveActive.toFixed(0)}s`
                        : isMwReady
                        ? '微波炉'
                        : `${Math.floor(battleUI.microwaveEnergy)}%`}
                    </span>
                  </button>
                );
              })()}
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
