import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, Crown, Gift, Map, Music, Trash2, Upload, Volume2, VolumeX, X } from 'lucide-react';
import { HEROES, RARITY_STYLES } from '../data/heroes';
import {
  ZONES,
  STAGES_PER_ZONE,
  STAGES_PER_LOOP,
  getClaimableStageMilestones,
  getStageMilestoneDisplayList,
} from '../data/stages';
import { FORMULAS, formatNum } from '../core/formulas';
import { HeroAvatar } from './Avatars';

export default function Modals({
  save,
  saveVersion,
  bgmEnabled,
  soundEnabled,
  currentTrackName,
  onToggleBgm,
  onToggleSound,
  boxResultModal,
  onCloseBoxResult,
  dailyResultModal,
  onCloseDailyResult,
  offlineModal,
  onClaimOffline,
  showStageMapModal,
  onCloseStageMap,
  onClaimStageMilestone,
  onClaimAllStageMilestones,
  showSettingsModal,
  onCloseSettings,
  importText,
  onChangeImportText,
  onExportSave,
  onImportSave,
  onOpenResetConfirm,
  resetConfirm,
  onCancelReset,
  onConfirmReset,
}) {
  const [stageMapTab, setStageMapTab] = useState('zones');

  useEffect(() => {
    if (showStageMapModal === 'milestones' || showStageMapModal === 'zones') {
      setStageMapTab(showStageMapModal);
    }
  }, [showStageMapModal]);

  const curStage = save?.stage || 1;
  const maxStage = save?.maxStage || curStage;
  const clearedStages = Math.max(0, maxStage - 1);
  const currentLoop = Math.floor((maxStage - 1) / STAGES_PER_LOOP) + 1;
  const loopBaseStage = (currentLoop - 1) * STAGES_PER_LOOP;
  const claimableList = showStageMapModal
    ? getClaimableStageMilestones(maxStage, save?.claimedStageMilestones)
    : [];
  const milestoneList = showStageMapModal
    ? getStageMilestoneDisplayList(maxStage, save?.claimedStageMilestones)
    : [];

  return (
    <>
      {/* ================= 弹窗 1：开保鲜盒结果 ================= */}
      {boxResultModal && (
        <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-slate-900 border-2 border-amber-400 rounded-2xl p-4 space-y-3 shadow-2xl">
            <div className="text-center">
              <div className="text-base font-black text-amber-300">🎉 {boxResultModal.boxName} x{boxResultModal.count}</div>
              <div className="text-xs text-sky-300 font-bold mt-0.5">获得开盒积分 +{boxResultModal.pts}</div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <div className="bg-slate-800 p-2 rounded-lg text-center">🧂 食盐 +{formatNum(boxResultModal.salt)}</div>
              <div className="bg-slate-800 p-2 rounded-lg text-center">🎞️ 保鲜膜 +{boxResultModal.wraps}</div>
            </div>
            <div className="space-y-1.5 max-h-44 overflow-y-auto">
              {Object.entries(boxResultModal.shards).map(([hid, amt]) => {
                const cfg = HEROES.find((h) => h.id === hid);
                const rStyle = RARITY_STYLES[cfg.rarity];
                return (
                  <div key={hid} className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-800 border ${rStyle.border}`}>
                    <div className="flex items-center gap-2">
                      <HeroAvatar id={hid} size={26} />
                      <span className={`text-xs font-black ${rStyle.text}`}>{cfg.name}</span>
                    </div>
                    <span className="text-xs font-black text-white">碎片 +{amt}</span>
                  </div>
                );
              })}
            </div>
            <button onClick={onCloseBoxResult} className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black text-sm active:scale-95">
              收下战利品
            </button>
          </div>
        </div>
      )}

      {/* ================= 弹窗 2：每日 Boss 结算 ================= */}
      {dailyResultModal && (
        <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-slate-900 border-2 border-indigo-400 rounded-2xl p-4 space-y-3 text-center shadow-2xl">
            <div className="text-lg font-black text-indigo-300">👻 深夜饿死鬼结算</div>
            <div className="bg-slate-950/80 p-3 rounded-xl border border-indigo-500/40">
              <div className="text-xs text-slate-400">30秒累计伤害</div>
              <div className="text-2xl font-black text-amber-300 mt-0.5">{formatNum(dailyResultModal.damage)}</div>
              <div className="text-xs text-emerald-300 font-bold mt-1">达成评级：【{dailyResultModal.tierLabel}】</div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <div className="bg-slate-800 p-2 rounded-lg">🧂 +{formatNum(dailyResultModal.salt)}</div>
              <div className="bg-slate-800 p-2 rounded-lg">🎞️ +{dailyResultModal.wraps}</div>
              {dailyResultModal.vacuum > 0 && <div className="bg-purple-900/60 p-2 rounded-lg">📦 真空盒 +{dailyResultModal.vacuum}</div>}
              {dailyResultModal.gold > 0 && <div className="bg-amber-900/60 p-2 rounded-lg">🏆 黄金盒 +{dailyResultModal.gold}</div>}
            </div>
            <button onClick={onCloseDailyResult} className="w-full py-2.5 rounded-xl bg-indigo-500 text-white font-black text-sm active:scale-95">
              领取奖励
            </button>
          </div>
        </div>
      )}

      {/* ================= 弹窗 3：离线挂机收益 ================= */}
      {offlineModal && (
        <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-slate-900 border-2 border-sky-400 rounded-2xl p-4 space-y-3 text-center shadow-2xl">
            <div className="text-lg font-black text-sky-300">🌙 离线挂机收益</div>
            <p className="text-xs text-slate-300">
              离开了 <span className="text-amber-300 font-bold">{Math.floor(offlineModal.seconds / 60)} 分钟</span>（上限 8 小时），食材小队为你搜刮了：
            </p>
            <div className="grid grid-cols-2 gap-2 text-sm font-black">
              <div className="bg-slate-800 p-2.5 rounded-xl">🧂 +{formatNum(offlineModal.salt)}</div>
              <div className="bg-slate-800 p-2.5 rounded-xl">📦 塑料盒 +{offlineModal.boxes}</div>
            </div>
            <button
              onClick={onClaimOffline}
              className="w-full py-2.5 rounded-xl bg-sky-500 text-slate-950 font-black text-sm active:scale-95"
            >
              一键领取
            </button>
          </div>
        </div>
      )}

      {/* ================= 弹窗 4：温区地图（每区1000关+无尽周目）& 首通里程碑礼盒 ================= */}
      {showStageMapModal && (
        <div
          onClick={onCloseStageMap}
          className="absolute inset-0 bg-slate-950/88 backdrop-blur-sm z-50 flex items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[380px] max-h-[84%] bg-slate-900 border-2 border-sky-500/70 rounded-2xl flex flex-col shadow-2xl overflow-hidden"
          >
            {/* 顶部标题栏 */}
            <div className="px-3.5 py-2.5 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-1.5">
                <Map className="w-4 h-4 text-sky-400" />
                <span className="font-black text-sm text-sky-200">冰箱温区与首通礼盒</span>
              </div>
              <button onClick={onCloseStageMap} className="p-1 rounded-full bg-slate-800 text-slate-300 hover:text-white active:scale-90">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 进度概览条 */}
            <div className="px-3 py-2 bg-gradient-to-r from-slate-950 via-indigo-950/60 to-slate-950 border-b border-slate-800/80 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 text-[11px] font-black">
                <span className="text-amber-300">当前 第{curStage}关</span>
                <span className="text-slate-500">|</span>
                <span className="text-emerald-300">最高 第{maxStage}关</span>
              </div>
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                currentLoop > 1
                  ? 'bg-fuchsia-600/30 border-fuchsia-400 text-fuchsia-200'
                  : 'bg-sky-900/60 border-sky-500/60 text-sky-200'
              }`}>
                {currentLoop > 1 ? `无尽第 ${currentLoop} 周目` : '一周目 · 5000关'}
              </span>
            </div>

            {/* 双 Tab 切换 */}
            <div className="grid grid-cols-2 gap-1.5 p-2 bg-slate-950/60 border-b border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => setStageMapTab('zones')}
                className={`py-1.5 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition active:scale-95 ${
                  stageMapTab === 'zones'
                    ? 'bg-sky-500 text-slate-950 shadow'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Map className="w-3.5 h-3.5" /> 5大温区地图
              </button>
              <button
                type="button"
                onClick={() => setStageMapTab('milestones')}
                className={`relative py-1.5 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition active:scale-95 ${
                  stageMapTab === 'milestones'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Gift className="w-3.5 h-3.5" /> 首通礼盒
                {claimableList.length > 0 && (
                  <span className="px-1.5 py-[1px] rounded-full bg-emerald-500 text-slate-950 text-[9px] font-black">
                    {claimableList.length}
                  </span>
                )}
              </button>
            </div>

            {/* 内容滚动区 */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {stageMapTab === 'zones' ? (
                <>
                  {ZONES.map((z) => {
                    const startStage = loopBaseStage + z.id * STAGES_PER_ZONE + 1;
                    const endStage = startStage + STAGES_PER_ZONE - 1;
                    const clearedInZone = Math.max(0, Math.min(STAGES_PER_ZONE, clearedStages - (startStage - 1)));
                    const pct = Math.min(100, (clearedInZone / STAGES_PER_ZONE) * 100);
                    const conquered = clearedStages >= endStage;
                    const active = curStage >= startStage && curStage <= endStage;
                    const unlocked = maxStage >= startStage;

                    return (
                      <div
                        key={z.id}
                        className={`relative rounded-xl overflow-hidden border p-2.5 space-y-1.5 ${
                          active
                            ? 'border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.28)]'
                            : conquered
                            ? 'border-emerald-500/60'
                            : 'border-slate-700/80 opacity-80'
                        }`}
                      >
                        {/* 温区实景背景图 */}
                        {z.bgImage && (
                          <img
                            src={z.bgImage}
                            alt=""
                            className="absolute inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/85 pointer-events-none" />

                        <div className="relative z-10 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className={`font-black text-xs ${z.accent}`}>
                                温区{z.id + 1} · {z.name}
                              </span>
                              <span className="text-[9px] font-bold text-slate-300 bg-slate-900/90 px-1.5 py-[1px] rounded">
                                第{startStage}~{endStage}关
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-300 mt-0.5 flex items-center gap-1">
                              <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                              <span className="truncate">终极霸主：{z.finalBoss || z.boss} (第{endStage}关)</span>
                            </div>
                          </div>

                          <span className={`shrink-0 text-[9px] font-black px-2 py-0.5 rounded-full border ${
                            conquered
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                              : active
                              ? 'bg-amber-500/25 border-amber-300 text-amber-200'
                              : unlocked
                              ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                              : 'bg-slate-900 border-slate-700 text-slate-500'
                          }`}>
                            {conquered ? '✓ 已征服' : active ? '⚔️ 攻略中' : unlocked ? '已解锁' : '未解锁'}
                          </span>
                        </div>

                        {/* 1000 关进度条 */}
                        <div className="relative z-10 space-y-0.5">
                          <div className="w-full h-2 rounded-full bg-slate-950/90 border border-slate-700/80 overflow-hidden">
                            <div
                              className={`h-full transition-all ${conquered ? 'bg-emerald-400' : 'bg-gradient-to-r from-sky-500 to-amber-400'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[9px] font-bold text-slate-300">
                            <span>已通关 {clearedInZone} / {STAGES_PER_ZONE} 关</span>
                            <span>{pct.toFixed(1)}%</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <div className="p-2 rounded-xl bg-indigo-950/50 border border-indigo-500/40 text-[10px] text-indigo-200 font-bold text-center leading-relaxed">
                    ✨ 突破第 5000 关【极寒冷冻室】后自动开启<strong className="text-amber-300">无尽周目</strong>，每 5000 关一轮无限闯关、无上限！
                  </div>
                </>
              ) : (
                <>
                  {claimableList.length > 0 && (
                    <button
                      type="button"
                      onClick={onClaimAllStageMilestones}
                      className="w-full py-2 rounded-xl bg-gradient-to-r from-emerald-500 via-amber-400 to-orange-400 text-slate-950 font-black text-xs shadow active:scale-95 flex items-center justify-center gap-1.5"
                    >
                      <Gift className="w-4 h-4" /> 一键领取全部可领礼盒 ({claimableList.length} 份)
                    </button>
                  )}

                  {milestoneList.map((m) => {
                    const isClaimable = m.status === 'claimable';
                    const saltPreview = Math.floor(FORMULAS.getEnemyRewardSalt(Math.max(curStage, m.stage)) * m.saltMult);
                    const remain = Math.max(0, m.stage - clearedStages);
                    const tierBorder = m.tier === 'mythic'
                      ? 'border-rose-400/80 bg-rose-950/30'
                      : m.tier === 'legendary'
                      ? 'border-amber-400/80 bg-amber-950/30'
                      : m.tier === 'epic'
                      ? 'border-purple-400/75 bg-purple-950/30'
                      : 'border-slate-700 bg-slate-800/70';

                    return (
                      <div key={m.stage} className={`p-2.5 rounded-xl border space-y-1.5 ${tierBorder}`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-black text-xs text-white truncate">{m.label}</div>
                            <div className="text-[9px] text-slate-300 font-bold mt-0.5">
                              目标：首次通关第 <span className="text-amber-300">{m.stage}</span> 关
                            </div>
                          </div>
                          {isClaimable ? (
                            <button
                              type="button"
                              onClick={() => onClaimStageMilestone?.(m.stage)}
                              className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black active:scale-95 animate-pulse shadow"
                            >
                              领取礼盒
                            </button>
                          ) : (
                            <span className="shrink-0 px-2 py-1 rounded-lg bg-slate-950/80 border border-slate-700 text-slate-400 text-[10px] font-bold">
                              还差 {remain} 关
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 flex-wrap text-[9px] font-black">
                          <span className="px-1.5 py-0.5 rounded bg-slate-950/75 text-amber-200">🧂+{formatNum(saltPreview)}</span>
                          {m.wraps > 0 && <span className="px-1.5 py-0.5 rounded bg-slate-950/75 text-sky-200">🎞️+{m.wraps}</span>}
                          {m.plastic > 0 && <span className="px-1.5 py-0.5 rounded bg-slate-950/75 text-slate-200">📦塑料盒×{m.plastic}</span>}
                          {m.glass > 0 && <span className="px-1.5 py-0.5 rounded bg-sky-950/80 text-sky-200">📦玻璃盒×{m.glass}</span>}
                          {m.vacuum > 0 && <span className="px-1.5 py-0.5 rounded bg-purple-950/80 text-purple-200">📦真空盒×{m.vacuum}</span>}
                          {m.gold > 0 && <span className="px-1.5 py-0.5 rounded bg-amber-900/80 text-yellow-200">🏆黄金盒×{m.gold}</span>}
                          {m.orangeShards > 0 && <span className="px-1.5 py-0.5 rounded bg-orange-950/80 text-orange-200">🟠心愿橙片+{m.orangeShards}</span>}
                          {m.redShards > 0 && <span className="px-1.5 py-0.5 rounded bg-rose-950/90 text-rose-200">🔴心愿红片+{m.redShards}</span>}
                        </div>
                      </div>
                    );
                  })}

                  <div className="text-[9px] text-center text-slate-400 font-bold pt-1 flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span>100关后每 50 / 100 / 500 / 1000 关持续生成无限首通礼盒</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= 弹窗 5：存档设置 ================= */}
      {showSettingsModal && (
        <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="font-black text-sm text-sky-300">⚙️ 存档与设置 (Save v{saveVersion})</span>
              <button onClick={onCloseSettings} className="p-1 text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            {/* 音乐与音效独立控制区 */}
            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-bold text-slate-400">当前配乐</span>
                <span className="font-black text-amber-300">🎵 {currentTrackName || '冰箱深夜奇遇'}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onToggleBgm}
                  className={`py-1.5 px-2 rounded-lg border text-xs font-black flex items-center justify-center gap-1 active:scale-95 transition ${
                    bgmEnabled
                      ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" /> 音乐: {bgmEnabled ? '开' : '关'}
                </button>
                <button
                  type="button"
                  onClick={onToggleSound}
                  className={`py-1.5 px-2 rounded-lg border text-xs font-black flex items-center justify-center gap-1 active:scale-95 transition ${
                    soundEnabled
                      ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                  }`}
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />} 音效: {soundEnabled ? '开' : '关'}
                </button>
              </div>
            </div>
            <textarea
              value={importText}
              onChange={(e) => onChangeImportText(e.target.value)}
              placeholder="粘贴 Base64 存档码导入，或点击下方导出..."
              className="w-full h-20 p-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <button onClick={onExportSave} className="py-2 rounded-lg bg-sky-600 text-xs font-black flex items-center justify-center gap-1 active:scale-95">
                <Copy className="w-3.5 h-3.5" /> 导出存档
              </button>
              <button onClick={onImportSave} className="py-2 rounded-lg bg-emerald-600 text-xs font-black flex items-center justify-center gap-1 active:scale-95">
                <Upload className="w-3.5 h-3.5" /> 导入存档
              </button>
            </div>
            <button
              onClick={onOpenResetConfirm}
              className="w-full py-2 rounded-lg bg-red-950/80 border border-red-700 text-red-300 text-xs font-black flex items-center justify-center gap-1 active:scale-95"
            >
              <Trash2 className="w-3.5 h-3.5" /> 重置所有进度
            </button>
          </div>
        </div>
      )}

      {/* ================= 弹窗 6：重置二次确认 ================= */}
      {resetConfirm && (
        <div className="absolute inset-0 bg-slate-950/90 z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-slate-900 border-2 border-red-500 rounded-2xl p-4 space-y-3 text-center">
            <AlertTriangle className="w-8 h-8 text-red-400 mx-auto" />
            <div className="font-black text-white">确定要重置所有游戏进度吗？</div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={onCancelReset} className="py-2 rounded-xl bg-slate-700 text-xs font-black">取消</button>
              <button onClick={onConfirmReset} className="py-2 rounded-xl bg-red-600 text-xs font-black">确认重置</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
