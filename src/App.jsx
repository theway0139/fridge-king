import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Volume2, VolumeX, Swords, Package,
  Settings, Layers, Wrench, Users, X, Music, Map
} from 'lucide-react';

import { BGM_TRACKS } from './data/bgmTracks';
import { getNextBannerStageMilestone } from './data/stages';
import { FORMULAS, formatNum } from './core/formulas';
import {
  createInitialSave,
  loadSave,
  saveToStorage,
  encodeSaveCode,
  decodeSaveCode,
  formationToTeam,
} from './core/saveManager';
import { SFX } from './core/sound';
import {
  BattleEngine,
  computeSmartFormation,
  calcSwapOrMoveSlot,
  calcAssignHeroToSlot,
  calcRemoveFromSlot,
  calcUpgradeEgg,
  calcUpgradeHero,
  calcRebirthHero,
  calcRebirthEquip,
  calcInheritHero,
  calcStarUpOrUnlockHero,
  calcToggleDeploy,
  calcUpgradeEquipSlot,
  calcUpgradeAllEquipEvenly,
  calcRollEquipAffixes,
  calcToggleAffixLock,
  calcSelectHeroTalent,
  rollBoxesOpening,
  applyBoxesOpeningToSave,
  calcClaimMilestone,
  calcClaimStageMilestone,
  calcClaimAllStageMilestones,
  calcSetWishlist,
  hasHeroActionBadge,
  hasEquipActionBadge,
} from './core/engine';

import BattleArena from './ui/BattleArena';
import HeroesTab from './ui/HeroesTab';
import EquipTab from './ui/EquipTab';
import BoxesTab from './ui/BoxesTab';
import DungeonsTab from './ui/DungeonsTab';
import Modals from './ui/Modals';
import { SaltIcon, WrapIcon } from './ui/GameIcons';

const PANEL_TITLES = {
  heroes: '食材养成与图鉴',
  equip: '厨具装备强化',
  boxes: '保鲜盒抽卡',
  dungeons: '冰箱副本挑战',
};

// ============================================================================
// 主应用容器 (9:16 全屏竖屏战场 + 底部抽屉式功能面板)
// ============================================================================
export default function App() {
  const initialLoad = useMemo(() => loadSave(), []);
  const [save, setSave] = useState(initialLoad.data);
  const saveRef = useRef(save);
  saveRef.current = save;

  // 导航、抽屉与布阵状态（activePanel === null 时为全屏沉浸战斗态）
  const [activePanel, setActivePanel] = useState(null); // null | 'heroes' | 'equip' | 'boxes' | 'dungeons'
  const [formationEditMode, setFormationEditMode] = useState(false);
  const [selectedEquipHero, setSelectedEquipHero] = useState(initialLoad.data.team[0] || 'withered_scallion');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showStageMapModal, setShowStageMapModal] = useState(false); // false | 'zones' | 'milestones'
  const [boxResultModal, setBoxResultModal] = useState(null);
  const [dailyResultModal, setDailyResultModal] = useState(null);
  const [offlineModal, setOfflineModal] = useState(null);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [importText, setImportText] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [bossFailTip, setBossFailTip] = useState('');
  const [stageBanner, setStageBanner] = useState(null);
  const stageBannerTimerRef = useRef(null);

  // 战斗引擎实例（纯 JS）与战场 VFX 句柄
  const engineRef = useRef(null);
  if (!engineRef.current) {
    engineRef.current = new BattleEngine(initialLoad.data.stage);
  }
  const battleArenaRef = useRef(null);
  const [battleMode, setBattleMode] = useState('main');

  // 战斗渲染快照（仅包含低频 100ms 状态，不含高频粒子/飘字）
  const [battleUI, setBattleUI] = useState(() => engineRef.current.getSnapshot());

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 2200);
  }, []);

  const syncBattleSnapshot = useCallback((snapshot = engineRef.current.getSnapshot()) => {
    setBattleUI(snapshot);
  }, []);

  // 引擎事件分发器（桥接纯逻辑事件与音效 / Canvas VFX / 打击感 / 弹窗）
  const handleEngineEvent = useCallback((event) => {
    switch (event.type) {
      case 'sfx':
        if (typeof SFX[event.sound] === 'function') SFX[event.sound]();
        break;
      case 'toast':
        showToast(event.message);
        break;
      case 'dailyResult':
        setDailyResultModal(event.result);
        break;
      case 'bossFailDiag':
        setBossFailTip(event.tip || '');
        break;
      case 'stageBanner': {
        if (stageBannerTimerRef.current) clearTimeout(stageBannerTimerRef.current);
        const banner = { id: Date.now() + Math.random(), kind: event.kind, title: event.title, subtitle: event.subtitle };
        setStageBanner(banner);
        const dur = event.kind === 'zoneClear' ? 2800 : event.kind === 'bossWarning' ? 1900 : 1200;
        stageBannerTimerRef.current = setTimeout(() => {
          setStageBanner((cur) => (cur?.id === banner.id ? null : cur));
        }, dur);
        break;
      }
      case 'modeChange':
        setBattleMode(event.mode);
        break;
      case 'vfx':
      case 'floater':
      case 'shake':
      case 'enemyHit':
      case 'enemyLunge':
      case 'heroLunge':
      case 'heroHit':
      case 'eggBounce':
      case 'hitStop':
        battleArenaRef.current?.handleVfxEvent(event);
        break;
      default:
        break;
    }
  }, [showToast]);

  const engineHooks = useMemo(() => ({
    onSaveUpdate: (updater) => {
      setSave((prev) => {
        const next = updater(prev);
        saveRef.current = next;
        return next;
      });
    },
    onEvent: handleEngineEvent,
  }), [handleEngineEvent]);

  // 切换战斗模式
  const startBattleMode = useCallback((mode, customStageOrFloor = null) => {
    battleArenaRef.current?.clearVfx();
    const snap = engineRef.current.startBattleMode(mode, saveRef.current, customStageOrFloor, handleEngineEvent);
    syncBattleSnapshot(snap);
  }, [handleEngineEvent, syncBattleSnapshot]);

  // 首次加载初始化英雄血量
  useEffect(() => {
    engineRef.current.resetHeroBattleStates(initialLoad.data);
    syncBattleSnapshot();
  }, [initialLoad.data, syncBattleSnapshot]);

  // 同步音效与 BGM 开关
  useEffect(() => {
    SFX.enabled = save.soundEnabled;
  }, [save.soundEnabled]);

  useEffect(() => {
    SFX.setBgmEnabled(save.bgmEnabled);
  }, [save.bgmEnabled]);

  // 首次用户交互解锁移动端浏览器音频策略并启动 BGM
  useEffect(() => {
    const unlock = () => {
      SFX.unlockAndStartBgm();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      SFX.stopBgmScheduler();
    };
  }, []);

  // 根据战局实时切换动态 BGM（微波炉暴走 > Boss/爬塔/饿死鬼 > 主线日常）
  const activeBgmTrack = battleUI.microwaveActive > 0
    ? 'fever'
    : (battleMode === 'dailyBoss' || battleMode === 'tower' || (battleMode === 'main' && save.stage % 10 === 0 && !save.bossFailed))
    ? 'boss'
    : 'main';

  useEffect(() => {
    SFX.setBgmTrack(activeBgmTrack);
  }, [activeBgmTrack]);

  // 离线收益弹窗（超过 60 秒触发，上限 8 小时）
  useEffect(() => {
    const reward = FORMULAS.calcOfflineRewards(initialLoad.offlineSeconds, initialLoad.data.stage);
    if (reward) setOfflineModal(reward);
  }, [initialLoad.offlineSeconds, initialLoad.data.stage]);

  // 自动存档 + 切后台静音暂停 BGM / 回前台自动恢复
  const persistSave = useCallback(() => {
    saveToStorage(saveRef.current);
  }, []);

  useEffect(() => {
    const timer = setInterval(persistSave, 5000);
    const onBeforeUnload = () => persistSave();
    const onVisibility = () => {
      if (document.hidden) {
        persistSave();
        SFX.setBackgroundPaused(true);
      } else {
        SFX.setBackgroundPaused(false);
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(timer);
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [persistSave]);

  // 100ms 固定步长战斗主循环
  useEffect(() => {
    const interval = setInterval(() => {
      const snap = engineRef.current.stepTick(saveRef.current, engineHooks);
      if (snap) syncBattleSnapshot(snap);
      else syncBattleSnapshot();
    }, 100);
    return () => clearInterval(interval);
  }, [engineHooks, syncBattleSnapshot]);

  // 拼盘光环、图鉴收集、冰箱羁绊加成与总战力
  const platterBonus = useMemo(() => FORMULAS.getPlatterBonus(save.team), [save.team]);
  const collectionBonus = useMemo(() => FORMULAS.getCollectionBonus(save.heroes), [save.heroes]);
  const bondBonus = useMemo(() => FORMULAS.getBondBonuses(save.heroes), [save.heroes]);
  const totalPower = useMemo(
    () => FORMULAS.getTotalPower(save, platterBonus, collectionBonus, bondBonus),
    [save, platterBonus, collectionBonus, bondBonus]
  );

  // 通用存档动作执行器
  const applySaveAction = useCallback((actionFn) => {
    const res = actionFn(saveRef.current);
    if (res.changed) {
      saveRef.current = res.nextSave;
      setSave(res.nextSave);
      if (res.resetBattle) {
        engineRef.current.resetHeroBattleStates(res.nextSave);
        syncBattleSnapshot();
      }
    }
    if (res.sound && typeof SFX[res.sound] === 'function') SFX[res.sound]();
    if (res.toast) showToast(res.toast);
  }, [showToast, syncBattleSnapshot]);

  // 底部导航与抽屉控制
  const handleSelectNavTab = (tabId) => {
    if (tabId === 'battle') {
      setActivePanel(null);
      return;
    }
    setFormationEditMode(false);
    setActivePanel((prev) => (prev === tabId ? null : tabId));
  };

  const handleToggleFormationMode = () => {
    setActivePanel(null);
    setFormationEditMode((prev) => !prev);
  };

  const handleOpenFormationFromHeroes = () => {
    setActivePanel(null);
    setFormationEditMode(true);
  };

  // 战场交互动作（支持直接点击某只怪物定点砸蛋）
  const handleStageTap = (clickPos, targetEnemyUid = null) => {
    const snap = engineRef.current.tapStage(saveRef.current, engineHooks, clickPos, targetEnemyUid);
    syncBattleSnapshot(snap);
  };

  const activateMicrowave = () => {
    if (engineRef.current.activateMicrowave(engineHooks)) {
      syncBattleSnapshot();
    }
  };

  const handleRetryBoss = () => {
    const bossStage = Math.ceil(saveRef.current.stage / 10) * 10;
    const next = { ...saveRef.current, stage: bossStage, bossFailed: false };
    saveRef.current = next;
    setSave(next);
    setBossFailTip('');
    startBattleMode('main', bossStage);
  };

  // 2-3 阵型布阵与智能配队动作
  const autoSmartFormation = () => {
    const nextFormation = computeSmartFormation(saveRef.current);
    const nextTeam = formationToTeam(nextFormation);
    if (nextTeam.length === 0) return;
    const next = { ...saveRef.current, formation: nextFormation, team: nextTeam };
    saveRef.current = next;
    setSave(next);
    engineRef.current.resetHeroBattleStates(next);
    syncBattleSnapshot();
    SFX.levelUp();
    showToast('已智能配置最优 2-3 阵型！');
  };

  const swapOrMoveSlot = (fromSlot, toSlot) => applySaveAction((prev) => calcSwapOrMoveSlot(prev, fromSlot, toSlot));
  const assignHeroToSlot = (heroId, targetSlot) => applySaveAction((prev) => calcAssignHeroToSlot(prev, heroId, targetSlot));
  const removeFromSlot = (slotIdx) => applySaveAction((prev) => calcRemoveFromSlot(prev, slotIdx));

  // 养成与开盒交互动作
  const upgradeEgg = (modeOrTimes = 1) => applySaveAction((prev) => calcUpgradeEgg(prev, modeOrTimes));
  const upgradeHero = (heroId, modeOrTimes = 1) => applySaveAction((prev) => calcUpgradeHero(prev, heroId, modeOrTimes));
  const rebirthHero = (heroId) => applySaveAction((prev) => calcRebirthHero(prev, heroId));
  const rebirthEquip = (heroId) => applySaveAction((prev) => calcRebirthEquip(prev, heroId));
  const inheritHero = (sourceHeroId, targetHeroId) => applySaveAction((prev) => calcInheritHero(prev, sourceHeroId, targetHeroId));
  const starUpOrUnlockHero = (heroId) => applySaveAction((prev) => calcStarUpOrUnlockHero(prev, heroId));
  const toggleDeploy = (heroId) => applySaveAction((prev) => calcToggleDeploy(prev, heroId));
  const upgradeEquipSlot = (heroId, slotId, modeOrTimes = 1) => applySaveAction((prev) => calcUpgradeEquipSlot(prev, heroId, slotId, modeOrTimes));
  const upgradeAllEquipEvenly = (heroId) => applySaveAction((prev) => calcUpgradeAllEquipEvenly(prev, heroId));
  const rollEquipAffixes = (heroId, slotId) => applySaveAction((prev) => calcRollEquipAffixes(prev, heroId, slotId));
  const toggleAffixLock = (heroId, slotId, affixIdx) => applySaveAction((prev) => calcToggleAffixLock(prev, heroId, slotId, affixIdx));
  const selectHeroTalent = (heroId, tierKey, choice) => applySaveAction((prev) => calcSelectHeroTalent(prev, heroId, tierKey, choice));

  const openBoxes = (boxId, count) => {
    const roll = rollBoxesOpening(saveRef.current, boxId, count);
    if (roll.error) { showToast(roll.error); return; }
    setSave((prev) => {
      const next = applyBoxesOpeningToSave(prev, boxId, roll);
      saveRef.current = next;
      return next;
    });
    SFX.boxOpen();
    setBoxResultModal({ ...roll.modalData, boxId, revealId: Date.now() });
  };

  const claimMilestone = (m) => applySaveAction((prev) => calcClaimMilestone(prev, m));
  const claimStageMilestone = (targetStage) => applySaveAction((prev) => calcClaimStageMilestone(prev, targetStage));
  const claimAllStageMilestones = () => applySaveAction((prev) => calcClaimAllStageMilestones(prev));
  const setWishlist = (rarity, heroId) => applySaveAction((prev) => calcSetWishlist(prev, rarity, heroId));

  const startTowerBattle = () => {
    setActivePanel(null);
    setFormationEditMode(false);
    startBattleMode('tower', saveRef.current.towerFloor);
  };

  const launchDailyBoss = () => {
    if (saveRef.current.dailyBoss.attemptsLeft <= 0) { showToast('今日挑战次数已用完'); return; }
    const next = {
      ...saveRef.current,
      dailyBoss: { ...saveRef.current.dailyBoss, attemptsLeft: saveRef.current.dailyBoss.attemptsLeft - 1 },
    };
    saveRef.current = next;
    setSave(next);
    setActivePanel(null);
    setFormationEditMode(false);
    startBattleMode('dailyBoss');
  };

  // 存档导入/导出/重置
  const exportSaveCode = () => {
    try {
      const b64 = encodeSaveCode(saveRef.current);
      navigator.clipboard?.writeText(b64).catch(() => {});
      setImportText(b64);
      showToast('Base64 存档码已复制');
    } catch (e) { showToast('导出失败'); }
  };

  const importSaveCode = () => {
    try {
      const migrated = decodeSaveCode(importText);
      saveRef.current = migrated;
      setSave(migrated);
      saveToStorage(migrated);
      setBossFailTip('');
      setActivePanel(null);
      setFormationEditMode(false);
      startBattleMode('main', migrated.stage);
      showToast('存档导入成功！');
      setImportText('');
      setShowSettingsModal(false);
    } catch (e) { showToast('无效的存档码'); }
  };

  const confirmReset = () => {
    const fresh = createInitialSave();
    saveRef.current = fresh;
    setSave(fresh);
    saveToStorage(fresh);
    setBossFailTip('');
    setActivePanel(null);
    setFormationEditMode(false);
    startBattleMode('main', 1);
    setResetConfirm(false);
    setShowSettingsModal(false);
    showToast('已重置进度');
  };

  const stageInfo = FORMULAS.getStageInfo(save.stage);
  const totalBoxesCount = Object.values(save.boxes).reduce((a, b) => a + b, 0);
  const heroActionDot = useMemo(() => hasHeroActionBadge(save), [save]);
  const equipActionDot = useMemo(() => hasEquipActionBadge(save), [save]);
  const nextStageMilestone = useMemo(
    () => getNextBannerStageMilestone(save.maxStage, save.claimedStageMilestones),
    [save.maxStage, save.claimedStageMilestones]
  );

  return (
    <div
      className="min-h-[100dvh] w-full bg-[#070c18] flex items-center justify-center sm:p-3 text-slate-100 overflow-hidden"
      style={{ touchAction: 'manipulation', userSelect: 'none', overscrollBehavior: 'none', WebkitUserSelect: 'none' }}
    >
      {/* 9:16 移动端竖屏主容器（粗描边午夜冰箱漫画机框） */}
      <div
        id="fridge-app-frame"
        className="relative w-full h-[100dvh] sm:h-[94vh] sm:max-h-[880px] sm:max-w-[430px] bg-[#0c1426] sm:rounded-[30px] sm:border-[3px] sm:border-[#080d18] sm:shadow-[0_24px_60px_rgba(0,0,0,0.9),0_0_0_2px_rgba(56,189,248,0.22)] flex flex-col overflow-hidden"
      >

        {/* ================= 1. 顶部漫画风控制顶栏 ================= */}
        <header className="px-2.5 pt-[max(0.45rem,env(safe-area-inset-top))] pb-2 bg-[#0d182d] border-b-[2.5px] border-[#080d18] shadow-[0_3px_0_rgba(8,13,24,0.72)] flex items-center justify-between gap-1.5 shrink-0 z-30">
          <div className="flex flex-col min-w-0">
            <button
              type="button"
              onClick={() => setShowStageMapModal('zones')}
              className="relative flex items-center gap-1.5 text-left group active:translate-y-[1px] transition min-w-0"
              title="点击查看 5 大温区地图与首通礼盒"
            >
              <span className="shrink-0 text-[10px] font-black px-1.5 py-0.5 rounded-lg comic-btn comic-btn-sky flex items-center gap-0.5 leading-none tabular-nums whitespace-nowrap">
                <Map className="w-2.5 h-2.5" />
                第{save.stage}关
              </span>
              <span className={`text-[10.5px] font-black truncate comic-text-stroke tabular-nums ${stageInfo.zone.accent}`}>
                {stageInfo.zone.name} {stageInfo.zoneStage}/{stageInfo.stagesPerZone}
              </span>
              {stageInfo.loopNum > 1 && (
                <span className="shrink-0 text-[8.5px] font-black px-1 py-[1px] rounded border border-[#080d18] bg-fuchsia-600 text-white shadow-[0_1.5px_0_#080d18]">
                  {stageInfo.loopNum}周
                </span>
              )}
              {nextStageMilestone.claimable && (
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border-[1.5px] border-[#080d18] shrink-0 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
              )}
            </button>
            <div className="flex items-center gap-1 text-[11px] text-amber-300 font-black mt-1 tabular-nums comic-text-stroke">
              <Swords className="w-3 h-3 text-amber-400 shrink-0" />
              <span className="truncate">战力 {formatNum(totalPower)}</span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <div className="flex items-center gap-1 comic-inset px-2 py-1 rounded-xl text-[11px] font-black text-amber-100 tabular-nums">
              <SaltIcon size={15} />
              <span>{formatNum(save.salt)}</span>
            </div>
            <div className="flex items-center gap-1 comic-inset px-2 py-1 rounded-xl text-[11px] font-black text-sky-100 tabular-nums">
              <WrapIcon size={15} />
              <span>{formatNum(save.wraps)}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !save.bgmEnabled;
                setSave((p) => ({ ...p, bgmEnabled: next }));
                if (next) SFX.unlockAndStartBgm();
                showToast(next ? `背景音乐已开启 (${BGM_TRACKS[activeBgmTrack]?.name})` : '背景音乐已关闭');
              }}
              className="w-7 h-7 rounded-lg comic-btn comic-btn-slate flex items-center justify-center"
              aria-label="切换背景音乐"
              title={save.bgmEnabled ? `音乐开：${BGM_TRACKS[activeBgmTrack]?.name}` : '背景音乐已关闭'}
            >
              <Music className={`w-3.5 h-3.5 ${save.bgmEnabled ? 'text-amber-300' : 'text-slate-500'}`} />
            </button>
            <button
              type="button"
              onClick={() => setSave((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
              className="w-7 h-7 rounded-lg comic-btn comic-btn-slate flex items-center justify-center"
              aria-label="切换音效"
            >
              {save.soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-sky-300" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
            </button>
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className="w-7 h-7 rounded-lg comic-btn comic-btn-slate flex items-center justify-center"
              aria-label="打开设置"
            >
              <Settings className="w-3.5 h-3.5 text-slate-100" />
            </button>
          </div>
        </header>

        {/* ================= 2. 中央全屏战场 + 底部上滑功能抽屉 ================= */}
        <div className="relative flex-1 flex flex-col overflow-hidden">
          <BattleArena
            ref={battleArenaRef}
            battleMode={battleMode}
            stageInfo={stageInfo}
            save={save}
            battleUI={battleUI}
            platterBonus={platterBonus}
            bossFailTip={bossFailTip}
            stageBanner={stageBanner}
            nextStageMilestone={nextStageMilestone}
            drawerOpen={activePanel !== null}
            formationEditMode={formationEditMode}
            onToggleFormationMode={handleToggleFormationMode}
            onSwapOrMoveSlot={swapOrMoveSlot}
            onAssignHeroToSlot={assignHeroToSlot}
            onRemoveFromSlot={removeFromSlot}
            onAutoSmartFormation={autoSmartFormation}
            onDismissFailTip={() => setBossFailTip('')}
            onStageTap={handleStageTap}
            onReturnMain={() => startBattleMode('main')}
            onRetryBoss={handleRetryBoss}
            onActivateMicrowave={activateMicrowave}
            onCloseDrawer={() => setActivePanel(null)}
            onClaimStageMilestone={claimStageMilestone}
            onOpenStageMap={(tab = 'zones') => setShowStageMapModal(tab)}
          />

          {/* 底部滑出功能抽屉（占中间区 66% 高度，顶部 34% 透出实时战场） */}
          {activePanel && (
            <aside
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-x-0 bottom-0 h-[66%] z-40 flex flex-col bg-[#111d34] border-t-[3px] border-[#080d18] rounded-t-[26px] shadow-[0_-12px_36px_rgba(2,6,23,0.92),inset_0_2px_0_rgba(125,211,252,0.22)] animate-drawer-up overflow-hidden"
            >
              {/* 抽屉顶部漫画标题栏与拖拽把手 */}
              <div className="shrink-0 px-3.5 pt-2 pb-2 border-b-[2.5px] border-[#080d18] bg-[#0c1629]">
                <button
                  type="button"
                  onClick={() => setActivePanel(null)}
                  className="mx-auto mb-1.5 block w-12 h-1.5 rounded-full bg-slate-600 border border-[#080d18] hover:bg-slate-400"
                  aria-label="收起面板"
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-4 rounded-sm bg-amber-400 border-[1.5px] border-[#080d18] shadow-[0_1.5px_0_#080d18]" />
                    <span className="text-[13px] font-black text-amber-200 tracking-wide comic-text-stroke">
                      {PANEL_TITLES[activePanel] || ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivePanel(null)}
                    className="w-7 h-7 rounded-lg comic-btn comic-btn-slate flex items-center justify-center text-slate-200"
                    aria-label="关闭面板"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 抽屉可滚动功能区 */}
              <main className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#111d34]">
                {activePanel === 'heroes' && (
                  <HeroesTab
                    save={save}
                    collectionBonus={collectionBonus}
                    bondBonus={bondBonus}
                    onAutoBestTeam={autoSmartFormation}
                    onOpenFormation={handleOpenFormationFromHeroes}
                    onUpgradeEgg={upgradeEgg}
                    onUpgradeHero={upgradeHero}
                    onStarUpOrUnlockHero={starUpOrUnlockHero}
                    onToggleDeploy={toggleDeploy}
                    onRebirthHero={rebirthHero}
                    onInheritHero={inheritHero}
                    onSelectHeroTalent={selectHeroTalent}
                  />
                )}

                {activePanel === 'equip' && (
                  <EquipTab
                    save={save}
                    collectionBonus={collectionBonus}
                    bondBonus={bondBonus}
                    selectedEquipHero={selectedEquipHero}
                    onSelectHero={setSelectedEquipHero}
                    onUpgradeEquipSlot={upgradeEquipSlot}
                    onUpgradeAllEquipEvenly={upgradeAllEquipEvenly}
                    onRebirthEquip={rebirthEquip}
                    onRollEquipAffixes={rollEquipAffixes}
                    onToggleAffixLock={toggleAffixLock}
                  />
                )}

                {activePanel === 'boxes' && (
                  <BoxesTab
                    save={save}
                    onClaimMilestone={claimMilestone}
                    onOpenBoxes={openBoxes}
                    onSetWishlist={setWishlist}
                  />
                )}

                {activePanel === 'dungeons' && (
                  <DungeonsTab
                    save={save}
                    battleMode={battleMode}
                    onToggleAutoTower={(checked) => setSave((p) => ({ ...p, autoTower: checked }))}
                    onStartTower={startTowerBattle}
                    onResetDailyTestAttempts={() => {
                      setSave((p) => ({ ...p, dailyBoss: { ...p.dailyBoss, attemptsLeft: 3 } }));
                      showToast('已刷新测试挑战次数 (3/3)');
                    }}
                    onLaunchDailyBoss={launchDailyBoss}
                  />
                )}
              </main>
            </aside>
          )}
        </div>

        {/* ================= 3. 底部 5 格漫画托盘导航栏 ================= */}
        <nav className="grid grid-cols-5 gap-1.5 px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] bg-[#0a1222] border-t-[3px] border-[#080d18] shrink-0 z-40">
          {[
            { id: 'battle', label: '战斗', icon: Swords },
            { id: 'heroes', label: '食材', icon: Users, dot: heroActionDot },
            { id: 'equip', label: '装备', icon: Wrench, dot: equipActionDot },
            { id: 'boxes', label: '保鲜盒', icon: Package, badge: totalBoxesCount },
            { id: 'dungeons', label: '副本', icon: Layers, dot: save.dailyBoss.attemptsLeft > 0 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === 'battle' ? activePanel === null : activePanel === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectNavTab(tab.id)}
                className={`relative py-1.5 min-h-[46px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all whitespace-nowrap ${
                  active
                    ? 'comic-btn comic-btn-gold -translate-y-1.5 text-[#080d18]'
                    : 'bg-[#14223b] border-2 border-[#080d18] shadow-[0_2.5px_0_#080d18] text-slate-300 hover:text-white active:translate-y-[2px]'
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={2.4} />
                <span className="text-[10px] font-black leading-none">{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="absolute -top-1.5 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 border-2 border-[#080d18] text-white text-[9px] font-black tabular-nums flex items-center justify-center shadow-[0_2px_0_#080d18]">
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
                {tab.dot && (
                  <span className="absolute -top-1 right-1.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-[1.5px] border-[#080d18] shadow-[0_1px_0_#080d18]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* ================= 弹窗集合 ================= */}
        <Modals
          save={save}
          saveVersion={save.saveVersion}
          bgmEnabled={save.bgmEnabled}
          soundEnabled={save.soundEnabled}
          currentTrackName={BGM_TRACKS[activeBgmTrack]?.name || '冰箱深夜奇遇'}
          onToggleBgm={() => {
            const next = !save.bgmEnabled;
            setSave((p) => ({ ...p, bgmEnabled: next }));
            if (next) SFX.unlockAndStartBgm();
          }}
          onToggleSound={() => setSave((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
          boxResultModal={boxResultModal}
          onCloseBoxResult={() => setBoxResultModal(null)}
          onOpenBoxes={openBoxes}
          dailyResultModal={dailyResultModal}
          onCloseDailyResult={() => setDailyResultModal(null)}
          offlineModal={offlineModal}
          onClaimOffline={() => {
            setSave((p) => ({
              ...p,
              salt: p.salt + offlineModal.salt,
              boxes: { ...p.boxes, plastic: p.boxes.plastic + offlineModal.boxes },
            }));
            setOfflineModal(null);
            SFX.boxOpen();
          }}
          showStageMapModal={showStageMapModal}
          onCloseStageMap={() => setShowStageMapModal(false)}
          onClaimStageMilestone={claimStageMilestone}
          onClaimAllStageMilestones={claimAllStageMilestones}
          showSettingsModal={showSettingsModal}
          onCloseSettings={() => setShowSettingsModal(false)}
          importText={importText}
          onChangeImportText={setImportText}
          onExportSave={exportSaveCode}
          onImportSave={importSaveCode}
          onOpenResetConfirm={() => setResetConfirm(true)}
          resetConfirm={resetConfirm}
          onCancelReset={() => setResetConfirm(false)}
          onConfirmReset={confirmReset}
        />

        {/* 漫画气泡 Toast 轻提示 */}
        {toastMsg && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-xl comic-card-sm bg-gradient-to-b from-amber-300 to-amber-400 text-[#080d18] text-xs font-black whitespace-nowrap animate-comic-pop">
            {toastMsg}
          </div>
        )}
      </div>
    </div>
  );
}