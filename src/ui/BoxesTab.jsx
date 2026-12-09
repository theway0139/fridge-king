import React, { useState } from 'react';
import { Award, Heart, Sparkles, X } from 'lucide-react';
import { BOXES, BOX_MILESTONES } from '../data/boxes';
import { FACTIONS, HEROES, RARITY_STYLES } from '../data/heroes';
import { normalizeWishlist } from '../core/saveManager';
import { HeroAvatar } from './Avatars';
import { BoxIcon } from './GameIcons';

const BOX_CARD_THEME = {
  plastic: {
    bg: 'bg-gradient-to-r from-[var(--fk-tint-sky)] via-[var(--fk-tint-sky)] to-[var(--fk-surface)]',
    stripe: 'bg-gradient-to-r from-slate-300 to-slate-500',
    badge: 'bg-slate-600 text-white',
    rateColor: 'text-slate-200',
  },
  glass: {
    bg: 'bg-gradient-to-r from-[var(--fk-tint-sky)] via-[var(--fk-tint-sky)] to-[var(--fk-surface)]',
    stripe: 'bg-gradient-to-r from-sky-300 via-cyan-400 to-blue-500',
    badge: 'bg-sky-500 text-[#080d18]',
    rateColor: 'text-sky-200',
  },
  vacuum: {
    bg: 'bg-gradient-to-r from-[var(--fk-tint-purple)] via-[var(--fk-tint-purple)] to-[var(--fk-surface)]',
    stripe: 'bg-gradient-to-r from-fuchsia-400 via-purple-400 to-indigo-400',
    badge: 'bg-fuchsia-500 text-white',
    rateColor: 'text-fuchsia-200',
  },
  gold: {
    bg: 'bg-gradient-to-r from-[var(--fk-tint-amber)] via-[var(--fk-tint-amber)] to-[var(--fk-surface)]',
    stripe: 'bg-gradient-to-r from-yellow-200 via-amber-400 to-orange-500',
    badge: 'bg-amber-400 text-[#080d18]',
    rateColor: 'text-amber-200',
  },
};

export default function BoxesTab({
  save,
  onClaimMilestone,
  onClaimAllMilestones,
  onOpenBoxes,
  onSetWishlist,
  onApplyRecommendedWishlist,
}) {
  const [pickingRarity, setPickingRarity] = useState(null); // null | 'red' | 'orange'
  const wishlist = normalizeWishlist(save.wishlist);

  const redWishHero = wishlist.red ? HEROES.find((h) => h.id === wishlist.red) : null;
  const orangeWishHero = wishlist.orange ? HEROES.find((h) => h.id === wishlist.orange) : null;
  const pickerPool = pickingRarity ? HEROES.filter((h) => h.rarity === pickingRarity) : [];
  const milestonePct = Math.min(100, (save.boxMilestonePts / 500) * 100);
  const claimableCount = BOX_MILESTONES.filter(
    (m) => !save.boxMilestoneClaimed.includes(m.pts) && save.boxMilestonePts >= m.pts
  ).length;
  const hasTotalBoxes = Object.values(save.boxes || {}).reduce((a, b) => a + b, 0) > 0;
  const needsWishlistWarn = (!redWishHero || !orangeWishHero) && hasTotalBoxes;

  return (
    <div className="space-y-3 pb-2">
      {/* 1. 50 / 150 / 300 / 500 开盒积分循环奖励能量条 */}
      <div className="p-3 rounded-2xl comic-card bg-[var(--fk-surface-3)] space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs font-black">
          <span className="text-amber-300 flex items-center gap-1.5 comic-text-stroke">
            <Award className="w-4 h-4 text-amber-400" /> 开盒积分循环奖励
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {claimableCount > 0 && (
              <button
                type="button"
                onClick={onClaimAllMilestones}
                className="px-2 py-0.5 rounded-lg comic-btn comic-btn-gold text-[0.625rem] font-black whitespace-nowrap"
              >
                一键领奖({claimableCount})
              </button>
            )}
            <span className="text-sky-200 px-2 py-0.5 rounded-lg comic-inset text-[0.6875rem] tabular-nums">
              {save.boxMilestonePts} / 500 分
            </span>
          </div>
        </div>

        <div className="w-full h-3.5 bg-[var(--fk-well)] rounded-full overflow-hidden border border-[var(--fk-border)] shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.35)]">
          <div
            className="h-full bg-gradient-to-r from-sky-400 via-amber-400 to-yellow-300 transition-all duration-300 relative"
            style={{ width: `${milestonePct}%` }}
          >
            <div className="absolute inset-x-0 top-0 h-[40%] bg-white/35" />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {BOX_MILESTONES.map((m) => {
            const claimed = save.boxMilestoneClaimed.includes(m.pts);
            const canClaim = !claimed && save.boxMilestonePts >= m.pts;
            return (
              <button
                key={m.pts}
                type="button"
                onClick={() => onClaimMilestone(m)}
                disabled={!canClaim}
                className={`p-1.5 rounded-xl text-center transition ${
                  claimed
                    ? 'comic-inset text-slate-500 opacity-75'
                    : canClaim
                    ? 'comic-btn comic-btn-gold'
                    : 'comic-card-sm bg-[var(--fk-surface)] text-slate-300'
                }`}
              >
                <div className="text-[0.625rem] font-black tabular-nums">{claimed ? '已领' : m.label}</div>
                <div className="text-[0.5625rem] font-bold truncate mt-0.5">{m.rewardText.split(' ')[0]}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. 心愿食材漫画画框（红将 / 橙将各 1 槽） */}
      <div className={`p-3 rounded-2xl comic-card bg-[var(--fk-tint-purple)] space-y-2 ${
        needsWishlistWarn ? 'ring-2 ring-amber-400/80' : ''
      }`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black text-rose-200 flex items-center gap-1.5 comic-text-stroke">
            <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" /> 心愿食材 UP
          </span>
          <span className="text-[0.59375rem] px-2 py-0.5 rounded-lg bg-amber-400/15 border border-amber-400/50 text-amber-200 font-black">
            抽中同品质 50% 必出
          </span>
        </div>

        {needsWishlistWarn && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl comic-inset text-[0.625rem]">
            <span className="text-amber-200 font-bold">开盒前先设心愿，红/橙碎片定向 UP！</span>
            <button
              type="button"
              onClick={onApplyRecommendedWishlist}
              className="shrink-0 px-2.5 py-1 rounded-lg comic-btn comic-btn-gold text-[0.59375rem] font-black inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Sparkles className="w-3 h-3" />
              <span>一键推荐心愿</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          {[
            {
              rarity: 'red',
              label: '红将心愿',
              hero: redWishHero,
              bg: 'from-[var(--fk-tint-red)] to-[var(--fk-surface)]',
              frame: 'border-rose-400',
              tag: 'bg-rose-500 text-white',
            },
            {
              rarity: 'orange',
              label: '橙将心愿',
              hero: orangeWishHero,
              bg: 'from-[var(--fk-tint-amber)] to-[var(--fk-surface)]',
              frame: 'border-amber-400',
              tag: 'bg-amber-400 text-[#080d18]',
            },
          ].map((slot) => {
            const active = pickingRarity === slot.rarity;
            return (
              <button
                key={slot.rarity}
                type="button"
                onClick={() => setPickingRarity((prev) => (prev === slot.rarity ? null : slot.rarity))}
                className={`p-2 rounded-2xl comic-card-sm bg-gradient-to-r ${slot.bg} flex items-center gap-2 text-left active:translate-y-[2px] transition ${
                  active ? 'ring-2 ring-sky-300' : ''
                }`}
              >
                <div className={`w-10 h-10 rounded-xl bg-[var(--fk-well)] border ${slot.frame} flex items-center justify-center shrink-0`}>
                  {slot.hero ? (
                    <HeroAvatar id={slot.hero.id} size={34} />
                  ) : (
                    <span className="text-base font-black text-slate-400">+</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <span className={`inline-block text-[0.53125rem] px-1.5 py-[1px] rounded-md font-black ${slot.tag}`}>
                    {slot.label}
                  </span>
                  <div className="text-[0.6875rem] font-black text-white truncate mt-0.5 comic-text-stroke">
                    {slot.hero ? (slot.hero.shortName || slot.hero.name) : '点击设置'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* 展开心愿池网格 */}
        {pickingRarity && (
          <div className="pt-2 border-t border-[var(--fk-border)] space-y-2 animate-comic-pop">
            <div className="flex items-center justify-between text-[0.625rem]">
              <span className="font-black text-sky-200">
                选择{pickingRarity === 'red' ? '红将' : '橙将'}心愿（再次点击已选可取消）
              </span>
              <button
                type="button"
                onClick={() => setPickingRarity(null)}
                className="w-6 h-6 rounded-lg comic-btn comic-btn-slate flex items-center justify-center"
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
                    className={`p-1.5 rounded-xl comic-card-sm flex flex-col items-center gap-0.5 active:translate-y-[1px] transition ${
                      selected
                        ? 'bg-amber-500/30 ring-2 ring-amber-300'
                        : `bg-[var(--fk-surface)] ${rStyle.border}`
                    }`}
                  >
                    <HeroAvatar id={cfg.id} size={36} />
                    <span className="text-[0.59375rem] font-black text-slate-100 truncate max-w-full">
                      {cfg.shortName || cfg.name}
                    </span>
                    <span className={`text-[0.5rem] font-bold ${fStyle.color}`}>{fStyle.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3. 四档原创 SVG 保鲜盒抽卡展示区 */}
      <div className="space-y-2.5">
        {Object.values(BOXES).map((box) => {
          const qty = save.boxes[box.id] || 0;
          const theme = BOX_CARD_THEME[box.id] || BOX_CARD_THEME.plastic;
          const redRate = Math.round(box.rarityWeights.red * 100);
          const openAllCount = Math.min(qty, 200);
          return (
            <div key={box.id} className={`rounded-2xl comic-card ${theme.bg} overflow-hidden`}>
              <div className={`h-1 ${theme.stripe}`} />
              <div className="p-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative w-14 h-14 rounded-2xl comic-inset flex items-center justify-center shrink-0">
                    <BoxIcon type={box.id} size={48} className={qty > 0 ? 'drop-shadow-[0_3px_4px_rgba(0,0,0,0.65)]' : 'opacity-55 grayscale-[30%]'} />
                    <span className={`absolute -bottom-1 -right-1 text-[0.59375rem] font-black px-1.5 py-[1px] rounded-md border-2 border-[#080d18] tabular-nums shadow-[0_1.5px_0_#080d18] ${
                      qty > 0 ? 'bg-amber-400 text-[#080d18]' : 'bg-slate-800 text-slate-400'
                    }`}>
                      ×{qty}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="font-black text-[0.84375rem] text-white comic-text-stroke flex items-center gap-1.5">
                      <span className="truncate">{box.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap tabular-nums">
                      <span className="text-[0.59375rem] px-1.5 py-[1px] rounded-md bg-[var(--fk-well)] border border-[#080d18] text-sky-200 font-black">
                        +{box.points}积分
                      </span>
                      <span className={`text-[0.59375rem] px-1.5 py-[1px] rounded-md bg-[var(--fk-well)] border border-[#080d18] font-black inline-flex items-center gap-0.5 ${theme.rateColor}`}>
                        <Sparkles className="w-2.5 h-2.5 text-amber-300" />
                        红将率 {redRate}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenBoxes(box.id, qty > 10 ? 10 : 1)}
                    disabled={qty < 1}
                    className="px-2.5 py-2.5 rounded-xl comic-btn comic-btn-slate font-black text-xs whitespace-nowrap"
                  >
                    {qty > 10 ? '十连开' : '开1个'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenBoxes(box.id, Math.max(1, openAllCount))}
                    disabled={qty < 1}
                    className="px-3 py-2.5 rounded-xl comic-btn comic-btn-gold font-black text-xs whitespace-nowrap tabular-nums"
                  >
                    {qty > 1 ? `全开 ×${openAllCount}` : '全开'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
