import React from 'react';
import { EQUIP_SLOTS, HEROES, RARITY_STYLES } from '../data/heroes';
import { FORMULAS, formatNum } from '../core/formulas';
import { HeroAvatar } from './Avatars';

export default function EquipTab({
  save,
  selectedEquipHero,
  onSelectHero,
  onUpgradeEquipSlot,
  onUpgradeAllEquipEvenly,
}) {
  const unlockedHeroes = HEROES.filter((h) => save.heroes[h.id]?.unlocked);
  const activeEquipHeroId = save.heroes[selectedEquipHero]?.unlocked
    ? selectedEquipHero
    : (unlockedHeroes[0]?.id || 'withered_scallion');
  const activeEquipHeroSave = save.heroes[activeEquipHeroId];
  const activeEquipHeroCfg = HEROES.find((h) => h.id === activeEquipHeroId);
  const activeEquipHeroStats = FORMULAS.getHeroStats(activeEquipHeroId, activeEquipHeroSave);

  return (
    <div className="space-y-3 pb-2">
      {/* 顶部横向英雄选择器 */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {unlockedHeroes.map((cfg) => {
          const active = cfg.id === activeEquipHeroId;
          const rStyle = RARITY_STYLES[cfg.rarity];
          return (
            <button
              key={cfg.id}
              onClick={() => onSelectHero(cfg.id)}
              className={`shrink-0 flex flex-col items-center p-1.5 rounded-xl border-2 transition ${
                active ? `${rStyle.border} bg-slate-800 scale-105` : 'border-slate-700 bg-slate-900/60 opacity-70'
              }`}
            >
              <HeroAvatar id={cfg.id} size={36} />
              <span className="text-[10px] font-bold mt-0.5 max-w-[56px] truncate">{cfg.name}</span>
            </button>
          );
        })}
      </div>

      {/* 选中英雄面板 + 一键强化 */}
      {activeEquipHeroCfg && activeEquipHeroSave && (
        <>
          <div className="p-3 rounded-xl bg-slate-800/80 border border-sky-800/50 flex items-center justify-between gap-2">
            <div>
              <div className="font-black text-sm text-white">{activeEquipHeroCfg.name}</div>
              <div className="flex items-center gap-2.5 text-[11px] text-slate-300 mt-1">
                <span>攻 <strong className="text-red-300">{formatNum(activeEquipHeroStats.atk)}</strong></span>
                <span>血 <strong className="text-emerald-300">{formatNum(activeEquipHeroStats.hp)}</strong></span>
                <span>防 <strong className="text-sky-300">{formatNum(activeEquipHeroStats.def)}</strong></span>
                <span>暴 <strong className="text-amber-300">{Math.round(activeEquipHeroStats.crit * 100)}%</strong></span>
              </div>
            </div>
            <button
              onClick={() => onUpgradeAllEquipEvenly(activeEquipHeroId)}
              className="px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-xs active:scale-95 shadow-lg shrink-0"
            >
              ⚡ 一键强化
            </button>
          </div>

          {/* 4 件装备卡片 */}
          <div className="grid grid-cols-1 gap-2">
            {EQUIP_SLOTS.map((slot) => {
              const lv = activeEquipHeroSave.equip?.[slot.id] || 0;
              const cost = FORMULAS.getEquipCost(lv);
              const eqBonus = FORMULAS.getEquipBonus(activeEquipHeroSave.equip);
              const statVal = slot.id === 'knife' ? `+${formatNum(eqBonus.atk)}`
                : slot.id === 'wrap' ? `+${formatNum(eqBonus.hp)}`
                : slot.id === 'foil' ? `+${formatNum(eqBonus.def)}`
                : `+${Math.round(eqBonus.crit * 100)}%暴 / +${Math.round(eqBonus.spd * 100)}%速`;

              return (
                <div key={slot.id} className={`p-2.5 rounded-xl bg-slate-800/70 border ${slot.border} flex items-center justify-between gap-2`}>
                  <div className="flex items-center gap-2.5">
                    <div className="w-11 h-11 rounded-xl bg-slate-950/80 border border-slate-700 flex items-center justify-center text-2xl">
                      {slot.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-sm text-white">{slot.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-amber-300 font-bold">Lv.{lv}</span>
                      </div>
                      <div className={`text-xs font-bold mt-0.5 ${slot.color}`}>
                        {slot.statLabel} {statVal}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onUpgradeEquipSlot(activeEquipHeroId, slot.id, 1)}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black active:scale-95"
                    >
                      <div>+1</div>
                      <div className="text-[9px]">🧂{formatNum(cost)}</div>
                    </button>
                    <button
                      onClick={() => onUpgradeEquipSlot(activeEquipHeroId, slot.id, 10)}
                      className="px-2 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-amber-300 text-xs font-black active:scale-95"
                    >
                      +10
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
