import React from 'react';
import { Award } from 'lucide-react';
import { BOXES, BOX_MILESTONES } from '../data/boxes';

export default function BoxesTab({ save, onClaimMilestone, onOpenBoxes }) {
  return (
    <div className="space-y-3 pb-2">
      {/* 50 / 150 / 300 / 500 积分循环进度条 */}
      <div className="p-3 rounded-xl bg-slate-800/90 border border-sky-800/60 space-y-2.5">
        <div className="flex items-center justify-between text-xs font-black">
          <span className="text-amber-300 flex items-center gap-1"><Award className="w-4 h-4" /> 开盒积分循环奖励</span>
          <span className="text-sky-300">{save.boxMilestonePts} / 500 分</span>
        </div>
        <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-700">
          <div
            className="h-full bg-gradient-to-r from-sky-400 via-amber-400 to-yellow-300 transition-all duration-300"
            style={{ width: `${Math.min(100, (save.boxMilestonePts / 500) * 100)}%` }}
          />
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {BOX_MILESTONES.map((m) => {
            const claimed = save.boxMilestoneClaimed.includes(m.pts);
            const canClaim = !claimed && save.boxMilestonePts >= m.pts;
            return (
              <button
                key={m.pts}
                onClick={() => onClaimMilestone(m)}
                disabled={!canClaim}
                className={`p-1.5 rounded-lg border text-center transition ${
                  claimed
                    ? 'bg-slate-900/60 border-slate-700 text-slate-500'
                    : canClaim
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200 animate-pulse active:scale-95'
                    : 'bg-slate-900/80 border-slate-700 text-slate-400'
                }`}
              >
                <div className="text-[10px] font-black">{claimed ? '已领' : m.label}</div>
                <div className="text-[9px] truncate mt-0.5">{m.rewardText.split(' ')[0]}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 种保鲜盒 */}
      <div className="space-y-2">
        {Object.values(BOXES).map((box) => {
          const qty = save.boxes[box.id] || 0;
          return (
            <div key={box.id} className={`p-3 rounded-xl bg-gradient-to-r ${box.color} border ${box.border} flex items-center justify-between shadow`}>
              <div className="flex items-center gap-2.5">
                <div className="w-11 h-11 rounded-xl bg-slate-950/40 flex items-center justify-center text-2xl border border-white/20">📦</div>
                <div>
                  <div className="font-black text-sm text-white flex items-center gap-1.5">
                    <span>{box.name}</span>
                    <span className="text-xs px-1.5 py-0.5 rounded bg-slate-950/60 text-amber-300">x{qty}</span>
                  </div>
                  <div className="text-[10px] text-white/85 mt-0.5">
                    +{box.points}积分 · 红将率 {Math.round(box.rarityWeights.red * 100)}%
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button onClick={() => onOpenBoxes(box.id, 1)} disabled={qty < 1} className="px-2.5 py-2 rounded-lg bg-white text-slate-950 font-black text-xs active:scale-95 disabled:opacity-40">
                  开1个
                </button>
                <button onClick={() => onOpenBoxes(box.id, 10)} disabled={qty < 1} className="px-2.5 py-2 rounded-lg bg-amber-300 text-slate-950 font-black text-xs active:scale-95 disabled:opacity-40">
                  {qty > 10 ? '十连' : '全开'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
