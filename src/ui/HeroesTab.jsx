import React from 'react';
import { Lock, Sparkles, Star } from 'lucide-react';
import { FACTIONS, HEROES, RARITY_STYLES } from '../data/heroes';
import { FORMULAS, formatNum } from '../core/formulas';
import { defaultEquip } from '../core/saveManager';
import { HeroAvatar } from './Avatars';

export default function HeroesTab({
  save,
  onAutoBestTeam,
  onUpgradeEgg,
  onUpgradeHero,
  onStarUpOrUnlockHero,
  onToggleDeploy,
}) {
  const eggNeedsBt = FORMULAS.needsBreakthrough(save.eggLevel, save.eggBreakthrough);
  const eggCost = eggNeedsBt
    ? FORMULAS.getBreakthroughCost(save.eggLevel)
    : FORMULAS.getUpgradeCost(save.eggLevel);

  return (
    <>
      <div className="flex items-center justify-between">
        <span className="text-xs font-black text-sky-300">已上阵 {save.team.length}/5</span>
        <button
          onClick={onAutoBestTeam}
          className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 active:scale-95 text-[11px] font-black flex items-center gap-1 shadow"
        >
          <Sparkles className="w-3 h-3" /> 一键最优布阵
        </button>
      </div>

      {/* 主角临期鸡蛋 */}
      <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-950/60 to-slate-800/90 border border-amber-500/40 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-11 h-11 rounded-xl bg-slate-900 border-2 border-amber-400 flex items-center justify-center shrink-0">
            <HeroAvatar id="egg" size={38} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-black text-xs text-amber-200">临期鸡蛋 (主角)</span>
              <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 rounded font-bold">Lv.{save.eggLevel}</span>
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">
              点击伤害: <span className="text-amber-400 font-bold">{formatNum(FORMULAS.getEggAtk(save.eggLevel, save.eggBreakthrough))}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onUpgradeEgg(1)}
            className={`px-2 py-1.5 rounded-lg text-[11px] font-black active:scale-95 ${
              eggNeedsBt ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'
            }`}
          >
            <div>{eggNeedsBt ? '突破' : '升级'}</div>
            <div className="text-[9px]">{eggNeedsBt ? `🎞️${eggCost}` : `🧂${formatNum(eggCost)}`}</div>
          </button>
          {!eggNeedsBt && (
            <button onClick={() => onUpgradeEgg(10)} className="px-2 py-2.5 rounded-lg bg-slate-700 text-amber-300 text-[11px] font-black active:scale-95">
              +10
            </button>
          )}
        </div>
      </div>

      {/* 7 名核心食材 */}
      <div className="space-y-2 pb-2">
        {HEROES.map((cfg) => {
          const h = save.heroes[cfg.id] || { unlocked: false, level: 1, stars: 1, shards: 0, breakthrough: 0, equip: defaultEquip() };
          const inTeam = save.team.includes(cfg.id);
          const rStyle = RARITY_STYLES[cfg.rarity];
          const fStyle = FACTIONS[cfg.faction];
          const needBt = h.unlocked && FORMULAS.needsBreakthrough(h.level, h.breakthrough);
          const upCost = needBt ? FORMULAS.getBreakthroughCost(h.level) : FORMULAS.getUpgradeCost(h.level);
          const shardNeed = h.unlocked ? FORMULAS.getStarUpShards(h.stars) : cfg.unlockShards;
          const canShard = h.shards >= shardNeed;

          return (
            <div key={cfg.id} className={`p-2.5 rounded-xl bg-gradient-to-r ${rStyle.bg} border ${h.unlocked ? rStyle.border : 'border-slate-700/80 opacity-85'} space-y-1.5`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`relative w-11 h-11 rounded-xl bg-slate-950/80 border-2 ${rStyle.border} flex items-center justify-center shrink-0`}>
                    <HeroAvatar id={cfg.id} size={38} className={h.unlocked ? '' : 'grayscale opacity-50'} />
                    {!h.unlocked && <Lock className="w-4 h-4 text-slate-300 absolute" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className={`text-[9px] px-1 rounded font-black ${rStyle.badge}`}>{rStyle.label}</span>
                      <span className="font-black text-xs text-white truncate">{cfg.name}</span>
                      {h.unlocked && <span className="text-[10px] text-amber-300 font-bold">Lv.{h.level}</span>}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 text-[10px]">
                      <span className={`px-1 rounded border ${fStyle.bg} ${fStyle.color}`}>{fStyle.name}</span>
                      <span className="text-slate-300">{cfg.role}</span>
                      {h.unlocked && (
                        <span className="text-amber-400 flex items-center"><Star className="w-2.5 h-2.5 fill-amber-400 mr-0.5" />{h.stars}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {h.unlocked ? (
                    <>
                      <button
                        onClick={() => onToggleDeploy(cfg.id)}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-black active:scale-95 ${inTeam ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300 border border-slate-600'}`}
                      >
                        {inTeam ? '下阵' : '上阵'}
                      </button>
                      <button
                        onClick={() => onUpgradeHero(cfg.id, 1)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-black active:scale-95 ${needBt ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'}`}
                      >
                        <div>{needBt ? '突破' : '升级'}</div>
                        <div className="text-[9px]">{needBt ? `🎞️${upCost}` : `🧂${formatNum(upCost)}`}</div>
                      </button>
                      {!needBt && (
                        <button onClick={() => onUpgradeHero(cfg.id, 10)} className="px-1.5 py-2 rounded-lg bg-slate-800 text-amber-300 text-[10px] font-black active:scale-95">
                          +10
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      onClick={() => onStarUpOrUnlockHero(cfg.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-black active:scale-95 ${canShard ? 'bg-emerald-500 text-slate-950 animate-pulse' : 'bg-slate-800 text-slate-400'}`}
                    >
                      解锁 ({h.shards}/{shardNeed})
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-[10px] bg-slate-950/55 px-2 py-1 rounded-lg">
                <span className="text-slate-300 truncate"><strong className={rStyle.text}>【{cfg.ultName}】</strong>{cfg.ultDesc}</span>
                {h.unlocked && (
                  <button
                    onClick={() => onStarUpOrUnlockHero(cfg.id)}
                    className={`shrink-0 px-1.5 py-0.5 rounded font-bold ${canShard ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-400'}`}
                  >
                    升星 {h.shards}/{shardNeed}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
