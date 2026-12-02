import React from 'react';
import { AlertTriangle, Copy, Music, Trash2, Upload, Volume2, VolumeX, X } from 'lucide-react';
import { HEROES, RARITY_STYLES } from '../data/heroes';
import { formatNum } from '../core/formulas';
import { HeroAvatar } from './Avatars';

export default function Modals({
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

      {/* ================= 弹窗 4：存档设置 ================= */}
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

      {/* ================= 弹窗 5：重置二次确认 ================= */}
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
