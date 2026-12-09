import React, { useEffect, useState } from 'react';
import { Clock, Ghost, Layers, Trophy } from 'lucide-react';
import { DAILY_BOSS_TIERS, DUNGEON_BG_IMAGES } from '../data/stages';
import { formatNum } from '../core/formulas';
import { BoxIcon, WrapIcon } from './GameIcons';

const formatTimeUntilMidnight = () => {
  const now = new Date();
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  const diffMin = Math.max(1, Math.floor((next.getTime() - now.getTime()) / 60000));
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  return `每日 00:00 重置 · 剩 ${h}时${m}分`;
};

export default function DungeonsTab({
  save,
  battleMode,
  onToggleAutoTower,
  onStartTower,
  onLaunchDailyBoss,
}) {
  const nextVacuumFloor = Math.ceil(save.towerFloor / 10) * 10;
  const [resetCountdown, setResetCountdown] = useState(formatTimeUntilMidnight);

  useEffect(() => {
    const timer = setInterval(() => {
      setResetCountdown(formatTimeUntilMidnight());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-3 pb-2">
      {/* 1. 主人的大扫除（无尽爬塔漫画海报卡） */}
      <div className="relative rounded-2xl comic-card overflow-hidden bg-[var(--fk-tint-purple)]">
        <img
          src={DUNGEON_BG_IMAGES.tower}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
        />
        <div className="absolute inset-0 opacity-88 bg-gradient-to-b from-[var(--fk-tint-purple)] via-[var(--fk-tint-sky)] to-[var(--fk-well)] pointer-events-none" />

        <div className="relative z-10 p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-fuchsia-600/90 border-2 border-[#080d18] shadow-[0_2.5px_0_#080d18] flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5 text-white" strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <h3 className="font-black text-sm text-white comic-text-stroke truncate">
                  主人的大扫除 · 无尽爬塔
                </h3>
                <p className="text-[0.65625rem] text-fuchsia-200 font-bold mt-0.5">
                  每层掉食盐与保鲜膜，每 10 层必送真空盒！
                </p>
              </div>
            </div>
            <span className="shrink-0 px-2.5 py-1 rounded-xl bg-fuchsia-500 border-2 border-[#080d18] shadow-[0_2px_0_#080d18] text-white text-[0.6875rem] font-black tabular-nums">
              第 {save.towerFloor} 层
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 comic-inset px-3 py-2 rounded-xl text-xs">
            <label className="flex items-center gap-2 cursor-pointer font-black text-slate-100 text-[0.6875rem]">
              <input
                type="checkbox"
                checked={save.autoTower}
                onChange={(e) => onToggleAutoTower(e.target.checked)}
                className="accent-fuchsia-500 w-4 h-4 rounded"
              />
              自动连爬下一层
            </label>
            <span className="text-[0.65625rem] text-amber-300 font-black flex items-center gap-1 tabular-nums shrink-0">
              <BoxIcon type="vacuum" size={18} />
              第 {nextVacuumFloor} 层送真空盒
            </span>
          </div>

          <button
            type="button"
            onClick={onStartTower}
            disabled={battleMode === 'tower'}
            className="w-full py-2.5 rounded-xl comic-btn comic-btn-purple font-black text-sm tracking-wide"
          >
            {battleMode === 'tower' ? '正在激战大扫除中...' : `立即挑战第 ${save.towerFloor} 层`}
          </button>
        </div>
      </div>

      {/* 2. 深夜饿死鬼（每日 Boss 30s DPS 竞速海报卡） */}
      <div className="relative rounded-2xl comic-card overflow-hidden bg-[var(--fk-tint-sky)]">
        <img
          src={DUNGEON_BG_IMAGES.dailyBoss}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
        />
        <div className="absolute inset-0 opacity-88 bg-gradient-to-b from-[var(--fk-tint-sky)] via-[var(--fk-tint-sky)] to-[var(--fk-well)] pointer-events-none" />

        <div className="relative z-10 p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-sky-600/90 border-2 border-[#080d18] shadow-[0_2.5px_0_#080d18] flex items-center justify-center shrink-0">
                <Ghost className="w-5 h-5 text-white" strokeWidth={2.5} />
              </div>
              <div className="min-w-0">
                <h3 className="font-black text-sm text-white comic-text-stroke truncate">
                  深夜饿死鬼 · 每日 Boss
                </h3>
                <p className="text-[0.65625rem] text-sky-200 font-bold mt-0.5">
                  30 秒极限输出竞速，按总伤害领阶梯大奖！
                </p>
              </div>
            </div>
            <span className={`shrink-0 px-2.5 py-1 rounded-xl border-2 border-[#080d18] shadow-[0_2px_0_#080d18] text-[0.6875rem] font-black tabular-nums ${
              save.dailyBoss.attemptsLeft > 0 ? 'bg-emerald-400 text-[#080d18]' : 'bg-slate-700 text-slate-300'
            }`}>
              次数 {save.dailyBoss.attemptsLeft}/3
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 comic-inset px-3 py-2 rounded-xl text-xs">
            <span className="text-slate-200 font-bold flex items-center gap-1 tabular-nums text-[0.6875rem]">
              <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              历史最高 <strong className="text-amber-300 font-black">{formatNum(save.dailyBoss.bestDamage)}</strong>
            </span>
            <span className="text-[0.625rem] px-2 py-0.5 rounded-lg bg-[var(--fk-surface-2)] border border-[#080d18] text-sky-200 font-black inline-flex items-center gap-1 whitespace-nowrap tabular-nums">
              <Clock className="w-3 h-3 text-sky-300 shrink-0" />
              {resetCountdown}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[0.65625rem]">
            {DAILY_BOSS_TIERS.map((t) => {
              const reached = (save.dailyBoss.bestDamage || 0) >= t.dmg;
              return (
                <div
                  key={t.dmg}
                  className={`px-2.5 py-1.5 rounded-xl border-2 border-[#080d18] flex items-center justify-between gap-1 tabular-nums ${
                    reached ? 'bg-amber-500/20 text-amber-100' : 'bg-[var(--fk-surface-2)] text-slate-200'
                  }`}
                >
                  <span className="font-bold">{formatNum(t.dmg)}伤</span>
                  <span className="text-amber-300 font-black inline-flex items-center gap-1 shrink-0">
                    {t.gold > 0 ? (
                      <>
                        <BoxIcon type="gold" size={16} /> 黄金盒
                      </>
                    ) : t.vacuum > 0 ? (
                      <>
                        <BoxIcon type="vacuum" size={16} /> 真空×{t.vacuum}
                      </>
                    ) : (
                      <>
                        <WrapIcon size={13} /> ×{t.wraps}
                      </>
                    )}
                  </span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onLaunchDailyBoss}
            disabled={battleMode === 'dailyBoss' || save.dailyBoss.attemptsLeft <= 0}
            className="w-full py-2.5 rounded-xl comic-btn comic-btn-sky font-black text-sm tracking-wide"
          >
            {battleMode === 'dailyBoss'
              ? '正在激战深夜饿死鬼...'
              : save.dailyBoss.attemptsLeft > 0
              ? '开始 30 秒极限挑战'
              : '今日挑战次数已用完'}
          </button>
        </div>
      </div>
    </div>
  );
}
