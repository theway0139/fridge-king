import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Volume2, VolumeX, Swords, Package,
  Settings, Layers, Wrench, Users, X, Map,
  Sun, Moon, Maximize2, Minimize2, FastForward,
  ChevronRight, TrendingUp,
} from 'lucide-react';

import { BGM_TRACKS } from './data/bgmTracks';
import { HEROES } from './data/heroes';
import { getNextBannerStageMilestone } from './data/stages';
import { FORMULAS, formatNum, getTodayKey } from './core/formulas';
import {
  createInitialSave,
  loadSave,
  loadNativeBackupSave,
  saveToStorage,
  encodeSaveCode,
  decodeSaveCode,
  formationToTeam,
  normalizeFormation,
  BATTLE_SPEED_UNLOCK_STAGE,
  DAILY_QUICK_IDLE_LIMIT,
  isBattleSpeedUnlocked,
} from './core/saveManager';
import { SFX } from './core/sound';
import { applyUiScale, applyTheme, watchSystemTheme, resolveTheme } from './platform/uiPrefs';
import { HAPTICS } from './platform/haptics';
import { subscribeAppLifecycle, subscribeBackButton, minimizeOrExitApp } from './platform/lifecycle';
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
  calcClaimAllMilestones,
  calcClaimIdleChest,
  calcQuickIdle,
  calcClaimStageMilestone,
  calcClaimAllStageMilestones,
  calcSetWishlist,
  hasHeroActionBadge,
  hasEquipActionBadge,
  hasClaimableBoxMilestone,
  getSmartNextGoal,
} from './core/engine';

import BattleArena from './ui/BattleArena';
import HeroesTab from './ui/HeroesTab';
import EquipTab from './ui/EquipTab';
import BoxesTab from './ui/BoxesTab';
import DungeonsTab from './ui/DungeonsTab';
import Modals from './ui/Modals';
import { SaltIcon, WrapIcon } from './ui/GameIcons';

const PANEL_META = {
  heroes: { title: '食材养成与图鉴', icon: Users, accent: 'text-sky-400 bg-sky-500/15 border-sky-400/30' },
  equip: { title: '厨具装备强化', icon: Wrench, accent: 'text-amber-400 bg-amber-500/15 border-amber-400/30' },
  boxes: { title: '保鲜盒抽卡', icon: Package, accent: 'text-rose-400 bg-rose-500/15 border-rose-400/30' },
  dungeons: { title: '冰箱副本挑战', icon: Layers, accent: 'text-purple-400 bg-purple-500/15 border-purple-400/30' },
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
  // 记忆各面板在本次会话中是否展开为全屏（默认半屏）
  const [drawerFullByPanel, setDrawerFullByPanel] = useState({
    heroes: false,
    equip: false,
    boxes: false,
    dungeons: false,
  });
  const drawerDragStartYRef = useRef(null);
  const [formationEditMode, setFormationEditMode] = useState(false);
  const [selectedEquipHero, setSelectedEquipHero] = useState(initialLoad.data.team[0] || 'withered_scallion');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showStageMapModal, setShowStageMapModal] = useState(false); // false | 'zones' | 'milestones'
  const [boxResultModal, setBoxResultModal] = useState(null);
  const [dailyResultModal, setDailyResultModal] = useState(null);
  const [idleChestModal, setIdleChestModal] = useState(null); // null | { awaySeconds: number }
  const [idleClockNow, setIdleClockNow] = useState(() => Date.now());
  const [powerDelta, setPowerDelta] = useState(null); // null | { gain: number, id: number }
  const prevTotalPowerRef = useRef(null);
  const suppressPowerDeltaRef = useRef(false);
  const powerDeltaTimerRef = useRef(null);
  const prevAudioPrefRef = useRef({ soundEnabled: true, bgmEnabled: true });
  const [resetConfirm, setResetConfirm] = useState(false);
  const [importText, setImportText] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [bossFailTip, setBossFailTip] = useState('');
  const [stageBanner, setStageBanner] = useState(null);
  const stageBannerTimerRef = useRef(null);
  const isBackgroundRef = useRef(false);
  const backgroundedAtRef = useRef(null);
  const lastBackPressRef = useRef(0);
  const backStateRef = useRef({});
  backStateRef.current = {
    resetConfirm,
    showSettingsModal,
    showStageMapModal,
    boxResultModal,
    dailyResultModal,
    idleChestModal,
    formationEditMode,
    activePanel,
  };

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

  // 引擎事件分发器（桥接纯逻辑事件与音效 / 震动 / Canvas VFX / 打击感 / 弹窗）
  const handleEngineEvent = useCallback((event) => {
    switch (event.type) {
      case 'sfx':
        if (typeof SFX[event.sound] === 'function') SFX[event.sound]();
        if (event.sound === 'tap') HAPTICS.tap();
        else if (event.sound === 'crit') HAPTICS.crit();
        else if (event.sound === 'microwaveDing') HAPTICS.heavy();
        else if (event.sound === 'bossClear') HAPTICS.success();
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
      case 'shake':
        if (event.heavy) HAPTICS.crit();
        battleArenaRef.current?.handleVfxEvent(event);
        break;
      case 'hitStop':
        HAPTICS.heavy();
        battleArenaRef.current?.handleVfxEvent(event);
        break;
      case 'vfx':
      case 'floater':
      case 'enemyHit':
      case 'enemyLunge':
      case 'heroLunge':
      case 'heroHit':
      case 'eggBounce':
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

  // 同步音效、BGM 与震动开关
  useEffect(() => {
    SFX.enabled = save.soundEnabled;
  }, [save.soundEnabled]);

  useEffect(() => {
    SFX.setBgmEnabled(save.bgmEnabled);
  }, [save.bgmEnabled]);

  useEffect(() => {
    HAPTICS.setEnabled(save.hapticsEnabled);
  }, [save.hapticsEnabled]);

  // 同步全局 UI 缩放档位与白天/黑夜主题（含跟随系统监听）
  const [resolvedTheme, setResolvedTheme] = useState(() => resolveTheme(initialLoad.data.uiTheme));

  useEffect(() => {
    applyUiScale(save.uiScale);
  }, [save.uiScale]);

  useEffect(() => {
    setResolvedTheme(applyTheme(save.uiTheme));
    if (save.uiTheme !== 'auto') return undefined;
    return watchSystemTheme(() => {
      setResolvedTheme(applyTheme('auto'));
    });
  }, [save.uiTheme]);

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

  // 冷启动离线收益弹窗（超过 60 秒自动弹开挂机收菜箱）
  useEffect(() => {
    if ((initialLoad.offlineSeconds || 0) >= 60) {
      setIdleChestModal({ awaySeconds: initialLoad.offlineSeconds });
    }
  }, [initialLoad.offlineSeconds]);

  // 原生端灾备存档恢复：若 localStorage 被系统清理，尝试从 Capacitor Preferences 拉回存档
  useEffect(() => {
    if (initialLoad.fromStorage) return undefined;
    let cancelled = false;
    loadNativeBackupSave().then((restored) => {
      if (cancelled || !restored?.data) return;
      suppressPowerDeltaRef.current = true;
      setPowerDelta(null);
      saveRef.current = restored.data;
      setSave(restored.data);
      setIdleClockNow(Date.now());
      setSelectedEquipHero(restored.data.team[0] || 'withered_scallion');
      saveToStorage(restored.data);
      const snap = engineRef.current.startBattleMode('main', restored.data, restored.data.stage, handleEngineEvent);
      syncBattleSnapshot(snap);
      if ((restored.offlineSeconds || 0) >= 60) {
        setIdleChestModal({ awaySeconds: restored.offlineSeconds });
      }
      showToast('已从原生备份恢复存档');
    });
    return () => {
      cancelled = true;
    };
  }, [initialLoad.fromStorage, handleEngineEvent, syncBattleSnapshot, showToast]);

  // 自动存档 + 统一前后台生命周期（切后台静音停帧；回前台无缝结算离线收益与跨天刷新）
  const persistSave = useCallback(() => {
    saveToStorage(saveRef.current);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      if (!isBackgroundRef.current) persistSave();
    }, 5000);

    const idleClockTimer = setInterval(() => {
      if (!isBackgroundRef.current) setIdleClockNow(Date.now());
    }, 1000);

    const unsubscribeLifecycle = subscribeAppLifecycle({
      onBackground: () => {
        isBackgroundRef.current = true;
        const now = Date.now();
        backgroundedAtRef.current = now;
        saveToStorage(saveRef.current, now);
        SFX.setBackgroundPaused(true);
      },
      onForeground: () => {
        isBackgroundRef.current = false;
        SFX.setBackgroundPaused(false);
        const now = Date.now();
        const awaySec = backgroundedAtRef.current
          ? Math.max(0, Math.floor((now - backgroundedAtRef.current) / 1000))
          : 0;
        backgroundedAtRef.current = null;
        setIdleClockNow(now);

        const today = getTodayKey();
        if (saveRef.current.dailyBoss?.date !== today || saveRef.current.quickIdle?.date !== today) {
          setSave((prev) => {
            const updated = {
              ...prev,
              dailyBoss: prev.dailyBoss?.date === today
                ? prev.dailyBoss
                : { date: today, attemptsLeft: 3, bestDamage: prev.dailyBoss?.bestDamage || 0 },
              quickIdle: prev.quickIdle?.date === today
                ? prev.quickIdle
                : { date: today, left: DAILY_QUICK_IDLE_LIMIT },
            };
            saveRef.current = updated;
            return updated;
          });
        }

        if (awaySec >= 60) {
          setIdleChestModal((prev) => ({ awaySeconds: (prev?.awaySeconds || 0) + awaySec }));
        }

        saveToStorage(saveRef.current, now);
      },
      onExit: ({ wasBackground }) => {
        if (!wasBackground) persistSave();
      },
    });

    return () => {
      clearInterval(timer);
      clearInterval(idleClockTimer);
      unsubscribeLifecycle();
    };
  }, [persistSave]);

  // Android 物理返回键层级返回（弹窗 -> 布阵 -> 抽屉 -> 双击回桌面）
  useEffect(() => {
    return subscribeBackButton(() => {
      const st = backStateRef.current;
      if (st.resetConfirm) { setResetConfirm(false); return; }
      if (st.showSettingsModal) { setShowSettingsModal(false); return; }
      if (st.showStageMapModal) { setShowStageMapModal(false); return; }
      if (st.boxResultModal) { setBoxResultModal(null); return; }
      if (st.dailyResultModal) { setDailyResultModal(null); return; }
      if (st.idleChestModal) { setIdleChestModal(null); return; }
      if (st.formationEditMode) { setFormationEditMode(false); return; }
      if (st.activePanel) { setActivePanel(null); return; }

      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        minimizeOrExitApp();
      } else {
        lastBackPressRef.current = now;
        showToast('再按一次返回桌面');
      }
    });
  }, [showToast]);

  // 100ms 固定步长战斗主循环（切后台暂停；支持 ×2 倍速单间隔执行 2 次 stepTick，不提高重渲染频率）
  useEffect(() => {
    const interval = setInterval(() => {
      if (isBackgroundRef.current) return;
      const curSave = saveRef.current;
      const times = isBattleSpeedUnlocked(curSave) && curSave.battleSpeed === 2 ? 2 : 1;
      let snap = null;
      for (let i = 0; i < times; i++) {
        snap = engineRef.current.stepTick(saveRef.current, engineHooks) || snap;
      }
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

  // 战力飙升正反馈飘字（连升累加，读档/重置时跳过）
  useEffect(() => {
    if (prevTotalPowerRef.current === null || suppressPowerDeltaRef.current) {
      prevTotalPowerRef.current = totalPower;
      suppressPowerDeltaRef.current = false;
      return;
    }
    const diff = totalPower - prevTotalPowerRef.current;
    prevTotalPowerRef.current = totalPower;
    if (diff > 0) {
      if (powerDeltaTimerRef.current) clearTimeout(powerDeltaTimerRef.current);
      const id = Date.now() + Math.random();
      setPowerDelta((cur) => ({ gain: (cur?.gain || 0) + diff, id }));
      powerDeltaTimerRef.current = window.setTimeout(() => {
        setPowerDelta((cur) => (cur?.id === id ? null : cur));
      }, 1600);
    }
  }, [totalPower]);

  useEffect(() => {
    return () => {
      if (powerDeltaTimerRef.current) clearTimeout(powerDeltaTimerRef.current);
    };
  }, []);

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
    if (res.sound === 'levelUp' || res.sound === 'boxOpen' || res.sound === 'tap') HAPTICS.tap();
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

  const handleToggleBattleSpeed = () => {
    if (!isBattleSpeedUnlocked(saveRef.current)) {
      showToast(`通关第 ${BATTLE_SPEED_UNLOCK_STAGE} 关解锁二倍速！`);
      return;
    }
    const nextSpeed = saveRef.current.battleSpeed === 2 ? 1 : 2;
    const next = { ...saveRef.current, battleSpeed: nextSpeed };
    saveRef.current = next;
    setSave(next);
    SFX.tap?.();
    showToast(nextSpeed === 2 ? '⚡ 已开启 ×2 二倍速战斗' : '已切换为 ×1 标准速度');
  };

  const handleSetBattleSpeed = (speed) => {
    if (speed === 2 && !isBattleSpeedUnlocked(saveRef.current)) {
      showToast(`通关第 ${BATTLE_SPEED_UNLOCK_STAGE} 关解锁二倍速！`);
      return;
    }
    const nextSpeed = speed === 2 ? 2 : 1;
    const next = { ...saveRef.current, battleSpeed: nextSpeed };
    saveRef.current = next;
    setSave(next);
  };

  const handleSetUiScale = (scaleId) => {
    const next = { ...saveRef.current, uiScale: scaleId };
    saveRef.current = next;
    setSave(next);
  };

  const handleSetUiTheme = (themeId) => {
    const next = { ...saveRef.current, uiTheme: themeId };
    saveRef.current = next;
    setSave(next);
  };

  const handleQuickToggleTheme = () => {
    const nextTheme = resolvedTheme === 'day' ? 'night' : 'day';
    handleSetUiTheme(nextTheme);
    showToast(nextTheme === 'day' ? '☀️ 已切换至白天模式（冰箱开灯）' : '🌙 已切换至黑夜模式');
  };

  const isDrawerFull = Boolean(activePanel && drawerFullByPanel[activePanel]);

  const toggleDrawerFull = () => {
    if (!activePanel) return;
    setDrawerFullByPanel((prev) => ({ ...prev, [activePanel]: !prev[activePanel] }));
  };

  const handleDrawerHeaderPointerDown = (e) => {
    drawerDragStartYRef.current = e.clientY;
  };

  const handleDrawerHeaderPointerUp = (e) => {
    if (drawerDragStartYRef.current === null || !activePanel) return;
    const dy = e.clientY - drawerDragStartYRef.current;
    drawerDragStartYRef.current = null;
    if (dy < -28 && !drawerFullByPanel[activePanel]) {
      setDrawerFullByPanel((prev) => ({ ...prev, [activePanel]: true }));
    } else if (dy > 28) {
      if (drawerFullByPanel[activePanel]) {
        setDrawerFullByPanel((prev) => ({ ...prev, [activePanel]: false }));
      } else {
        setActivePanel(null);
      }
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
    const hasHighRarity = Object.keys(roll.modalData?.shards || {}).some((hid) => {
      const r = HEROES.find((h) => h.id === hid)?.rarity;
      return r === 'red' || r === 'orange';
    });
    if (hasHighRarity) HAPTICS.success();
    else HAPTICS.tap();
    setBoxResultModal({ ...roll.modalData, boxId, revealId: Date.now() });
  };

  const claimMilestone = (m) => applySaveAction((prev) => calcClaimMilestone(prev, m));
  const claimAllBoxMilestones = () => applySaveAction((prev) => calcClaimAllMilestones(prev));
  const claimStageMilestone = (targetStage) => applySaveAction((prev) => calcClaimStageMilestone(prev, targetStage));
  const claimAllStageMilestones = () => applySaveAction((prev) => calcClaimAllStageMilestones(prev));
  const setWishlist = (rarity, heroId) => applySaveAction((prev) => calcSetWishlist(prev, rarity, heroId));

  const applyRecommendedWishlist = () => {
    applySaveAction((prev) => {
      const cur = prev.wishlist || {};
      const nextRed = cur.red || 'zombie_meat';
      const nextOrange = cur.orange || 'sprouted_potato';
      if (cur.red === nextRed && cur.orange === nextOrange) {
        return { nextSave: prev, changed: false };
      }
      return {
        nextSave: { ...prev, wishlist: { red: nextRed, orange: nextOrange } },
        changed: true,
        sound: 'tap',
        toast: '已设为推荐心愿：僵尸肉 + 发芽土豆',
      };
    });
  };

  const claimIdleChest = () => {
    const now = Date.now();
    const res = calcClaimIdleChest(saveRef.current, now);
    if (res.changed) {
      saveRef.current = res.nextSave;
      setSave(res.nextSave);
      saveToStorage(res.nextSave, now);
      setIdleClockNow(now);
      setIdleChestModal(null);
      SFX.boxOpen();
      HAPTICS.success();
    }
    if (res.toast) showToast(res.toast);
  };

  const triggerQuickIdle = () => {
    const res = calcQuickIdle(saveRef.current);
    if (res.changed) {
      saveRef.current = res.nextSave;
      setSave(res.nextSave);
      saveToStorage(res.nextSave);
      SFX.boxOpen();
      HAPTICS.success();
    }
    if (res.toast) showToast(res.toast);
  };

  const handleQuickJump = (action) => {
    if (action === 'boxes' || action === 'heroes' || action === 'equip' || action === 'dungeons') {
      setFormationEditMode(false);
      setActivePanel(action);
    } else if (action === 'idleChest') {
      setIdleChestModal({ awaySeconds: 0 });
    } else if (action === 'formation') {
      setActivePanel(null);
      setFormationEditMode(true);
    } else if (action === 'autoFormation') {
      autoSmartFormation();
    } else if (action === 'claimStageMilestone') {
      if (nextStageMilestone?.claimable) {
        claimStageMilestone(nextStageMilestone.milestone.stage);
      }
    } else if (action === 'microwave') {
      activateMicrowave();
    }
  };

  const handleQuickToggleMute = () => {
    const cur = saveRef.current;
    const allMuted = !cur.soundEnabled && !cur.bgmEnabled;
    if (!allMuted) {
      prevAudioPrefRef.current = {
        soundEnabled: Boolean(cur.soundEnabled),
        bgmEnabled: Boolean(cur.bgmEnabled),
      };
      setSave((p) => ({ ...p, soundEnabled: false, bgmEnabled: false }));
      showToast('🔇 已一键静音（老板键）');
    } else {
      const prevPref = prevAudioPrefRef.current;
      const restoreSound = prevPref?.soundEnabled || prevPref?.bgmEnabled ? Boolean(prevPref.soundEnabled) : true;
      const restoreBgm = prevPref?.soundEnabled || prevPref?.bgmEnabled ? Boolean(prevPref.bgmEnabled) : true;
      setSave((p) => ({ ...p, soundEnabled: restoreSound, bgmEnabled: restoreBgm }));
      if (restoreBgm) SFX.unlockAndStartBgm();
      showToast('🔊 声音已恢复');
    }
  };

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
      suppressPowerDeltaRef.current = true;
      setPowerDelta(null);
      saveRef.current = migrated;
      setSave(migrated);
      setIdleClockNow(Date.now());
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
    suppressPowerDeltaRef.current = true;
    setPowerDelta(null);
    saveRef.current = fresh;
    setSave(fresh);
    setIdleClockNow(Date.now());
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
  const speedUnlocked = isBattleSpeedUnlocked(save);
  const effectiveBattleSpeed = speedUnlocked && save.battleSpeed === 2 ? 2 : 1;
  const totalBoxesCount = Object.values(save.boxes).reduce((a, b) => a + b, 0);
  const heroActionDot = useMemo(() => hasHeroActionBadge(save), [save]);
  const equipActionDot = useMemo(() => hasEquipActionBadge(save), [save]);
  const boxMilestoneDot = useMemo(() => hasClaimableBoxMilestone(save), [save]);
  const nextStageMilestone = useMemo(
    () => getNextBannerStageMilestone(save.maxStage, save.claimedStageMilestones),
    [save.maxStage, save.claimedStageMilestones]
  );

  const idleElapsedSec = Math.max(
    0,
    Math.floor((idleClockNow - (save.idleChestLastClaimAt || idleClockNow)) / 1000)
  );
  const quickIdleLeft = save.quickIdle?.date === getTodayKey()
    ? (save.quickIdle.left ?? 0)
    : DAILY_QUICK_IDLE_LIMIT;

  const unlockedCount = useMemo(
    () => HEROES.filter((h) => save.heroes?.[h.id]?.unlocked).length,
    [save.heroes]
  );
  const deployedCount = useMemo(
    () => normalizeFormation(save.formation, save.team, save.heroes).filter(Boolean).length,
    [save.formation, save.team, save.heroes]
  );
  const hasEmptyFormationSlot = deployedCount < Math.min(5, unlockedCount);
  const smartGoal = useMemo(
    () => getSmartNextGoal(save, battleUI, nextStageMilestone),
    [save, battleUI, nextStageMilestone]
  );

  const bossFailActions = useMemo(() => {
    if (!bossFailTip) return [];
    const list = [];
    if (totalBoxesCount > 0) {
      list.push({ label: `开保鲜盒(×${totalBoxesCount})`, icon: 'box', action: 'boxes', tone: 'gold' });
    } else if (quickIdleLeft > 0 || idleElapsedSec >= 60) {
      list.push({
        label: quickIdleLeft > 0 ? '领2h快挂' : '领挂机食盐',
        icon: 'idle',
        action: 'idleChest',
        tone: 'emerald',
      });
    }
    if (hasEmptyFormationSlot) {
      list.push({ label: '上阵新食材', icon: 'formation', action: 'autoFormation', tone: 'sky' });
    } else if (list.length < 2) {
      list.push({ label: '升级食材', icon: 'upgrade', action: 'heroes', tone: 'sky' });
    }
    if (list.length < 2) {
      list.push({ label: '强化装备', icon: 'equip', action: 'equip', tone: 'slate' });
    }
    return list.slice(0, 2);
  }, [bossFailTip, totalBoxesCount, quickIdleLeft, idleElapsedSec, hasEmptyFormationSlot]);

  const isAllMuted = !save.soundEnabled && !save.bgmEnabled;

  return (
    <div
      className="min-h-[100dvh] w-full bg-[var(--fk-app)] flex items-center justify-center sm:p-3 text-slate-100 overflow-hidden"
      style={{ touchAction: 'manipulation', userSelect: 'none', overscrollBehavior: 'none', WebkitUserSelect: 'none' }}
    >
      {/* 9:16 移动端竖屏主容器（Frost Enamel 冰箱机框） */}
      <div
        id="fridge-app-frame"
        className="relative w-full h-[100dvh] sm:h-[94vh] sm:max-h-[55rem] sm:max-w-[26.875rem] bg-[var(--fk-frame)] sm:rounded-[1.875rem] sm:border sm:border-white/10 sm:shadow-[0_24px_60px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden"
      >

        {/* ================= 1. 顶部霜瓷控制顶栏 ================= */}
        <header className="px-2.5 pt-[max(0.5rem,var(--safe-area-inset-top,env(safe-area-inset-top)))] pb-2 bg-[var(--fk-bar)] border-b border-[var(--fk-border)] shadow-[0_2px_10px_rgba(2,6,23,0.16)] flex items-center justify-between gap-1.5 shrink-0 z-30">
          <button
            type="button"
            onClick={() => setShowStageMapModal('zones')}
            className="flex flex-col min-w-0 text-left group active:opacity-75 transition"
            title="点击查看 5 大温区地图与首通礼盒"
          >
            <div className="flex items-center gap-1 min-w-0">
              <span className="relative shrink-0">
                <Map className="w-3.5 h-3.5 text-sky-400" />
                {nextStageMilestone.claimable && (
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_5px_rgba(52,211,153,0.9)]" />
                )}
              </span>
              <span className={`text-[0.6875rem] font-black truncate ${stageInfo.zone.accent}`}>
                {stageInfo.zone.name}
              </span>
              {stageInfo.loopNum > 1 && (
                <span className="shrink-0 text-[0.5625rem] font-black px-1 py-[1px] rounded border border-fuchsia-400/40 bg-fuchsia-500/20 text-fuchsia-300">
                  {stageInfo.loopNum}周
                </span>
              )}
              <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
            </div>
            <div className="flex items-center gap-1 text-[0.65625rem] text-amber-300 font-extrabold mt-0.5 fk-num">
              <Swords className="w-3 h-3 text-amber-400 shrink-0" />
              <span className="truncate">战力 {formatNum(totalPower)}</span>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <div className="flex items-center gap-1 bg-[var(--fk-inset-bg)] border border-[var(--fk-border)] px-1.5 py-0.5 rounded-full text-[0.65625rem] font-black text-amber-100 fk-num">
              <SaltIcon size={12} />
              <span>{formatNum(save.salt)}</span>
            </div>
            <div className="flex items-center gap-1 bg-[var(--fk-inset-bg)] border border-[var(--fk-border)] px-1.5 py-0.5 rounded-full text-[0.65625rem] font-black text-sky-100 fk-num">
              <WrapIcon size={12} />
              <span>{formatNum(save.wraps)}</span>
            </div>
            <div className="flex items-center gap-0.5 p-0.5 rounded-xl bg-[var(--fk-ghost-bg)] border border-[var(--fk-border)]">
              <button
                type="button"
                onClick={handleQuickToggleMute}
                className="w-[1.625rem] h-[1.625rem] rounded-lg flex items-center justify-center hover:bg-[var(--fk-ghost-hover)] active:scale-95 transition"
                aria-label={isAllMuted ? '取消静音' : '一键静音'}
                title={isAllMuted ? '已静音（点击恢复音乐与音效）' : '摸鱼老板键：点击一键静音'}
              >
                {isAllMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-sky-300" />}
              </button>
              <button
                type="button"
                onClick={handleQuickToggleTheme}
                className="w-[1.625rem] h-[1.625rem] rounded-lg flex items-center justify-center hover:bg-[var(--fk-ghost-hover)] active:scale-95 transition"
                aria-label="切换白天/黑夜模式"
                title={resolvedTheme === 'day' ? '当前：白天模式（点击切黑夜）' : '当前：黑夜模式（点击切白天）'}
              >
                {resolvedTheme === 'day' ? (
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-indigo-300" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowSettingsModal(true)}
                className="w-[1.625rem] h-[1.625rem] rounded-lg flex items-center justify-center hover:bg-[var(--fk-ghost-hover)] active:scale-95 transition"
                aria-label="打开设置"
              >
                <Settings className="w-3.5 h-3.5 text-slate-200" />
              </button>
            </div>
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
            bossFailActions={bossFailActions}
            stageBanner={stageBanner}
            nextStageMilestone={nextStageMilestone}
            smartGoal={smartGoal}
            idleElapsedSec={idleElapsedSec}
            quickIdleLeft={quickIdleLeft}
            hasEmptyFormationSlot={hasEmptyFormationSlot}
            drawerOpen={activePanel !== null}
            drawerFull={isDrawerFull}
            uiScale={save.uiScale}
            battleSpeed={effectiveBattleSpeed}
            speedUnlocked={speedUnlocked}
            formationEditMode={formationEditMode}
            onToggleFormationMode={handleToggleFormationMode}
            onToggleBattleSpeed={handleToggleBattleSpeed}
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
            onOpenIdleChest={() => setIdleChestModal({ awaySeconds: 0 })}
            onTriggerSmartGoal={(goal) => handleQuickJump(goal.action)}
            onQuickJump={handleQuickJump}
          />

          {/* 底部滑出功能抽屉（默认 66% 半屏透出 34% 实时战场；支持一键或上拉展开全屏 + 迷你战况条） */}
          {activePanel && (() => {
            const panelMeta = PANEL_META[activePanel] || {};
            const PanelIcon = panelMeta.icon || Users;
            return (
            <aside
              onClick={(e) => e.stopPropagation()}
              className={`absolute inset-x-0 bottom-0 z-40 flex flex-col bg-[var(--fk-surface)] shadow-[0_-12px_36px_rgba(2,6,23,0.55)] animate-drawer-up overflow-hidden transition-[height,border-radius] duration-200 ${
                isDrawerFull
                  ? 'h-full rounded-t-none border-t-0'
                  : 'h-[66%] border-t border-[var(--fk-border-strong)] rounded-t-[1.5rem]'
              }`}
            >
              {/* 全屏模式专属：顶部紧凑实时迷你战况条（后台战斗持续运行） */}
              {isDrawerFull && (
                <div className="shrink-0 px-3.5 py-1.5 bg-[var(--fk-well)] border-b border-[var(--fk-border)] flex items-center justify-between gap-2 text-[0.65625rem] font-extrabold">
                  <div className="flex items-center gap-1.5 min-w-0 truncate">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                    <span className="truncate text-slate-200 fk-num">
                      {battleMode === 'dailyBoss'
                        ? `深夜饿死鬼 · 伤害 ${formatNum(battleUI.dailyDamage)}`
                        : battleMode === 'tower'
                        ? `大扫除 · 第 ${save.towerFloor} 层`
                        : `第 ${save.stage} 关 · 波次 ${(battleUI.waveIndex || 0) + 1}/${battleUI.totalWaves || 1}`}
                    </span>
                    {effectiveBattleSpeed === 2 && (
                      <span className="shrink-0 px-1.5 py-[1px] rounded bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[0.5625rem] leading-none inline-flex items-center gap-0.5">
                        <FastForward className="w-2.5 h-2.5" />×2
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[0.625rem] text-slate-400 fk-num">敌血</span>
                    <div className="w-20 h-1.5 bg-slate-900 rounded-full border border-[var(--fk-border)] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-150"
                        style={{
                          width: `${
                            battleMode === 'dailyBoss'
                              ? 100
                              : Math.max(0, Math.min(100, (battleUI.totalEnemyHp / Math.max(1, battleUI.totalEnemyMaxHp)) * 100))
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 抽屉顶部霜瓷标题栏与拖拽把手（支持上下滑动切换全屏/半屏） */}
              <div
                onPointerDown={handleDrawerHeaderPointerDown}
                onPointerUp={handleDrawerHeaderPointerUp}
                className="shrink-0 px-3.5 pt-2 pb-2 border-b border-[var(--fk-border)] bg-[var(--fk-bar)] touch-none"
              >
                <button
                  type="button"
                  onClick={() => (isDrawerFull ? toggleDrawerFull() : setActivePanel(null))}
                  className="mx-auto mb-1.5 block w-10 h-1 rounded-full bg-slate-500/40 hover:bg-slate-400/70 transition"
                  aria-label={isDrawerFull ? '恢复半屏面板' : '收起面板'}
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${panelMeta.accent || ''}`}>
                      <PanelIcon className="w-3.5 h-3.5" strokeWidth={2.4} />
                    </span>
                    <span className="text-[0.875rem] font-black text-slate-100 tracking-tight truncate">
                      {panelMeta.title || ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={toggleDrawerFull}
                      className="h-7 px-2.5 rounded-lg bg-[var(--fk-ghost-bg)] border border-[var(--fk-border)] hover:bg-[var(--fk-ghost-hover)] flex items-center gap-1 text-[0.65625rem] font-bold text-slate-200 active:scale-95 transition"
                      aria-label={isDrawerFull ? '切换半屏' : '展开全屏'}
                      title={isDrawerFull ? '恢复半屏（露出顶部战场）' : '展开为全屏面板'}
                    >
                      {isDrawerFull ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                      <span>{isDrawerFull ? '半屏' : '全屏'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePanel(null)}
                      className="w-7 h-7 rounded-lg bg-[var(--fk-ghost-bg)] border border-[var(--fk-border)] hover:bg-[var(--fk-ghost-hover)] flex items-center justify-center text-slate-200 active:scale-95 transition"
                      aria-label="关闭面板"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* 抽屉可滚动功能区 */}
              <main className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[var(--fk-surface)]">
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
                    onClaimAllMilestones={claimAllBoxMilestones}
                    onOpenBoxes={openBoxes}
                    onSetWishlist={setWishlist}
                    onApplyRecommendedWishlist={applyRecommendedWishlist}
                  />
                )}

                {activePanel === 'dungeons' && (
                  <DungeonsTab
                    save={save}
                    battleMode={battleMode}
                    onToggleAutoTower={(checked) => setSave((p) => ({ ...p, autoTower: checked }))}
                    onStartTower={startTowerBattle}
                    onLaunchDailyBoss={launchDailyBoss}
                  />
                )}
              </main>
            </aside>
            );
          })()}
        </div>

        {/* ================= 3. 底部 5 格霜瓷导航托盘 ================= */}
        <nav className="grid grid-cols-5 gap-1 px-2 pt-1.5 pb-[max(0.45rem,var(--safe-area-inset-bottom,env(safe-area-inset-bottom)))] bg-[var(--fk-nav)] border-t border-[var(--fk-border)] shadow-[0_-4px_16px_rgba(2,6,23,0.12)] shrink-0 z-40">
          {[
            { id: 'battle', label: '战斗', icon: Swords },
            { id: 'heroes', label: '食材', icon: Users, dot: heroActionDot },
            { id: 'equip', label: '装备', icon: Wrench, dot: equipActionDot },
            { id: 'boxes', label: '保鲜盒', icon: Package, badge: totalBoxesCount, dot: boxMilestoneDot },
            { id: 'dungeons', label: '副本', icon: Layers, dot: save.dailyBoss.attemptsLeft > 0 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === 'battle' ? activePanel === null : activePanel === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectNavTab(tab.id)}
                style={active ? {
                  background: 'var(--fk-nav-active-bg)',
                  borderColor: 'var(--fk-nav-active-border)',
                  color: 'var(--fk-nav-active-text)',
                } : undefined}
                className={`relative py-1.5 min-h-[2.875rem] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all whitespace-nowrap active:scale-95 ${
                  active
                    ? 'shadow-sm'
                    : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {active && (
                  <span className="absolute top-0.5 w-5 h-[2px] rounded-full bg-current opacity-85" />
                )}
                <Icon className="w-[1.125rem] h-[1.125rem]" strokeWidth={active ? 2.4 : 2} />
                <span className={`text-[0.65625rem] leading-none ${active ? 'font-black' : 'font-bold'}`}>
                  {tab.label}
                </span>
                {tab.badge > 0 && (
                  <span className="absolute top-0.5 right-1 min-w-[1.0625rem] h-[1.0625rem] px-1 rounded-full bg-rose-500 border border-[var(--fk-nav)] text-white text-[0.5625rem] font-black fk-num flex items-center justify-center shadow-sm">
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
                {tab.dot && (
                  <span
                    className={`absolute top-1 ${tab.badge > 0 ? 'left-2' : 'right-2'} w-2 h-2 rounded-full bg-emerald-400 border border-[var(--fk-nav)] shadow-[0_0_6px_rgba(52,211,153,0.65)]`}
                  />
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
          hapticsEnabled={save.hapticsEnabled}
          currentTrackName={BGM_TRACKS[activeBgmTrack]?.name || '冰箱深夜奇遇'}
          onToggleBgm={() => {
            const next = !save.bgmEnabled;
            setSave((p) => ({ ...p, bgmEnabled: next }));
            if (next) SFX.unlockAndStartBgm();
          }}
          onToggleSound={() => setSave((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
          onToggleHaptics={() => {
            const next = !saveRef.current.hapticsEnabled;
            setSave((p) => ({ ...p, hapticsEnabled: next }));
            HAPTICS.setEnabled(next);
            if (next) HAPTICS.tap();
            showToast(next ? '📳 震动反馈已开启' : '震动反馈已关闭');
          }}
          boxResultModal={boxResultModal}
          onCloseBoxResult={() => setBoxResultModal(null)}
          onOpenBoxes={openBoxes}
          dailyResultModal={dailyResultModal}
          onCloseDailyResult={() => setDailyResultModal(null)}
          idleChestModal={idleChestModal}
          idleElapsedSec={idleElapsedSec}
          quickIdleLeft={quickIdleLeft}
          onCloseIdleChest={() => setIdleChestModal(null)}
          onClaimIdleChest={claimIdleChest}
          onTriggerQuickIdle={triggerQuickIdle}
          showStageMapModal={showStageMapModal}
          onCloseStageMap={() => setShowStageMapModal(false)}
          onClaimStageMilestone={claimStageMilestone}
          onClaimAllStageMilestones={claimAllStageMilestones}
          showSettingsModal={showSettingsModal}
          onCloseSettings={() => setShowSettingsModal(false)}
          uiScale={save.uiScale}
          uiTheme={save.uiTheme}
          battleSpeed={effectiveBattleSpeed}
          speedUnlocked={speedUnlocked}
          onChangeUiScale={handleSetUiScale}
          onChangeUiTheme={handleSetUiTheme}
          onChangeBattleSpeed={handleSetBattleSpeed}
          importText={importText}
          onChangeImportText={setImportText}
          onExportSave={exportSaveCode}
          onImportSave={importSaveCode}
          onOpenResetConfirm={() => setResetConfirm(true)}
          resetConfirm={resetConfirm}
          onCancelReset={() => setResetConfirm(false)}
          onConfirmReset={confirmReset}
        />

        {/* 战力飙升合并提示 */}
        {powerDelta && (
          <div
            key={powerDelta.id}
            className="pointer-events-none absolute top-[max(3.5rem,calc(env(safe-area-inset-top)+3rem))] left-3 z-50 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-400 text-[#080d18] border border-amber-700/40 shadow-[0_6px_18px_rgba(245,158,11,0.35)] text-[0.6875rem] font-black fk-num inline-flex items-center gap-1 whitespace-nowrap animate-comic-pop"
          >
            <TrendingUp className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>战力 +{formatNum(powerDelta.gain)}</span>
          </div>
        )}

        {/* 轻提示 Toast */}
        {toastMsg && (
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full bg-[#0f172a]/92 backdrop-blur-md text-amber-200 border border-amber-400/35 shadow-[0_10px_28px_rgba(2,6,23,0.5)] text-xs font-black whitespace-nowrap animate-comic-pop">
            {toastMsg}
          </div>
        )}
      </div>
    </div>
  );
}