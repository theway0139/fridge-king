import React, { useMemo, useState } from 'react';
import { Dices, Lock, RotateCcw, Sparkles, Unlock, Zap } from 'lucide-react';
import { EQUIP_SLOTS, HEROES, RARITY_STYLES } from '../data/heroes';
import { AFFIX_RARITIES, EQUIP_REFINE_UNLOCKS } from '../data/equipment';
import { FORMULAS, formatNum } from '../core/formulas';
import { normalizeFormation } from '../core/saveManager';
import { HeroAvatar } from './Avatars';
import { EquipIcon, SaltIcon, WrapIcon } from './GameIcons';

const EQUIP_MODES = [
  { id: 1, label: '×1' },
  { id: 10, label: '×10' },
  { id: 50, label: '×50' },
  { id: 'max', label: '极限拉满' },
];

const AFFIX_RARITY_MAP = Object.fromEntries(AFFIX_RARITIES.map((r) => [r.id, r]));
const RARITY_RANK = { red: 3, orange: 2, purple: 1 };

export default function EquipTab({
  save,
  collectionBonus,
  bondBonus,
  selectedEquipHero,
  onSelectHero,
  onUpgradeEquipSlot,
  onUpgradeAllEquipEvenly,
  onRebirthEquip,
  onRollEquipAffixes,
  onToggleAffixLock,
}) {
  const [equipMode, setEquipMode] = useState(10);
  const [confirmRebirth, setConfirmRebirth] = useState(false);

  const formation = useMemo(
    () => normalizeFormation(save.formation, save.team, save.heroes),
    [save.formation, save.team, save.heroes]
  );

  const unlockedHeroes = useMemo(() => {
    return HEROES
      .filter((h) => save.heroes[h.id]?.unlocked)
      .sort((a, b) => {
        const aIdx = formation.indexOf(a.id);
        const bIdx = formation.indexOf(b.id);
        const aIn = aIdx >= 0 ? 1 : 0;
        const bIn = bIdx >= 0 ? 1 : 0;
        if (aIn !== bIn) return bIn - aIn;
        if (aIn && bIn) return aIdx - bIdx;

        const lvDiff = (save.heroes[b.id]?.level || 1) - (save.heroes[a.id]?.level || 1);
        if (lvDiff !== 0) return lvDiff;

        return (RARITY_RANK[b.rarity] || 0) - (RARITY_RANK[a.rarity] || 0);
      });
  }, [formation, save.heroes]);

  const activeEquipHeroId = save.heroes[selectedEquipHero]?.unlocked
    ? selectedEquipHero
    : (unlockedHeroes[0]?.id || 'withered_scallion');
  const activeEquipHeroSave = save.heroes[activeEquipHeroId];
  const activeEquipHeroCfg = HEROES.find((h) => h.id === activeEquipHeroId);
  const colBonus = collectionBonus ? collectionBonus.bonus : FORMULAS.getCollectionBonus(save.heroes).bonus;
  const activeBond = bondBonus || FORMULAS.getBondBonuses(save.heroes);
  const activeEquipHeroStats = FORMULAS.getHeroStats(activeEquipHeroId, activeEquipHeroSave, colBonus, activeBond);
  const equipRefund = FORMULAS.calcEquipRebirthRefundDetail(
    activeEquipHeroSave?.equip,
    activeEquipHeroSave?.equipTier
  );
  const hasEquipRefund = equipRefund.salt > 0 || equipRefund.wraps > 0;
  const eqBonus = FORMULAS.getEquipBonus(
    activeEquipHeroSave?.equip,
    activeEquipHeroSave?.level,
    activeEquipHeroSave?.equipTier,
    activeEquipHeroSave?.equipAffixes
  );
  const resonance = eqBonus.resonance;
  const resonancePct = resonance.next
    ? Math.min(100, Math.round((resonance.minLv / Math.max(1, resonance.next.minLv)) * 100))
    : 100;

  const modeLabel = equipMode === 'max' ? '拉满' : `+${equipMode}`;

  return (
    <div className="space-y-2.5 pb-2">
      {/* 1. 顶部横向英雄选择器（已上阵优先并标「阵」徽章 + 可操作绿点） */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-1 px-0.5">
        {unlockedHeroes.map((cfg) => {
          const active = cfg.id === activeEquipHeroId;
          const rStyle = RARITY_STYLES[cfg.rarity];
          const hSave = save.heroes[cfg.id];
          const lv = hSave?.level || 1;
          const inTeam = formation.includes(cfg.id);
          const hasAction = inTeam && EQUIP_SLOTS.some((slot) => {
            const sLv = hSave?.equip?.[slot.id] || 0;
            const sTier = hSave?.equipTier?.[slot.id] || 0;
            const gate = FORMULAS.getEquipAscendGate(sLv, sTier);
            if (gate && (save.wraps || 0) >= gate.wrapCost) return true;
            const unlockedSlots = FORMULAS.getEquipRefineSlotCount(sLv, sTier);
            if (unlockedSlots > 0) {
              const affixes = hSave?.equipAffixes?.[slot.id] || [];
              let empty = false;
              for (let i = 0; i < unlockedSlots; i++) {
                if (!affixes[i]) { empty = true; break; }
              }
              if (empty && (save.wraps || 0) >= FORMULAS.getEquipRefineCost(affixes, unlockedSlots).cost) return true;
            }
            return false;
          });
          return (
            <button
              key={cfg.id}
              type="button"
              onClick={() => {
                onSelectHero(cfg.id);
                setConfirmRebirth(false);
              }}
              className={`relative shrink-0 flex flex-col items-center p-1.5 rounded-2xl transition ${
                active
                  ? 'comic-card-sm bg-gradient-to-b from-amber-500/25 to-[var(--fk-surface-3)] ring-2 ring-amber-400 -translate-y-0.5'
                  : `border border-[var(--fk-border)] bg-[var(--fk-surface-3)] opacity-85 hover:opacity-100 ${rStyle.border}`
              }`}
            >
              {inTeam && (
                <span className="absolute -top-1 -left-1 px-1 py-[0.5px] rounded-md bg-amber-400 text-[#080d18] text-[0.5rem] font-black leading-none shadow-sm">
                  阵
                </span>
              )}
              {hasAction && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-[var(--fk-surface)]" />
              )}
              <HeroAvatar id={cfg.id} size={38} />
              <span className="text-[0.625rem] font-black text-slate-100 mt-0.5 max-w-[3.625rem] truncate">
                {cfg.shortName || cfg.name}
              </span>
              <span className="text-[0.5625rem] font-bold text-amber-300 fk-num leading-none">Lv.{lv}</span>
            </button>
          );
        })}
      </div>

      {/* 2. 强化挡位切换条 */}
      <div className="flex items-center justify-between gap-1.5 comic-inset p-1 rounded-xl">
        <span className="text-[0.625rem] font-black text-slate-300 pl-2 shrink-0">强化挡位</span>
        <div className="flex items-center gap-1">
          {EQUIP_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setEquipMode(m.id)}
              className={`px-2.5 py-1 rounded-lg text-[0.625rem] font-black whitespace-nowrap ${
                equipMode === m.id
                  ? 'comic-btn comic-btn-gold'
                  : 'bg-[var(--fk-surface-3)] border border-[var(--fk-border)] text-slate-300 hover:text-slate-50'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. 选中英雄总览 + 一键平均强化 + 极限主武器 + 装备无损重生 */}
      {activeEquipHeroCfg && activeEquipHeroSave && (
        <>
          <div className="p-3 rounded-2xl comic-card bg-[var(--fk-surface-3)] space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="font-black text-sm text-white flex items-center gap-1.5 comic-text-stroke">
                  <span className="truncate">{activeEquipHeroCfg.name}</span>
                  <span className="text-[0.625rem] px-1.5 py-[1px] rounded-md bg-amber-400 text-[#080d18] font-black shrink-0 fk-num">
                    Lv.{activeEquipHeroSave.level}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[0.65625rem] text-slate-200 mt-1.5 flex-wrap fk-num">
                  <span className="px-1.5 py-0.5 rounded-md bg-[var(--fk-surface-2)] border border-[var(--fk-border)]">
                    攻 <strong className="text-rose-300">{formatNum(activeEquipHeroStats.atk)}</strong>
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[var(--fk-surface-2)] border border-[var(--fk-border)]">
                    血 <strong className="text-emerald-300">{formatNum(activeEquipHeroStats.hp)}</strong>
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[var(--fk-surface-2)] border border-[var(--fk-border)]">
                    防 <strong className="text-sky-300">{formatNum(activeEquipHeroStats.def)}</strong>
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[var(--fk-surface-2)] border border-[var(--fk-border)]">
                    暴 <strong className="text-amber-300">{Math.round(activeEquipHeroStats.crit * 100)}%</strong>
                  </span>
                  {activeEquipHeroStats.startEnergy > 25 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-[var(--fk-surface-2)] border border-[var(--fk-border)]">
                      初怒 <strong className="text-purple-300">{activeEquipHeroStats.startEnergy}</strong>
                    </span>
                  )}
                  {activeEquipHeroStats.dmgReduce > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-[var(--fk-surface-2)] border border-[var(--fk-border)]">
                      减伤 <strong className="text-cyan-300">{Math.round(activeEquipHeroStats.dmgReduce * 100)}%</strong>
                    </span>
                  )}
                </div>
              </div>

              {hasEquipRefund && (
                confirmRebirth ? (
                  <div className="flex items-center gap-1 bg-rose-950 border-2 border-[#080d18] px-2 py-1 rounded-xl shrink-0">
                    <span className="text-[0.59375rem] text-rose-100 font-black inline-flex items-center gap-0.5 tabular-nums">
                      返<SaltIcon size={11} />{formatNum(equipRefund.salt)}
                      {equipRefund.wraps > 0 && (
                        <>+<WrapIcon size={11} />{equipRefund.wraps}</>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onRebirthEquip(activeEquipHeroId);
                        setConfirmRebirth(false);
                      }}
                      className="px-1.5 py-0.5 rounded-md comic-btn comic-btn-crimson text-[0.5625rem] font-black"
                    >
                      确认
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRebirth(false)}
                      className="px-1.5 py-0.5 rounded-md comic-btn comic-btn-slate text-[0.5625rem] font-black"
                    >
                      取消
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmRebirth(true)}
                    className="px-2.5 py-1.5 rounded-xl comic-btn comic-btn-slate text-emerald-300 text-[0.625rem] font-black flex items-center gap-1 shrink-0 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" /> 无损重生
                  </button>
                )
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpgradeAllEquipEvenly(activeEquipHeroId)}
                className="py-2 rounded-xl comic-btn comic-btn-gold font-black text-xs flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5" /> 一键平均强化
              </button>
              <button
                type="button"
                onClick={() => onUpgradeEquipSlot(activeEquipHeroId, 'knife', 'max')}
                className="py-2 rounded-xl comic-btn comic-btn-crimson font-black text-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <EquipIcon slotId="knife" size={16} /> 极限强化武器
              </button>
            </div>
          </div>

          {/* 4. 四件套「厨具共鸣」套装光环条 */}
          <div className={`px-3 py-2 rounded-2xl comic-card-sm space-y-1.5 ${
            resonance.active ? resonance.active.badgeClass : 'bg-[var(--fk-surface)] text-slate-300'
          }`}>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-[0.6875rem] font-black">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {resonance.active ? `厨具共鸣 · ${resonance.active.name}` : '四件套厨具共鸣（未激活）'}
                  </span>
                </div>
                <div className="text-[0.59375rem] font-bold opacity-90 mt-0.5 truncate">
                  {resonance.active ? resonance.active.desc : '四件厨具同时达到 Lv.25 解锁全队攻血加成'}
                </div>
              </div>
              <div className="shrink-0 text-right tabular-nums">
                {resonance.next ? (
                  <div className="text-[0.59375rem] font-black px-2 py-0.5 rounded-lg bg-slate-950/70 border border-[#080d18] text-amber-200">
                    全套 {resonance.minLv}/{resonance.next.minLv}
                  </div>
                ) : (
                  <div className="text-[0.59375rem] font-black px-2 py-0.5 rounded-lg bg-amber-400 text-[#080d18] border border-[#080d18]">
                    神话满鸣
                  </div>
                )}
              </div>
            </div>
            <div className="w-full h-2 bg-[var(--fk-well)] rounded-full border border-[#080d18] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-400 via-amber-400 to-yellow-300 transition-all duration-200"
                style={{ width: `${resonancePct}%` }}
              />
            </div>
          </div>

          {/* 5. 4 件厨具进化与精炼洗炼卡片 */}
          <div className="grid grid-cols-1 gap-2.5">
            {EQUIP_SLOTS.map((slot) => {
              const lv = activeEquipHeroSave.equip?.[slot.id] || 0;
              const tierVal = activeEquipHeroSave.equipTier?.[slot.id] || 0;
              const tierInfo = FORMULAS.getEquipTierInfo(slot.id, lv, tierVal);
              const preview = FORMULAS.previewEquipUpgrade(lv, tierVal, save.salt, save.wraps, equipMode);
              const unlockedSlots = FORMULAS.getEquipRefineSlotCount(lv, tierVal);
              const curAffixes = activeEquipHeroSave.equipAffixes?.[slot.id] || [];
              const refineMeta = FORMULAS.getEquipRefineCost(curAffixes, unlockedSlots);
              const canAffordRefine = refineMeta.canRoll && (save.wraps || 0) >= refineMeta.cost;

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
                  className={`p-2.5 rounded-2xl comic-card bg-[var(--fk-surface-3)] ${tierInfo.glow} space-y-2 transition`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className={`w-13 h-13 rounded-2xl bg-[var(--fk-surface-2)] border-2 ${tierInfo.border} shadow-[0_2.5px_0_#080d18] flex items-center justify-center shrink-0`}>
                        <EquipIcon slotId={slot.id} size={38} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className={`text-[0.5625rem] px-1.5 py-[1px] rounded-md border border-[#080d18] font-black shrink-0 ${tierInfo.badge}`}>
                            {tierInfo.label}
                          </span>
                          <span className="font-black text-xs text-white comic-text-stroke truncate">
                            {tierInfo.displayName}
                          </span>
                          <span className="text-[0.625rem] px-1.5 py-[1px] rounded-md bg-[var(--fk-well)] border border-[#080d18] text-amber-300 font-black shrink-0 tabular-nums">
                            Lv.{lv}
                          </span>
                          {tierInfo.mult > 1 && (
                            <span className="text-[0.5625rem] px-1 py-[1px] rounded-md bg-amber-400/20 border border-amber-400/60 text-amber-200 font-black shrink-0 tabular-nums">
                              ×{tierInfo.mult}
                            </span>
                          )}
                        </div>
                        <div className={`text-[0.6875rem] font-black mt-1 truncate tabular-nums ${slot.color}`}>
                          {slot.statLabel} {statVal}
                        </div>
                        {tierInfo.pendingGate ? (
                          <div className="text-[0.59375rem] font-black text-emerald-300 mt-0.5 truncate">
                            已达品阶门限，进阶进化→【{tierInfo.pendingGate.targetTierName}】
                          </div>
                        ) : tierInfo.nextTier && (
                          <div className="text-[0.59375rem] text-slate-300/80 font-bold mt-0.5 truncate tabular-nums">
                            Lv.{tierInfo.nextTier.minLv} 进化→ {tierInfo.nextTier.label}·{tierInfo.nextTier.names[slot.id]} (×{tierInfo.nextTier.mult})
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onUpgradeEquipSlot(activeEquipHeroId, slot.id, equipMode)}
                      className={`shrink-0 min-w-[4.375rem] px-2.5 py-1.5 rounded-xl text-[0.6875rem] font-black flex flex-col items-center justify-center leading-tight whitespace-nowrap ${
                        preview.needAscend
                          ? (preview.affordable ? 'comic-btn comic-btn-emerald' : 'comic-btn comic-btn-slate opacity-65')
                          : (preview.affordable ? 'comic-btn comic-btn-gold' : 'comic-btn comic-btn-slate opacity-65')
                      }`}
                    >
                      <span>
                        {preview.needAscend
                          ? `进阶${preview.gate.targetTierName.split('·')[0]}`
                          : preview.steps > 0
                          ? `+${preview.steps}`
                          : modeLabel}
                      </span>
                      <span className="text-[0.59375rem] flex items-center gap-0.5 mt-0.5 tabular-nums">
                        {preview.needAscend ? (
                          <>
                            <WrapIcon size={11} />
                            {preview.totalWraps}
                          </>
                        ) : (
                          <>
                            <SaltIcon size={11} />
                            {formatNum(preview.totalSalt)}
                          </>
                        )}
                      </span>
                    </button>
                  </div>

                  {/* 精炼词条洗炼区 */}
                  <div className="pt-2 border-t border-slate-800/90 flex items-center justify-between gap-2 flex-wrap">
                    {unlockedSlots === 0 ? (
                      <span className="text-[0.59375rem] text-slate-300/85 font-bold">
                        ✨ 精炼词条：强化至 <strong className="text-sky-300">Lv.50 精良</strong> 解锁洗炼（可锁定红/橙极品词条）
                      </span>
                    ) : (
                      <>
                        <div className="flex items-center gap-1 flex-wrap flex-1 min-w-0">
                          {EQUIP_REFINE_UNLOCKS.map((u) => {
                            const isUnlocked = u.slotIdx < unlockedSlots;
                            const af = curAffixes[u.slotIdx];
                            if (!isUnlocked) {
                              return (
                                <span
                                  key={u.slotIdx}
                                  className="px-1.5 py-0.5 rounded-lg border border-[#080d18] bg-[var(--fk-frame)] text-slate-500 text-[0.5625rem] font-black"
                                >
                                  🔒 {u.minLv}级
                                </span>
                              );
                            }
                            if (!af) {
                              return (
                                <span
                                  key={u.slotIdx}
                                  className="px-1.5 py-0.5 rounded-lg border border-dashed border-purple-400/60 bg-purple-950/40 text-purple-200 text-[0.5625rem] font-black"
                                >
                                  待洗炼
                                </span>
                              );
                            }
                            const rMeta = AFFIX_RARITY_MAP[af.rarity] || AFFIX_RARITIES[0];
                            return (
                              <button
                                key={u.slotIdx}
                                type="button"
                                onClick={() => onToggleAffixLock?.(activeEquipHeroId, slot.id, u.slotIdx)}
                                title={af.locked ? '点击解锁词条' : '点击锁定词条（洗炼时保留，额外+2保鲜膜）'}
                                className={`px-1.5 py-0.5 rounded-lg border-2 border-[#080d18] text-[0.59375rem] font-black inline-flex items-center gap-0.5 active:translate-y-[1px] transition ${rMeta.pillClass} ${
                                  af.locked ? 'ring-2 ring-amber-300' : ''
                                }`}
                              >
                                <span className="opacity-85">[{rMeta.label}]</span>
                                <span>{FORMULAS.formatAffixText(af)}</span>
                                {af.locked
                                  ? <Lock className="w-2.5 h-2.5 text-amber-300 ml-0.5 shrink-0" />
                                  : <Unlock className="w-2.5 h-2.5 opacity-60 ml-0.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() => onRollEquipAffixes?.(activeEquipHeroId, slot.id)}
                          className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[0.625rem] font-black flex items-center gap-1 whitespace-nowrap ${
                            canAffordRefine
                              ? 'comic-btn comic-btn-purple'
                              : 'comic-btn comic-btn-slate opacity-65'
                          }`}
                        >
                          <Dices className="w-3 h-3" />
                          <span className="inline-flex items-center gap-0.5 tabular-nums">
                            洗炼 <WrapIcon size={11} />{refineMeta.cost}
                          </span>
                        </button>
                      </>
                    )}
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
