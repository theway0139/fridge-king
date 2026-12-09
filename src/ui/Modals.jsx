import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Crown,
  Gift,
  Heart,
  Lock,
  Map,
  Music,
  PackageOpen,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  Vibrate,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { HEROES, RARITY_STYLES } from '../data/heroes';
import {
  ZONES,
  STAGES_PER_ZONE,
  STAGES_PER_LOOP,
  getClaimableStageMilestones,
  getStageMilestoneDisplayList,
} from '../data/stages';
import { FORMULAS, formatNum } from '../core/formulas';
import {
  BATTLE_SPEED_UNLOCK_STAGE,
  DAILY_QUICK_IDLE_LIMIT,
  QUICK_IDLE_SECONDS,
} from '../core/saveManager';
import { UI_SCALE_PRESETS, UI_THEME_OPTIONS } from '../platform/uiPrefs';
import { HeroAvatar } from './Avatars';
import { BoxIcon, SaltIcon, WrapIcon } from './GameIcons';

const RARITY_ORDER = { red: 3, orange: 2, purple: 1 };

const GACHA_THEME = {
  red: {
    ribbon: '欧皇爆红！红将碎片出货',
    ribbonCls: 'bg-gradient-to-r from-rose-500 via-red-500 to-amber-400 text-white',
    stageBg: 'from-rose-950 via-[var(--fk-tint-red)] to-[var(--fk-surface)]',
    rayColor: 'rgba(251, 113, 133, 0.28)',
    borderAccent: 'border-rose-400',
  },
  orange: {
    ribbon: '金光闪耀！橙将碎片到手',
    ribbonCls: 'bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 text-[#080d18]',
    stageBg: 'from-amber-950 via-[var(--fk-tint-amber)] to-[var(--fk-surface)]',
    rayColor: 'rgba(251, 191, 36, 0.28)',
    borderAccent: 'border-amber-400',
  },
  purple: {
    ribbon: '紫气东来！新食材碎片',
    ribbonCls: 'bg-gradient-to-r from-purple-500 via-fuchsia-500 to-indigo-500 text-white',
    stageBg: 'from-purple-950 via-[var(--fk-tint-purple)] to-[var(--fk-surface)]',
    rayColor: 'rgba(192, 132, 252, 0.25)',
    borderAccent: 'border-purple-400',
  },
  resource: {
    ribbon: '冰箱补给大丰收！',
    ribbonCls: 'bg-gradient-to-r from-sky-400 to-cyan-400 text-[#080d18]',
    stageBg: 'from-sky-950 via-[var(--fk-tint-sky)] to-[var(--fk-surface)]',
    rayColor: 'rgba(56, 189, 248, 0.22)',
    borderAccent: 'border-sky-400',
  },
};

const inferBoxId = (modal) => {
  if (modal?.boxId) return modal.boxId;
  const name = modal?.boxName || '';
  if (name.includes('黄金')) return 'gold';
  if (name.includes('真空')) return 'vacuum';
  if (name.includes('玻璃')) return 'glass';
  return 'plastic';
};

export default function Modals({
  save,
  saveVersion,
  bgmEnabled,
  soundEnabled,
  hapticsEnabled = true,
  currentTrackName,
  onToggleBgm,
  onToggleSound,
  onToggleHaptics,
  boxResultModal,
  onCloseBoxResult,
  onOpenBoxes,
  dailyResultModal,
  onCloseDailyResult,
  idleChestModal,
  idleElapsedSec = 0,
  quickIdleLeft = 0,
  onCloseIdleChest,
  onClaimIdleChest,
  onTriggerQuickIdle,
  showStageMapModal,
  onCloseStageMap,
  onClaimStageMilestone,
  onClaimAllStageMilestones,
  showSettingsModal,
  onCloseSettings,
  uiScale = 'large',
  uiTheme = 'night',
  battleSpeed = 1,
  speedUnlocked = false,
  onChangeUiScale,
  onChangeUiTheme,
  onChangeBattleSpeed,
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
      {/* ================= 弹窗 1：高光仪式感开保鲜盒结果 ================= */}
      {boxResultModal && (() => {
        const resolvedBoxId = inferBoxId(boxResultModal);
        const remainingBoxes = save?.boxes?.[resolvedBoxId] || 0;
        const nextOpenCount = Math.min(boxResultModal.count || 10, remainingBoxes);
        const shardEntries = Object.entries(boxResultModal.shards || {})
          .map(([hid, amt]) => ({ hid, amt, cfg: HEROES.find((h) => h.id === hid) }))
          .filter((item) => item.cfg)
          .sort((a, b) => {
            const rd = (RARITY_ORDER[b.cfg.rarity] || 0) - (RARITY_ORDER[a.cfg.rarity] || 0);
            if (rd !== 0) return rd;
            return b.amt - a.amt;
          });

        const bestRarity = shardEntries.some((s) => s.cfg.rarity === 'red')
          ? 'red'
          : shardEntries.some((s) => s.cfg.rarity === 'orange')
          ? 'orange'
          : shardEntries.length > 0
          ? 'purple'
          : 'resource';
        const gachaTheme = GACHA_THEME[bestRarity];
        const revealKey = boxResultModal.revealId || `${resolvedBoxId}_${boxResultModal.count}_${boxResultModal.salt}`;

        return (
          <div
            onClick={onCloseBoxResult}
            className="absolute inset-0 bg-black/70 backdrop-blur-[2px] z-50 flex items-center justify-center p-3.5"
          >
            <div
              key={revealKey}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[22.5rem] rounded-[1.625rem] comic-modal bg-[var(--fk-surface)] overflow-hidden animate-comic-pop"
            >
              {/* 顶部漫画放射光开盒舞台 */}
              <div className={`relative px-4 pt-4 pb-3 bg-gradient-to-b ${gachaTheme.stageBg} border-b-[2.5px] border-[#080d18] text-center overflow-hidden`}>
                <div
                  className="absolute left-1/2 top-1/2 w-[21.25rem] h-[21.25rem] pointer-events-none animate-sunburst"
                  style={{
                    background: `repeating-conic-gradient(${gachaTheme.rayColor} 0deg 14deg, transparent 14deg 28deg)`,
                  }}
                />
                <div className="relative z-10 flex flex-col items-center">
                  <span className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-full border-2 border-[#080d18] shadow-[0_2px_0_#080d18] text-[0.65625rem] font-black ${gachaTheme.ribbonCls}`}>
                    <Sparkles className="w-3 h-3" />
                    {gachaTheme.ribbon}
                  </span>

                  <div className="my-2 drop-shadow-[0_8px_12px_rgba(0,0,0,0.75)]">
                    <BoxIcon type={resolvedBoxId} size={66} className="animate-gacha-box" />
                  </div>

                  <div className="text-base font-black text-white comic-text-stroke tabular-nums">
                    {boxResultModal.boxName} ×{boxResultModal.count}
                  </div>
                  <div className="text-[0.6875rem] text-sky-200 font-black mt-0.5 tabular-nums">
                    开盒积分 +{boxResultModal.pts}
                  </div>
                </div>
              </div>

              {/* 战利品主体 */}
              <div className="p-3.5 space-y-3">
                {/* 基础资源获得 */}
                <div className="grid grid-cols-2 gap-2 text-xs font-black tabular-nums">
                  <div className="comic-inset py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-amber-200">
                    <SaltIcon size={18} />
                    <span>食盐 +{formatNum(boxResultModal.salt)}</span>
                  </div>
                  <div className="comic-inset py-2 px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-sky-200">
                    <WrapIcon size={18} />
                    <span>保鲜膜 +{boxResultModal.wraps}</span>
                  </div>
                </div>

                {/* 食材碎片逐张弹入高光网格 */}
                {shardEntries.length > 0 && (
                  <div className={`grid ${shardEntries.length === 1 ? 'grid-cols-1' : 'grid-cols-2'} gap-2 max-h-52 overflow-y-auto pr-0.5`}>
                    {shardEntries.map(({ hid, amt, cfg }, idx) => {
                      const rStyle = RARITY_STYLES[cfg.rarity];
                      const isHighRarity = cfg.rarity === 'red' || cfg.rarity === 'orange';
                      const isWishlistHit =
                        save?.wishlist?.red === hid || save?.wishlist?.orange === hid;

                      return (
                        <div
                          key={`${revealKey}_${hid}`}
                          style={{ animationDelay: `${Math.min(idx, 10) * 55}ms` }}
                          className={`relative overflow-hidden rounded-2xl comic-card-sm p-2 flex items-center gap-2 animate-gacha-card ${
                            cfg.rarity === 'red'
                              ? 'bg-gradient-to-br from-[var(--fk-tint-red)] to-[var(--fk-surface)] border-rose-400'
                              : cfg.rarity === 'orange'
                              ? 'bg-gradient-to-br from-[var(--fk-tint-amber)] to-[var(--fk-surface)] border-amber-400'
                              : 'bg-gradient-to-br from-[var(--fk-tint-purple)] to-[var(--fk-surface)] border-purple-400'
                          }`}
                        >
                          {/* 红将 / 橙将斜向高光扫过 */}
                          {isHighRarity && (
                            <div
                              className="absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/35 to-transparent pointer-events-none animate-comic-shimmer"
                              style={{ animationDelay: `${idx * 140}ms` }}
                            />
                          )}

                          {isWishlistHit && (
                            <span className="absolute top-1 right-1 z-10 px-1.5 py-[1px] rounded-md bg-rose-500 border border-[#080d18] text-white text-[0.5rem] font-black flex items-center gap-0.5 shadow-[0_1.5px_0_#080d18]">
                              <Heart className="w-2.5 h-2.5 fill-white" /> 心愿
                            </span>
                          )}

                          <div className="w-11 h-11 rounded-xl bg-[var(--fk-frame)] border-2 border-[#080d18] flex items-center justify-center shrink-0">
                            <HeroAvatar id={hid} size={38} />
                          </div>
                          <div className="min-w-0 flex-1 relative z-10">
                            <span className={`inline-block text-[0.5rem] px-1 rounded border border-[#080d18] font-black ${rStyle.badge}`}>
                              {rStyle.label}将
                            </span>
                            <div className="text-[0.6875rem] font-black text-slate-100 truncate mt-0.5">
                              {cfg.shortName || cfg.name}
                            </div>
                            <div className="text-[0.6875rem] font-black text-amber-300 tabular-nums">
                              碎片 +{amt}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 底部 3D 操作按钮（随时可关闭或连开） */}
                <div className="flex items-center gap-2 pt-1">
                  {onOpenBoxes && remainingBoxes > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenBoxes(resolvedBoxId, nextOpenCount)}
                      className="flex-1 py-2.5 rounded-xl comic-btn comic-btn-emerald font-black text-xs whitespace-nowrap tabular-nums"
                    >
                      再开 ×{nextOpenCount}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onCloseBoxResult}
                    className="flex-1 py-2.5 rounded-xl comic-btn comic-btn-gold font-black text-sm whitespace-nowrap"
                  >
                    收下战利品
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================= 弹窗 2：每日 Boss 结算 ================= */}
      {dailyResultModal && (
        <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-xs comic-modal bg-[var(--fk-surface)] rounded-[1.5rem] p-4 space-y-3 text-center animate-comic-pop">
            <div className="text-lg font-black text-indigo-200 comic-text-stroke">👻 深夜饿死鬼结算</div>
            <div className="comic-inset p-3.5 rounded-2xl">
              <div className="text-[0.6875rem] text-slate-300 font-bold">30 秒累计伤害</div>
              <div className="text-2xl font-black text-amber-300 mt-0.5 comic-text-stroke tabular-nums">
                {formatNum(dailyResultModal.damage)}
              </div>
              <div className="inline-block mt-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/60 text-xs text-emerald-300 font-black">
                达成评级 · 【{dailyResultModal.tierLabel}】
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-black tabular-nums">
              <div className="comic-card-sm bg-[var(--fk-surface-3)] p-2 rounded-xl flex items-center justify-center gap-1.5 text-amber-200">
                <SaltIcon size={16} /> +{formatNum(dailyResultModal.salt)}
              </div>
              <div className="comic-card-sm bg-[var(--fk-surface-3)] p-2 rounded-xl flex items-center justify-center gap-1.5 text-sky-200">
                <WrapIcon size={16} /> +{dailyResultModal.wraps}
              </div>
              {dailyResultModal.vacuum > 0 && (
                <div className="comic-card-sm bg-purple-950/90 p-2 rounded-xl flex items-center justify-center gap-1.5 text-fuchsia-200">
                  <BoxIcon type="vacuum" size={20} /> 真空盒 +{dailyResultModal.vacuum}
                </div>
              )}
              {dailyResultModal.gold > 0 && (
                <div className="comic-card-sm bg-amber-950/90 p-2 rounded-xl flex items-center justify-center gap-1.5 text-amber-200">
                  <BoxIcon type="gold" size={20} /> 黄金盒 +{dailyResultModal.gold}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onCloseDailyResult}
              className="w-full py-2.5 rounded-xl comic-btn comic-btn-sky font-black text-sm"
            >
              领取奖励
            </button>
          </div>
        </div>
      )}

      {/* ================= 弹窗 3：统一冰箱挂机收菜箱 + 每日快速挂机 ================= */}
      {idleChestModal && (() => {
        const cappedSec = Math.min(8 * 3600, Math.max(0, idleElapsedSec));
        const pct = Math.min(100, (cappedSec / (8 * 3600)) * 100);
        const hrs = Math.floor(cappedSec / 3600);
        const mins = Math.floor((cappedSec % 3600) / 60);
        const canClaim = cappedSec >= 60;
        const reward = FORMULAS.calcOfflineRewards(cappedSec, curStage);
        const quick2h = FORMULAS.calcOfflineRewards(QUICK_IDLE_SECONDS, curStage);
        const saltPerMin = Math.floor(4 * FORMULAS.getEnemyRewardSalt(curStage) * 0.72);
        const awayMins = Math.floor((idleChestModal.awaySeconds || 0) / 60);

        return (
          <div
            onClick={onCloseIdleChest}
            className="absolute inset-0 bg-black/70 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs comic-modal bg-[var(--fk-surface)] rounded-[1.5rem] p-4 space-y-3 animate-comic-pop"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-base font-black text-sky-200 comic-text-stroke inline-flex items-center gap-1.5">
                  <PackageOpen className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>冰箱挂机收菜箱</span>
                </span>
                <button
                  type="button"
                  onClick={onCloseIdleChest}
                  className="w-7 h-7 rounded-lg comic-btn comic-btn-slate flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {awayMins >= 1 && (
                <div className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/35 text-[0.65625rem] text-sky-200 font-black text-center fk-num">
                  欢迎回来！刚才离开了 {awayMins} 分钟，收益已汇入挂机箱
                </div>
              )}

              <div className="p-2.5 rounded-2xl comic-inset space-y-2">
                <div className="flex items-center justify-between text-[0.625rem] font-black fk-num">
                  <span className="text-slate-300">累计挂机时长（上限 8 小时）</span>
                  <span className="text-amber-300">
                    {hrs > 0 ? `${hrs}时${mins}分` : `${mins}分钟`}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[var(--fk-well)] border border-[var(--fk-border)] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-300 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[0.625rem] text-slate-300 font-bold fk-num flex items-center justify-center gap-1.5 flex-wrap">
                  <span>第 {curStage} 关效率：</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-200">
                    <SaltIcon size={12} />+{formatNum(saltPerMin)}/分
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5 text-sky-200">
                    <BoxIcon type="plastic" size={14} />1个/10分
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm font-black fk-num text-center">
                <div className="comic-inset p-2.5 rounded-2xl flex flex-col items-center gap-1 text-amber-200">
                  <SaltIcon size={24} />
                  <span>{reward ? `+${formatNum(reward.salt)}` : '蓄能中'}</span>
                </div>
                <div className="comic-inset p-2.5 rounded-2xl flex flex-col items-center gap-1 text-sky-200">
                  <BoxIcon type="plastic" size={26} />
                  <span>{reward ? `塑料盒 +${reward.boxes}` : `还差 ${Math.max(1, 60 - cappedSec)}s`}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClaimIdleChest}
                disabled={!canClaim}
                className={`w-full py-2.5 rounded-xl comic-btn font-black text-sm ${
                  canClaim ? 'comic-btn-gold' : 'comic-btn-slate opacity-65 text-slate-400'
                }`}
              >
                {canClaim ? '一键领菜' : '蓄满 1 分钟可领'}
              </button>

              <div className="pt-2.5 border-t border-[var(--fk-border)] space-y-1.5">
                <div className="flex items-center justify-between text-[0.625rem] font-black fk-num">
                  <span className="text-emerald-300 flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5" /> 免费快速挂机 (2小时)
                  </span>
                  <span className="text-slate-300">今日剩 {quickIdleLeft}/{DAILY_QUICK_IDLE_LIMIT}</span>
                </div>
                <div className="text-[0.625rem] text-slate-300 font-bold fk-num flex items-center gap-1 flex-wrap">
                  <span>立得</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-200">
                    <SaltIcon size={12} />+{formatNum(quick2h.salt)}
                  </span>
                  <span>与 塑料盒 ×{quick2h.boxes}，卡关救急必备</span>
                </div>
                <button
                  type="button"
                  onClick={onTriggerQuickIdle}
                  disabled={quickIdleLeft <= 0}
                  className={`w-full py-2 rounded-xl comic-btn text-xs font-black flex items-center justify-center gap-1.5 ${
                    quickIdleLeft > 0 ? 'comic-btn-emerald' : 'comic-btn-slate opacity-65 text-slate-400'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  {quickIdleLeft > 0 ? `立即快速挂机 (${quickIdleLeft}/${DAILY_QUICK_IDLE_LIMIT})` : '今日免费次数已用完'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================= 弹窗 4：温区地图 & 首通里程碑礼盒 ================= */}
      {showStageMapModal && (
        <div
          onClick={onCloseStageMap}
          className="absolute inset-0 bg-black/70 backdrop-blur-[2px] z-50 flex items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[24.0625rem] max-h-[85%] comic-modal bg-[var(--fk-surface)] rounded-[1.625rem] flex flex-col overflow-hidden animate-comic-pop"
          >
            {/* 顶部标题栏 */}
            <div className="px-3.5 py-2.5 bg-[var(--fk-bar)] border-b-[2.5px] border-[#080d18] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Map className="w-4 h-4 text-sky-300" />
                <span className="font-black text-sm text-amber-200 comic-text-stroke">冰箱温区与首通礼盒</span>
              </div>
              <button
                type="button"
                onClick={onCloseStageMap}
                className="w-7 h-7 rounded-lg comic-btn comic-btn-slate flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 进度概览条 */}
            <div className="px-3.5 py-2 bg-[var(--fk-surface-3)] border-b-2 border-[#080d18] flex items-center justify-between gap-2 shrink-0 tabular-nums">
              <div className="flex items-center gap-2 text-[0.6875rem] font-black">
                <span className="text-amber-300">当前 第{curStage}关</span>
                <span className="text-slate-500">|</span>
                <span className="text-emerald-300">最高 第{maxStage}关</span>
              </div>
              <span className={`text-[0.625rem] font-black px-2 py-0.5 rounded-lg border-2 border-[#080d18] ${
                currentLoop > 1 ? 'bg-fuchsia-600 text-white' : 'bg-sky-700 text-white'
              }`}>
                {currentLoop > 1 ? `无尽第 ${currentLoop} 周目` : '一周目 · 5000关'}
              </span>
            </div>

            {/* 双 Tab 3D 切换 */}
            <div className="grid grid-cols-2 gap-2 p-2.5 bg-[var(--fk-surface-2)] border-b-2 border-[#080d18] shrink-0">
              <button
                type="button"
                onClick={() => setStageMapTab('zones')}
                className={`py-1.5 rounded-xl text-xs font-black flex items-center justify-center gap-1 whitespace-nowrap ${
                  stageMapTab === 'zones' ? 'comic-btn comic-btn-sky' : 'comic-btn comic-btn-slate text-slate-300'
                }`}
              >
                <Map className="w-3.5 h-3.5" /> 5大温区地图
              </button>
              <button
                type="button"
                onClick={() => setStageMapTab('milestones')}
                className={`relative py-1.5 rounded-xl text-xs font-black flex items-center justify-center gap-1 whitespace-nowrap ${
                  stageMapTab === 'milestones' ? 'comic-btn comic-btn-gold' : 'comic-btn comic-btn-slate text-slate-300'
                }`}
              >
                <Gift className="w-3.5 h-3.5" /> 首通礼盒
                {claimableList.length > 0 && (
                  <span className="px-1.5 py-[1px] rounded-full bg-emerald-400 border border-[#080d18] text-[#080d18] text-[0.5625rem] font-black tabular-nums">
                    {claimableList.length}
                  </span>
                )}
              </button>
            </div>

            {/* 内容滚动区 */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[var(--fk-surface)]">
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
                        className={`relative rounded-2xl comic-card overflow-hidden p-2.5 space-y-1.5 ${
                          active ? 'ring-2 ring-amber-400' : !unlocked ? 'opacity-80' : ''
                        }`}
                      >
                        {z.bgImage && (
                          <img
                            src={z.bgImage}
                            alt=""
                            className="absolute inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none"
                          />
                        )}
                        <div className="absolute inset-0 opacity-88 bg-gradient-to-r from-[var(--fk-well)] via-[var(--fk-surface-2)] to-[var(--fk-well)] pointer-events-none" />

                        <div className="relative z-10 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`font-black text-xs comic-text-stroke ${z.accent}`}>
                                温区{z.id + 1} · {z.name}
                              </span>
                              <span className="text-[0.5625rem] font-black text-slate-200 bg-[var(--fk-frame)] border border-[#080d18] px-1.5 py-[1px] rounded-md tabular-nums">
                                第{startStage}~{endStage}关
                              </span>
                            </div>
                            <div className="text-[0.625rem] text-slate-200 font-bold mt-1 flex items-center gap-1">
                              <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                              <span className="truncate">终极霸主：{z.finalBoss || z.boss} (第{endStage}关)</span>
                            </div>
                          </div>

                          <span className={`shrink-0 text-[0.59375rem] font-black px-2 py-0.5 rounded-lg border-2 border-[#080d18] ${
                            conquered
                              ? 'bg-emerald-400 text-[#080d18]'
                              : active
                              ? 'bg-amber-400 text-[#080d18]'
                              : unlocked
                              ? 'bg-sky-500 text-white'
                              : 'bg-slate-800 text-slate-400'
                          }`}>
                            {conquered ? '✓ 已征服' : active ? '⚔️ 攻略中' : unlocked ? '已解锁' : '未解锁'}
                          </span>
                        </div>

                        <div className="relative z-10 space-y-1">
                          <div className="w-full h-2.5 rounded-full bg-[var(--fk-well)] border-2 border-[#080d18] overflow-hidden">
                            <div
                              className={`h-full transition-all ${conquered ? 'bg-emerald-400' : 'bg-gradient-to-r from-sky-400 to-amber-400'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[0.59375rem] font-black text-slate-200 tabular-nums">
                            <span>已通关 {clearedInZone} / {STAGES_PER_ZONE} 关</span>
                            <span>{pct.toFixed(1)}%</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  <div className="p-2.5 rounded-2xl comic-inset text-[0.625rem] text-indigo-200 font-bold text-center leading-relaxed">
                    ✨ 突破第 5000 关【极寒冷冻室】后自动开启 <strong className="text-amber-300">无尽周目</strong>，每 5000 关一轮无限闯关！
                  </div>
                </>
              ) : (
                <>
                  {claimableList.length > 0 && (
                    <button
                      type="button"
                      onClick={onClaimAllStageMilestones}
                      className="w-full py-2.5 rounded-xl comic-btn comic-btn-emerald font-black text-xs flex items-center justify-center gap-1.5"
                    >
                      <Gift className="w-4 h-4" /> 一键领取全部可领礼盒 ({claimableList.length} 份)
                    </button>
                  )}

                  {milestoneList.map((m) => {
                    const isClaimable = m.status === 'claimable';
                    const saltPreview = Math.floor(FORMULAS.getEnemyRewardSalt(Math.max(curStage, m.stage)) * m.saltMult);
                    const remain = Math.max(0, m.stage - clearedStages);
                    const tierBg = m.tier === 'mythic'
                      ? 'bg-[var(--fk-tint-red)]'
                      : m.tier === 'legendary'
                      ? 'bg-[var(--fk-tint-amber)]'
                      : m.tier === 'epic'
                      ? 'bg-[var(--fk-tint-purple)]'
                      : 'bg-[var(--fk-surface-3)]';

                    return (
                      <div key={m.stage} className={`p-2.5 rounded-2xl comic-card-sm space-y-2 ${tierBg}`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-black text-xs text-white comic-text-stroke truncate">{m.label}</div>
                            <div className="text-[0.59375rem] text-slate-300 font-bold mt-0.5 tabular-nums">
                              目标：首次通关第 <span className="text-amber-300 font-black">{m.stage}</span> 关
                            </div>
                          </div>
                          {isClaimable ? (
                            <button
                              type="button"
                              onClick={() => onClaimStageMilestone?.(m.stage)}
                              className="shrink-0 px-3 py-1.5 rounded-xl comic-btn comic-btn-emerald text-[0.65625rem] font-black whitespace-nowrap"
                            >
                              领取礼盒
                            </button>
                          ) : (
                            <span className="shrink-0 px-2.5 py-1 rounded-xl comic-inset text-slate-300 text-[0.625rem] font-black tabular-nums">
                              还差 {remain} 关
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap text-[0.59375rem] font-black tabular-nums">
                          <span className="px-1.5 py-0.5 rounded-lg bg-[var(--fk-frame)] border border-[#080d18] text-amber-200 inline-flex items-center gap-1">
                            <SaltIcon size={12} />+{formatNum(saltPreview)}
                          </span>
                          {m.wraps > 0 && (
                            <span className="px-1.5 py-0.5 rounded-lg bg-[var(--fk-frame)] border border-[#080d18] text-sky-200 inline-flex items-center gap-1">
                              <WrapIcon size={12} />+{m.wraps}
                            </span>
                          )}
                          {m.plastic > 0 && (
                            <span className="px-1.5 py-0.5 rounded-lg bg-[var(--fk-frame)] border border-[#080d18] text-slate-200 inline-flex items-center gap-1">
                              <BoxIcon type="plastic" size={14} />塑料×{m.plastic}
                            </span>
                          )}
                          {m.glass > 0 && (
                            <span className="px-1.5 py-0.5 rounded-lg bg-sky-950 border border-[#080d18] text-sky-200 inline-flex items-center gap-1">
                              <BoxIcon type="glass" size={14} />玻璃×{m.glass}
                            </span>
                          )}
                          {m.vacuum > 0 && (
                            <span className="px-1.5 py-0.5 rounded-lg bg-purple-950 border border-[#080d18] text-fuchsia-200 inline-flex items-center gap-1">
                              <BoxIcon type="vacuum" size={14} />真空×{m.vacuum}
                            </span>
                          )}
                          {m.gold > 0 && (
                            <span className="px-1.5 py-0.5 rounded-lg bg-amber-950 border border-[#080d18] text-amber-200 inline-flex items-center gap-1">
                              <BoxIcon type="gold" size={14} />黄金×{m.gold}
                            </span>
                          )}
                          {m.orangeShards > 0 && (
                            <span className="px-1.5 py-0.5 rounded-lg bg-orange-950 border border-[#080d18] text-orange-200">
                              橙心愿片 +{m.orangeShards}
                            </span>
                          )}
                          {m.redShards > 0 && (
                            <span className="px-1.5 py-0.5 rounded-lg bg-rose-950 border border-[#080d18] text-rose-200">
                              红心愿片 +{m.redShards}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  <div className="text-[0.59375rem] text-center text-slate-400 font-bold pt-1 flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>100 关后每 50 / 100 / 500 / 1000 关持续生成无限首通礼盒</span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= 弹窗 5：存档与音频设置 ================= */}
      {showSettingsModal && (
        <div
          onClick={onCloseSettings}
          className="absolute inset-0 bg-black/70 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs max-h-[88%] overflow-y-auto comic-modal bg-[var(--fk-surface)] rounded-[1.5rem] p-4 space-y-2.5 animate-comic-pop"
          >
            <div className="flex items-center justify-between">
              <span className="font-black text-sm text-amber-200 comic-text-stroke inline-flex items-center gap-1.5">
                <Settings className="w-4 h-4 text-amber-400 shrink-0" />
                <span>存档与设置 (Save v{saveVersion})</span>
              </span>
              <button
                type="button"
                onClick={onCloseSettings}
                className="w-7 h-7 rounded-lg comic-btn comic-btn-slate flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 界面比例、昼夜主题与战斗速度控制区 */}
            <div className="p-2.5 rounded-2xl comic-inset space-y-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[0.65625rem]">
                  <span className="font-bold text-slate-300">界面大小</span>
                  <span className="font-black text-sky-300">
                    {UI_SCALE_PRESETS[uiScale]?.label || '大'} ({Math.round((UI_SCALE_PRESETS[uiScale]?.value || 1.15) * 100)}%)
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {Object.values(UI_SCALE_PRESETS).map((opt) => {
                    const active = uiScale === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeUiScale?.(opt.id)}
                        className={`py-1.5 px-1.5 rounded-xl text-[0.6875rem] font-black ${
                          active ? 'comic-btn comic-btn-sky' : 'comic-btn comic-btn-slate text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[0.65625rem]">
                  <span className="font-bold text-slate-300">界面主题</span>
                  <span className="font-black text-amber-300">
                    {UI_THEME_OPTIONS.find((t) => t.id === uiTheme)?.label || '🌙 黑夜'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {UI_THEME_OPTIONS.map((opt) => {
                    const active = uiTheme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeUiTheme?.(opt.id)}
                        className={`py-1.5 px-1 rounded-xl text-[0.65625rem] font-black whitespace-nowrap ${
                          active ? 'comic-btn comic-btn-gold' : 'comic-btn comic-btn-slate text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[0.65625rem]">
                  <span className="font-bold text-slate-300">战斗速度</span>
                  <span className="font-black text-emerald-300">
                    {speedUnlocked ? `当前 ×${battleSpeed}` : `通关第 ${BATTLE_SPEED_UNLOCK_STAGE} 关解锁`}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeBattleSpeed?.(1)}
                    className={`py-1.5 px-2 rounded-xl text-[0.6875rem] font-black ${
                      battleSpeed === 1 ? 'comic-btn comic-btn-emerald' : 'comic-btn comic-btn-slate text-slate-300'
                    }`}
                  >
                    ▶ ×1 标准
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeBattleSpeed?.(2)}
                    className={`py-1.5 px-2 rounded-xl text-[0.6875rem] font-black flex items-center justify-center gap-1 ${
                      speedUnlocked && battleSpeed === 2
                        ? 'comic-btn comic-btn-gold'
                        : 'comic-btn comic-btn-slate text-slate-400'
                    }`}
                  >
                    {!speedUnlocked && <Lock className="w-3 h-3" />}
                    <span>▶▶ ×2 二倍速</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 音乐、音效与震动反馈独立控制区 */}
            <div className="p-2.5 rounded-2xl comic-inset space-y-2">
              <div className="flex items-center justify-between text-[0.65625rem]">
                <span className="font-bold text-slate-300">当前配乐</span>
                <span className="font-black text-amber-300">🎵 {currentTrackName || '冰箱深夜奇遇'}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={onToggleBgm}
                  className={`py-2 px-1.5 rounded-xl text-[0.6875rem] font-black whitespace-nowrap flex items-center justify-center gap-1 ${
                    bgmEnabled ? 'comic-btn comic-btn-gold' : 'comic-btn comic-btn-slate text-slate-400'
                  }`}
                >
                  <Music className="w-3.5 h-3.5 shrink-0" /> 音乐:{bgmEnabled ? '开' : '关'}
                </button>
                <button
                  type="button"
                  onClick={onToggleSound}
                  className={`py-2 px-1.5 rounded-xl text-[0.6875rem] font-black whitespace-nowrap flex items-center justify-center gap-1 ${
                    soundEnabled ? 'comic-btn comic-btn-sky' : 'comic-btn comic-btn-slate text-slate-400'
                  }`}
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5 shrink-0" /> : <VolumeX className="w-3.5 h-3.5 shrink-0" />} 音效:{soundEnabled ? '开' : '关'}
                </button>
                <button
                  type="button"
                  onClick={onToggleHaptics}
                  className={`py-2 px-1.5 rounded-xl text-[0.6875rem] font-black whitespace-nowrap flex items-center justify-center gap-1 ${
                    hapticsEnabled ? 'comic-btn comic-btn-emerald' : 'comic-btn comic-btn-slate text-slate-400'
                  }`}
                >
                  <Vibrate className="w-3.5 h-3.5 shrink-0" /> 震动:{hapticsEnabled ? '开' : '关'}
                </button>
              </div>
            </div>

            <textarea
              value={importText}
              onChange={(e) => onChangeImportText(e.target.value)}
              placeholder="粘贴 Base64 存档码导入，或点击下方导出..."
              className="w-full h-20 p-2.5 rounded-xl comic-inset text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportSave}
                className="py-2 rounded-xl comic-btn comic-btn-sky text-xs font-black flex items-center justify-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" /> 导出存档
              </button>
              <button
                type="button"
                onClick={onImportSave}
                className="py-2 rounded-xl comic-btn comic-btn-emerald text-xs font-black flex items-center justify-center gap-1"
              >
                <Upload className="w-3.5 h-3.5" /> 导入存档
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenResetConfirm}
              className="w-full py-2 rounded-xl comic-btn comic-btn-crimson text-xs font-black flex items-center justify-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" /> 重置所有进度
            </button>
          </div>
        </div>
      )}

      {/* ================= 弹窗 6：重置二次确认 ================= */}
      {resetConfirm && (
        <div className="absolute inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-xs comic-modal bg-[var(--fk-tint-purple)] rounded-[1.5rem] p-4 space-y-3 text-center animate-comic-pop">
            <div className="w-12 h-12 rounded-2xl bg-rose-600/20 border-2 border-rose-500 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7 text-rose-400" />
            </div>
            <div className="font-black text-white comic-text-stroke">确定要重置所有游戏进度吗？</div>
            <div className="text-[0.6875rem] text-slate-300 font-bold">
              重置后当前存档将被清空，建议先导出 Base64 存档码备份。
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onCancelReset}
                className="py-2 rounded-xl comic-btn comic-btn-slate text-xs font-black"
              >
                取消
              </button>
              <button
                type="button"
                onClick={onConfirmReset}
                className="py-2 rounded-xl comic-btn comic-btn-crimson text-xs font-black"
              >
                确认重置
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
