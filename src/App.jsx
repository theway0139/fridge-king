import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Volume2, VolumeX, Swords, Package,
  Settings, Layers, Wrench
} from 'lucide-react';

import { FORMULAS, formatNum } from './core/formulas';
import {
  createInitialSave,
  loadSave,
  saveToStorage,
  encodeSaveCode,
  decodeSaveCode,
} from './core/saveManager';
import { SFX } from './core/sound';
import {
  BattleEngine,
  computeBestTeam,
  calcSetFirstSlot,
  calcUpgradeEgg,
  calcUpgradeHero,
  calcRebirthHero,
  calcRebirthEquip,
  calcStarUpOrUnlockHero,
  calcToggleDeploy,
  calcUpgradeEquipSlot,
  calcUpgradeAllEquipEvenly,
  rollBoxesOpening,
  applyBoxesOpeningToSave,
  calcClaimMilestone,
} from './core/engine';

import BattleArena from './ui/BattleArena';
import HeroesTab from './ui/HeroesTab';
import EquipTab from './ui/EquipTab';
import BoxesTab from './ui/BoxesTab';
import DungeonsTab from './ui/DungeonsTab';
import Modals from './ui/Modals';

// ============================================================================
// 主应用容器 (UI 仅订阅引擎状态快照与触发动作)
// ============================================================================
export default function App() {
  const initialLoad = useMemo(() => loadSave(), []);
  const [save, setSave] = useState(initialLoad.data);
  const saveRef = useRef(save);
  saveRef.current = save;

  // 导航与弹窗状态
  const [activeTab, setActiveTab] = useState('heroes'); // heroes | equip | boxes | dungeons
  const [selectedEquipHero, setSelectedEquipHero] = useState(initialLoad.data.team[0] || 'withered_scallion');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [boxResultModal, setBoxResultModal] = useState(null);
  const [dailyResultModal, setDailyResultModal] = useState(null);
  const [offlineModal, setOfflineModal] = useState(null);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [importText, setImportText] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [bossFailTip, setBossFailTip] = useState('');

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
      case 'modeChange':
        setBattleMode(event.mode);
        break;
      case 'vfx':
      case 'floater':
      case 'shake':
      case 'enemyHit':
      case 'heroLunge':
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

  // 同步音效开关
  useEffect(() => {
    SFX.enabled = save.soundEnabled;
  }, [save.soundEnabled]);

  // 离线收益弹窗（超过 60 秒触发，上限 8 小时）
  useEffect(() => {
    const reward = FORMULAS.calcOfflineRewards(initialLoad.offlineSeconds, initialLoad.data.stage);
    if (reward) setOfflineModal(reward);
  }, [initialLoad.offlineSeconds, initialLoad.data.stage]);

  // 自动存档
  const persistSave = useCallback(() => {
    saveToStorage(saveRef.current);
  }, []);

  useEffect(() => {
    const timer = setInterval(persistSave, 5000);
    const onHide = () => persistSave();
    window.addEventListener('beforeunload', onHide);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      clearInterval(timer);
      window.removeEventListener('beforeunload', onHide);
      document.removeEventListener('visibilitychange', onHide);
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

  // 拼盘光环与总战力
  const platterBonus = useMemo(() => FORMULAS.getPlatterBonus(save.team), [save.team]);
  const totalPower = useMemo(
    () => FORMULAS.getTotalPower(save, platterBonus),
    [save, platterBonus]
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

  // 战场交互动作
  const handleStageTap = (clickPos) => {
    const snap = engineRef.current.tapStage(saveRef.current, engineHooks, clickPos);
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

  // 养成与开盒交互动作
  const autoBestTeam = () => {
    const unlocked = computeBestTeam(saveRef.current);
    if (unlocked.length === 0) return;
    const next = { ...saveRef.current, team: unlocked };
    saveRef.current = next;
    setSave(next);
    engineRef.current.resetHeroBattleStates(next);
    syncBattleSnapshot();
    SFX.levelUp();
    showToast('已自动配置最强战力阵容！');
  };

  const upgradeEgg = (modeOrTimes = 1) => applySaveAction((prev) => calcUpgradeEgg(prev, modeOrTimes));
  const upgradeHero = (heroId, modeOrTimes = 1) => applySaveAction((prev) => calcUpgradeHero(prev, heroId, modeOrTimes));
  const rebirthHero = (heroId) => applySaveAction((prev) => calcRebirthHero(prev, heroId));
  const rebirthEquip = (heroId) => applySaveAction((prev) => calcRebirthEquip(prev, heroId));
  const setFirstSlot = (heroId) => applySaveAction((prev) => calcSetFirstSlot(prev, heroId));
  const starUpOrUnlockHero = (heroId) => applySaveAction((prev) => calcStarUpOrUnlockHero(prev, heroId));
  const toggleDeploy = (heroId) => applySaveAction((prev) => calcToggleDeploy(prev, heroId));
  const upgradeEquipSlot = (heroId, slotId, modeOrTimes = 1) => applySaveAction((prev) => calcUpgradeEquipSlot(prev, heroId, slotId, modeOrTimes));
  const upgradeAllEquipEvenly = (heroId) => applySaveAction((prev) => calcUpgradeAllEquipEvenly(prev, heroId));

  const openBoxes = (boxId, count) => {
    const roll = rollBoxesOpening(saveRef.current, boxId, count);
    if (roll.error) { showToast(roll.error); return; }
    setSave((prev) => {
      const next = applyBoxesOpeningToSave(prev, boxId, roll);
      saveRef.current = next;
      return next;
    });
    SFX.boxOpen();
    setBoxResultModal(roll.modalData);
  };

  const claimMilestone = (m) => applySaveAction((prev) => calcClaimMilestone(prev, m));

  const launchDailyBoss = () => {
    if (saveRef.current.dailyBoss.attemptsLeft <= 0) { showToast('今日挑战次数已用完'); return; }
    const next = {
      ...saveRef.current,
      dailyBoss: { ...saveRef.current.dailyBoss, attemptsLeft: saveRef.current.dailyBoss.attemptsLeft - 1 },
    };
    saveRef.current = next;
    setSave(next);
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
    startBattleMode('main', 1);
    setResetConfirm(false);
    setShowSettingsModal(false);
    showToast('已重置进度');
  };

  const stageInfo = FORMULAS.getStageInfo(save.stage);
  const chapterNum = Math.floor((save.stage - 1) / 10) + 1;

  return (
    <div
      className="min-h-[100dvh] w-full bg-slate-950 flex items-center justify-center sm:p-3 text-slate-100 overflow-hidden"
      style={{ touchAction: 'manipulation', userSelect: 'none', overscrollBehavior: 'none', WebkitUserSelect: 'none' }}
    >
      {/* 9:16 移动端竖屏主容器 */}
      <div className="relative w-full h-[100dvh] sm:h-[94vh] sm:max-h-[880px] sm:max-w-[430px] bg-slate-900 sm:rounded-[32px] sm:border-4 sm:border-sky-900/80 shadow-2xl flex flex-col overflow-hidden">

        {/* ================= 1. 顶部 HUD ================= */}
        <header className="px-3 pt-2.5 pb-2 bg-slate-950/95 border-b border-sky-900/50 flex items-center justify-between gap-2 shrink-0 z-20">
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className={`text-xs font-black truncate ${stageInfo.zone.accent}`}>{stageInfo.zone.name}</span>
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-sky-950 border border-sky-700/50 text-sky-200 shrink-0">
                {chapterNum}-{stageInfo.subStage}
              </span>
            </div>
            <div className="flex items-center gap-1 text-[11px] text-amber-400 font-black mt-0.5">
              <Swords className="w-3 h-3" />
              <span>战力 {formatNum(totalPower)}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-full border border-slate-700 text-xs font-bold">
              <span>🧂</span><span>{formatNum(save.salt)}</span>
            </div>
            <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-full border border-slate-700 text-xs font-bold">
              <span>🎞️</span><span>{formatNum(save.wraps)}</span>
            </div>
            <button
              onClick={() => setSave((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
              className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 active:scale-90 text-slate-300"
            >
              {save.soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-sky-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
            </button>
            <button
              onClick={() => setShowSettingsModal(true)}
              className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 active:scale-90 text-slate-300"
            >
              <Settings className="w-3.5 h-3.5 text-slate-200" />
            </button>
          </div>
        </header>

        {/* ================= 2. 上半屏：核心挂机战场 (~39%) ================= */}
        <BattleArena
          ref={battleArenaRef}
          battleMode={battleMode}
          stageInfo={stageInfo}
          save={save}
          battleUI={battleUI}
          platterBonus={platterBonus}
          bossFailTip={bossFailTip}
          onDismissFailTip={() => setBossFailTip('')}
          onStageTap={handleStageTap}
          onReturnMain={() => startBattleMode('main')}
          onRetryBoss={handleRetryBoss}
          onActivateMicrowave={activateMicrowave}
        />

        {/* ================= 3. 下半屏：4 大功能面板 ================= */}
        <main className="flex-1 bg-slate-900 overflow-y-auto p-3 space-y-2.5">
          {activeTab === 'heroes' && (
            <HeroesTab
              save={save}
              onAutoBestTeam={autoBestTeam}
              onUpgradeEgg={upgradeEgg}
              onUpgradeHero={upgradeHero}
              onStarUpOrUnlockHero={starUpOrUnlockHero}
              onToggleDeploy={toggleDeploy}
              onSetFirstSlot={setFirstSlot}
              onRebirthHero={rebirthHero}
            />
          )}

          {activeTab === 'equip' && (
            <EquipTab
              save={save}
              selectedEquipHero={selectedEquipHero}
              onSelectHero={setSelectedEquipHero}
              onUpgradeEquipSlot={upgradeEquipSlot}
              onUpgradeAllEquipEvenly={upgradeAllEquipEvenly}
              onRebirthEquip={rebirthEquip}
            />
          )}

          {activeTab === 'boxes' && (
            <BoxesTab
              save={save}
              onClaimMilestone={claimMilestone}
              onOpenBoxes={openBoxes}
            />
          )}

          {activeTab === 'dungeons' && (
            <DungeonsTab
              save={save}
              battleMode={battleMode}
              onToggleAutoTower={(checked) => setSave((p) => ({ ...p, autoTower: checked }))}
              onStartTower={() => startBattleMode('tower', save.towerFloor)}
              onResetDailyTestAttempts={() => {
                setSave((p) => ({ ...p, dailyBoss: { ...p.dailyBoss, attemptsLeft: 3 } }));
                showToast('已刷新测试挑战次数 (3/3)');
              }}
              onLaunchDailyBoss={launchDailyBoss}
            />
          )}
        </main>

        {/* ================= 4. 底部 4 大导航栏 ================= */}
        <nav className="grid grid-cols-4 bg-slate-950 border-t border-sky-900/50 shrink-0 pb-[env(safe-area-inset-bottom)]">
          {[
            { id: 'heroes', label: '食材', icon: Swords },
            { id: 'equip', label: '装备', icon: Wrench },
            { id: 'boxes', label: '保鲜盒', icon: Package, badge: Object.values(save.boxes).reduce((a, b) => a + b, 0) },
            { id: 'dungeons', label: '副本', icon: Layers, dot: save.dailyBoss.attemptsLeft > 0 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-2.5 flex flex-col items-center justify-center gap-0.5 transition ${
                  active ? 'text-amber-400 bg-slate-900/80' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-black">{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="absolute top-1 right-3 min-w-[16px] h-[16px] px-1 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center">
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
                {tab.dot && (
                  <span className="absolute top-1.5 right-5 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                )}
              </button>
            );
          })}
        </nav>

        {/* ================= 弹窗集合 ================= */}
        <Modals
          saveVersion={save.saveVersion}
          boxResultModal={boxResultModal}
          onCloseBoxResult={() => setBoxResultModal(null)}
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

        {/* Toast 轻提示 */}
        {toastMsg && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-full bg-slate-950/95 border border-amber-400/60 text-amber-200 text-xs font-bold shadow-lg whitespace-nowrap">
            {toastMsg}
          </div>
        )}
      </div>
    </div>
  );
}