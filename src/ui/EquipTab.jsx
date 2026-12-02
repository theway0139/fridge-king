import React, { useState } from 'react';
import { RotateCcw, Sparkles, Zap } from 'lucide-react';
import { EQUIP_SLOTS, HEROES, RARITY_STYLES } from '../data/heroes';
import { FORMULAS, formatNum } from '../core/formulas';
import { HeroAvatar } from './Avatars';

const EQUIP_MODES = [
  { id: 1, label: '×1' },
  { id: 10, label: '×10' },
  { id: 50, label: '×50' },
  { id: 'max', label: '极限拉满' },
];

export default function EquipTab({
  save,
  collectionBonus,
  selectedEquipHero,
  onSelectHero,
  onUpgradeEquipSlot,
  onUpgradeAllEquipEvenly,
  onRebirthEquip,
}) {
  const [equipMode, setEquipMode] = useState(10);
  const [confirmRebirth, setConfirmRebirth] = useState(false);

  const unlockedHeroes = HEROES.filter((h) => save.heroes[h.id]?.unlocked);
  const activeEquipHeroId = save.heroes[selectedEquipHero]?.unlocked
    ? selectedEquipHero
    : (unlockedHeroes[0]?.id || 'withered_scallion');
  const activeEquipHeroSave = save.heroes[activeEquipHeroId];
  const activeEquipHeroCfg = HEROES.find((h) => h.id === activeEquipHeroId);
  const colBonus = collectionBonus ? collectionBonus.bonus : FORMULAS.getCollectionBonus(save.heroes).bonus;
  const activeEquipHeroStats = FORMULAS.getHeroStats(activeEquipHeroId, activeEquipHeroSave, colBonus);
  const equipRefund = FORMULAS.calcEquipRebirthRefundDetail(
    activeEquipHeroSave?.equip,
    activeEquipHeroSave?.equipTier
  );
  const hasEquipRefund = equipRefund.salt > 0 || equipRefund.wraps > 0;
  const eqBonus = FORMULAS.getEquipBonus(
    activeEquipHeroSave?.equip,
    activeEquipHeroSave?.level,
    activeEquipHeroSave?.equipTier
  );
  const resonance = eqBonus.resonance;

  const modeLabel = equipMode === 'max' ? '拉满' : `+${equipMode}`;

  return (
    <div className="space-y-2.5 pb-2">
      {/* 顶部横向英雄选择器 */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {unlockedHeroes.map((cfg) => {
          const active = cfg.id === activeEquipHeroId;
          const rStyle = RARITY_STYLES[cfg.rarity];
          return (
            <button
              key={cfg.id}
              onClick={() => {
                onSelectHero(cfg.id);
                setConfirmRebirth(false);
              }}
              className={`shrink-0 flex flex-col items-center p-1.5 rounded-xl border-2 transition ${
                active ? `${rStyle.border} bg-slate-800 scale-105` : 'border-slate-700 bg-slate-900/60 opacity-70'
              }`}
            >
              <HeroAvatar id={cfg.id} size={36} />
              <span className="text-[10px] font-bold mt-0.5 max-w-[56px] truncate">{cfg.shortName || cfg.name}</span>
            </button>
          );
        })}
      </div>

      {/* 强化挡位切换条 */}
      <div className="flex items-center justify-between gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800">
        <span className="text-[10px] font-bold text-slate-400 pl-1.5 shrink-0">强化挡位</span>
        <div className="flex items-center gap-1">
          {EQUIP_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setEquipMode(m.id)}
              className={`px-2 py-1 rounded-lg text-[10px] font-black transition active:scale-95 ${
                equipMode === m.id
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* 选中英雄面板 + 一键平均强化 + 极限主武器 + 装备无损重生 */}
      {activeEquipHeroCfg && activeEquipHeroSave && (
        <>
          <div className="p-3 rounded-xl bg-slate-800/80 border border-sky-800/50 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-black text-sm text-white flex items-center gap-1.5">
                  <span className="truncate">{activeEquipHeroCfg.name}</span>
                  <span className="text-[10px] text-amber-300 font-bold shrink-0">Lv.{activeEquipHeroSave.level}</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-300 mt-0.5 flex-wrap">
                  <span>攻 <strong className="text-red-300">{formatNum(activeEquipHeroStats.atk)}</strong></span>
                  <span>血 <strong className="text-emerald-300">{formatNum(activeEquipHeroStats.hp)}</strong></span>
                  <span>防 <strong className="text-sky-300">{formatNum(activeEquipHeroStats.def)}</strong></span>
                  <span>暴 <strong className="text-amber-300">{Math.round(activeEquipHeroStats.crit * 100)}%</strong></span>
                  {activeEquipHeroStats.startEnergy > 25 && (
                    <span>初怒 <strong className="text-purple-300">{activeEquipHeroStats.startEnergy}</strong></span>
                  )}
                </div>
              </div>
              {hasEquipRefund && (
                confirmRebirth ? (
                  <div className="flex items-center gap-1 bg-rose-950/90 border border-rose-500/70 px-1.5 py-1 rounded-lg shrink-0">
                    <span className="text-[9px] text-rose-200 font-bold">
                      返🧂{formatNum(equipRefund.salt)}{equipRefund.wraps > 0 ? `+🎞️${equipRefund.wraps}` : ''}
                    </span>
                    <button
                      onClick={() => {
                        onRebirthEquip(activeEquipHeroId);
                        setConfirmRebirth(false);
                      }}
                      className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-black active:scale-95"
                    >
                      确认
                    </button>
                    <button
                      onClick={() => setConfirmRebirth(false)}
                      className="px-1 py-0.5 rounded bg-slate-700 text-slate-200 text-[9px] font-bold"
                    >
                      取消
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmRebirth(true)}
                    className="px-2 py-1 rounded-lg bg-slate-900 border border-emerald-500/40 text-emerald-300 text-[10px] font-black flex items-center gap-1 active:scale-95 shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" /> 无损重生
                  </button>
                )
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => onUpgradeAllEquipEvenly(activeEquipHeroId)}
                className="py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-xs active:scale-95 shadow flex items-center justify-center gap-1"
              >
                <Zap className="w-3.5 h-3.5" /> 一键平均强化
              </button>
              <button
                onClick={() => onUpgradeEquipSlot(activeEquipHeroId, 'knife', 'max')}
                className="py-2 rounded-xl bg-gradient-to-r from-rose-600 to-red-500 text-white font-black text-xs active:scale-95 shadow flex items-center justify-center gap-1"
              >
                🔪 极限强化武器
              </button>
            </div>
          </div>

          {/* 四件套「厨具共鸣」套装光环条 */}
          <div className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 ${
            resonance.active
              ? resonance.active.badgeClass
              : 'bg-slate-950/70 border-slate-800 text-slate-400'
          }`}>
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[11px] font-black">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {resonance.active ? `厨具共鸣 · ${resonance.active.name}` : '四件套厨具共鸣（未激活）'}
                </span>
              </div>
              <div className="text-[9px] font-bold opacity-90 mt-0.5 truncate">
                {resonance.active ? resonance.active.desc : '四件厨具同时达到 Lv.25 解锁全队攻血加成'}
              </div>
            </div>
            <div className="shrink-0 text-right">
              {resonance.next ? (
                <div className="text-[9px] font-black px-1.5 py-0.5 rounded bg-slate-950/60 border border-white/10 text-amber-200">
                  全套 {resonance.minLv}/{resonance.next.minLv}
                </div>
              ) : (
                <div className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-300/60 text-amber-200">
                  神话满鸣
                </div>
              )}
            </div>
          </div>

          {/* 4 件厨具进化卡片 */}
          <div className="grid grid-cols-1 gap-2">
            {EQUIP_SLOTS.map((slot) => {
              const lv = activeEquipHeroSave.equip?.[slot.id] || 0;
              const tierVal = activeEquipHeroSave.equipTier?.[slot.id] || 0;
              const tierInfo = FORMULAS.getEquipTierInfo(slot.id, lv, tierVal);
              const preview = FORMULAS.previewEquipUpgrade(lv, tierVal, save.salt, save.wraps, equipMode);
              const statVal = slot.id === 'knife'
                ? `+${formatNum(eqBonus.atkFlat)} / +${Math.round(eqBonus.atkPct * 100)}%攻`
                : slot.id === 'wrap'
                ? `+${formatNum(eqBonus.hpFlat)} / +${Math.round(eqBonus.hpPct * 100)}%血`
                : slot.id === 'foil'
                ? `+${formatNum(eqBonus.defFlat)} / +${Math.round(eqBonus.defPct * 100)}%防`
                : `+${Math.round(eqBonus.crit * 100)}%暴 / +${Math.round(eqBonus.spd * 100)}%速`;

              return (
                <div
                  key={slot.id}
                  className={`p-2.5 rounded-xl bg-slate-800/75 border ${tierInfo.border} ${tierInfo.glow} flex items-center justify-between gap-2 transition`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-11 h-11 rounded-xl bg-slate-950/85 border ${tierInfo.border} flex items-center justify-center text-2xl shrink-0`}>
                      {slot.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className={`text-[9px] px-1 py-[1px] rounded font-black shrink-0 ${tierInfo.badge}`}>
                          {tierInfo.label}
                        </span>
                        <span className="font-black text-xs text-white truncate">{tierInfo.displayName}</span>
                        <span className="text-[10px] px-1.5 py-[1px] rounded bg-slate-900 text-amber-300 font-bold shrink-0">
                          Lv.{lv}
                        </span>
                        {tierInfo.mult > 1 && (
                          <span className="text-[9px] px-1 py-[1px] rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-black shrink-0">
                            ×{tierInfo.mult}
                          </span>
                        )}
                      </div>
                      <div className={`text-[11px] font-bold mt-0.5 truncate ${slot.color}`}>
                        {slot.statLabel} {statVal}
                      </div>
                      {tierInfo.pendingGate ? (
                        <div className="text-[9px] font-bold text-emerald-300 mt-0.5 truncate">
                          已达品阶门限，进阶后升级至【{tierInfo.pendingGate.targetTierName}】
                        </div>
                      ) : tierInfo.nextTier && (
                        <div className="text-[9px] text-slate-400 mt-0.5 truncate">
                          Lv.{tierInfo.nextTier.minLv} 进化→ {tierInfo.nextTier.label}·{tierInfo.nextTier.names[slot.id]} (×{tierInfo.nextTier.mult})
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onUpgradeEquipSlot(activeEquipHeroId, slot.id, equipMode)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-black active:scale-95 transition ${
                        preview.needAscend
                          ? (preview.affordable
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 animate-pulse shadow'
                            : 'bg-slate-900 text-slate-400 border border-slate-700')
                          : (preview.affordable
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-900 text-slate-400 border border-slate-700')
                      }`}
                    >
                      <div>
                        {preview.needAscend
                          ? `进阶${preview.gate.targetTierName.split('·')[0]}`
                          : preview.steps > 0
                          ? `+${preview.steps}`
                          : modeLabel}
                      </div>
                      <div className="text-[9px]">
                        {preview.needAscend ? `🎞️${preview.totalWraps}` : `🧂${formatNum(preview.totalSalt)}`}
                      </div>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
