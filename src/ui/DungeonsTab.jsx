import React from 'react';
import { Ghost, Layers } from 'lucide-react';
import { DAILY_BOSS_TIERS } from '../data/stages';
import { formatNum } from '../core/formulas';

export default function DungeonsTab({
  save,
  battleMode,
  onToggleAutoTower,
  onStartTower,
  onResetDailyTestAttempts,
  onLaunchDailyBoss,
}) {
  return (
    <div className="space-y-3 pb-2">
      {/* 1. 主人的大扫除 (无尽爬塔) */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-fuchsia-950/80 to-slate-800/90 border border-fuchsia-500/50 space-y-2.5 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-fuchsia-300" />
            <div>
              <h3 className="font-black text-sm text-white">主人的大扫除 (无尽爬塔)</h3>
              <p className="text-[11px] text-fuchsia-200/80">每层掉食盐+保鲜膜，每 10 层送真空保鲜盒！</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-fuchsia-600 text-white text-xs font-black">
            第 {save.towerFloor} 层
          </span>
        </div>

        <div className="flex items-center justify-between bg-slate-950/50 px-2.5 py-2 rounded-xl text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-200">
            <input
              type="checkbox"
              checked={save.autoTower}
              onChange={(e) => onToggleAutoTower(e.target.checked)}
              className="accent-fuchsia-500 w-4 h-4"
            />
            自动连爬下一层
          </label>
          <span className="text-[11px] text-amber-300 font-bold">
            下个真空盒: 第 {Math.ceil(save.towerFloor / 10) * 10} 层
          </span>
        </div>

        <button
          onClick={onStartTower}
          disabled={battleMode === 'tower'}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white font-black text-sm active:scale-95 disabled:opacity-50 shadow"
        >
          {battleMode === 'tower' ? '正在挑战大扫除...' : `挑战第 ${save.towerFloor} 层`}
        </button>
      </div>

      {/* 2. 深夜饿死鬼 (每日 Boss 30s DPS 竞速) */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-950/90 to-slate-800/90 border border-indigo-400/50 space-y-2.5 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Ghost className="w-5 h-5 text-indigo-300" />
            <div>
              <h3 className="font-black text-sm text-white">深夜饿死鬼 (每日 Boss)</h3>
              <p className="text-[11px] text-indigo-200/80">30秒极限输出竞速，按总伤害领阶梯大奖！</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-xs font-black">
            次数 {save.dailyBoss.attemptsLeft}/3
          </span>
        </div>

        <div className="flex items-center justify-between bg-slate-950/50 px-2.5 py-2 rounded-xl text-xs">
          <span className="text-slate-300">历史最高伤害: <strong className="text-amber-300">{formatNum(save.dailyBoss.bestDamage)}</strong></span>
          <button
            onClick={onResetDailyTestAttempts}
            className="text-[10px] px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-sky-300 font-bold active:scale-95"
          >
            刷新测试次数
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
          {DAILY_BOSS_TIERS.map((t) => (
            <div key={t.dmg} className="bg-slate-950/50 px-2 py-1 rounded-lg border border-slate-700/80 flex justify-between">
              <span className="text-slate-300">{formatNum(t.dmg)}伤</span>
              <span className="text-amber-300 font-bold">{t.gold > 0 ? '🏆黄金盒' : t.vacuum > 0 ? `📦真空x${t.vacuum}` : `🎞️x${t.wraps}`}</span>
            </div>
          ))}
        </div>

        <button
          onClick={onLaunchDailyBoss}
          disabled={battleMode === 'dailyBoss' || save.dailyBoss.attemptsLeft <= 0}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white font-black text-sm active:scale-95 disabled:opacity-50 shadow"
        >
          {battleMode === 'dailyBoss' ? '正在激战深夜饿死鬼...' : '开始 30秒 挑战'}
        </button>
      </div>
    </div>
  );
}
