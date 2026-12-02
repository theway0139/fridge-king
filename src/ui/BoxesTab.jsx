import React, { useState } from 'react';
import { Award, Heart, X } from 'lucide-react';
import { BOXES, BOX_MILESTONES } from '../data/boxes';
import { FACTIONS, HEROES, RARITY_STYLES } from '../data/heroes';
import { normalizeWishlist } from '../core/saveManager';
import { HeroAvatar } from './Avatars';

export default function BoxesTab({ save, onClaimMilestone, onOpenBoxes, onSetWishlist }) {
  const [pickingRarity, setPickingRarity] = useState(null); // null | 'red' | 'orange'
  const wishlist = normalizeWishlist(save.wishlist);

  const redWishHero = wishlist.red ? HEROES.find((h) => h.id === wishlist.red) : null;
  const orangeWishHero = wishlist.orange ? HEROES.find((h) => h.id === wishlist.orange) : null;
  const pickerPool = pickingRarity ? HEROES.filter((h) => h.rarity === pickingRarity) : [];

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

      {/* 心愿食材选择条（红将 / 橙将各 1 槽，命中对应稀有度时 50% 概率必出） */}
      <div className="p-2.5 rounded-xl bg-slate-800/90 border border-rose-500/40 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black text-rose-200 flex items-center gap-1">
            <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" /> 心愿食材
          </span>
          <span className="text-[10px] text-amber-300 font-bold">抽中同品质时 50% 必出</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { rarity: 'red', label: '红将心愿', hero: redWishHero, border: 'border-red-500/70', bg: 'from-red-950/80 to-slate-900/90', tag: 'bg-red-600 text-white' },
            { rarity: 'orange', label: '橙将心愿', hero: orangeWishHero, border: 'border-amber-400/70', bg: 'from-amber-950/70 to-slate-900/90', tag: 'bg-amber-500 text-slate-950' },
          ].map((slot) => {
            const active = pickingRarity === slot.rarity;
            return (
              <button
                key={slot.rarity}
                type="button"
                onClick={() => setPickingRarity((prev) => (prev === slot.rarity ? null : slot.rarity))}
                className={`p-2 rounded-xl bg-gradient-to-r ${slot.bg} border ${
                  active ? 'border-sky-300 ring-2 ring-sky-400/50' : slot.border
                } flex items-center gap-2 text-left active:scale-95 transition`}
              >
                <div className="w-9 h-9 rounded-lg bg-slate-950/80 border border-white/15 flex items-center justify-center shrink-0">
                  {slot.hero ? (
                    <HeroAvatar id={slot.hero.id} size={32} />
                  ) : (
                    <span className="text-base text-slate-400">+</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className={`text-[8px] px-1 rounded font-black ${slot.tag}`}>{slot.label}</span>
                  </div>
                  <div className="text-[11px] font-black text-white truncate mt-0.5">
                    {slot.hero ? (slot.hero.shortName || slot.hero.name) : '点击设置'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* 展开心愿池网格 */}
        {pickingRarity && (
          <div className="pt-1.5 border-t border-slate-700/80 space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold text-sky-200">
                选择{pickingRarity === 'red' ? '红将' : '橙将'}心愿（再次点击已选可取消）
              </span>
              <button
                type="button"
                onClick={() => setPickingRarity(null)}
                className="p-0.5 rounded bg-slate-700 text-slate-300"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {pickerPool.map((cfg) => {
                const selected = wishlist[pickingRarity] === cfg.id;
                const rStyle = RARITY_STYLES[cfg.rarity];
                const fStyle = FACTIONS[cfg.faction];
                return (
                  <button
                    key={cfg.id}
                    type="button"
                    onClick={() => {
                      onSetWishlist?.(pickingRarity, cfg.id);
                      setPickingRarity(null);
                    }}
                    className={`p-1.5 rounded-xl border flex flex-col items-center gap-0.5 active:scale-95 transition ${
                      selected
                        ? 'bg-amber-500/25 border-amber-300 ring-1 ring-amber-300'
                        : `bg-slate-900/90 ${rStyle.border} opacity-90 hover:opacity-100`
                    }`}
                  >
                    <HeroAvatar id={cfg.id} size={34} />
                    <span className="text-[9px] font-black text-white truncate max-w-full">
                      {cfg.shortName || cfg.name}
                    </span>
                    <span className={`text-[8px] ${fStyle.color}`}>{fStyle.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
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
