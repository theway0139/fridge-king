import React from 'react';
import { ArrowLeft, Clock, Crown, Flame } from 'lucide-react';
import { HEROES, RARITY_STYLES } from '../data/heroes';
import { formatNum } from '../core/formulas';
import { HeroAvatar, EnemyAvatar } from './Avatars';

export default function BattleArena({
  battleMode,
  stageInfo,
  save,
  battleUI,
  platterBonus,
  floaters,
  onStageTap,
  onReturnMain,
  onRetryBoss,
  onActivateMicrowave,
}) {
  const hpPct = battleMode === 'dailyBoss'
    ? 100
    : Math.max(0, Math.min(100, (battleUI.enemyHp / battleUI.enemyMaxHp) * 100));

  return (
    <section
      onClick={onStageTap}
      className={`relative h-[39%] shrink-0 bg-gradient-to-b ${
        battleMode === 'dailyBoss'
          ? 'from-indigo-950 via-purple-950 to-slate-950'
          : battleMode === 'tower'
          ? 'from-fuchsia-950 via-slate-900 to-slate-950'
          : stageInfo.zone.bg
      } flex flex-col justify-between p-2.5 cursor-pointer overflow-hidden select-none ${battleUI.screenShake ? 'animate-arena-shake' : ''}`}
    >
      {/* 微波炉加热暖橙色边框光效 */}
      {battleUI.microwaveActive > 0 && (
        <div className="absolute inset-0 bg-orange-500/20 border-4 border-orange-400/80 pointer-events-none animate-pulse z-10" />
      )}

      {/* 顶部光环 & 模式横幅 */}
      <div className="flex items-center justify-between gap-1 z-20 pointer-events-none">
        <div className={`text-[10px] px-2 py-0.5 rounded-full border font-bold truncate ${
          platterBonus.active ? 'bg-amber-500/20 border-amber-400/60 text-amber-200' : 'bg-slate-950/60 border-slate-700 text-slate-400'
        }`}>
          🍱 {platterBonus.label}
        </div>

        {battleMode !== 'main' ? (
          <button
            onClick={(e) => { e.stopPropagation(); onReturnMain(); }}
            className="pointer-events-auto px-2 py-0.5 rounded-full bg-slate-900/90 border border-sky-400/60 text-sky-200 text-[10px] font-black flex items-center gap-1 active:scale-95"
          >
            <ArrowLeft className="w-3 h-3" /> 返回主线
          </button>
        ) : save.bossFailed && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRetryBoss();
            }}
            className="pointer-events-auto px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black shadow flex items-center gap-1 animate-bounce"
          >
            <Crown className="w-3 h-3" /> 挑战 Boss
          </button>
        )}
      </div>

      {/* 敌人区域 */}
      <div className="flex flex-col items-center justify-center my-auto z-20 relative">
        {/* 计时器 / 模式标题 */}
        {(battleMode !== 'main' || (stageInfo.isBoss && !save.bossFailed)) && (
          <div className="mb-1 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-950/90 border border-red-500/80 text-red-200 text-[11px] font-black">
            <Clock className="w-3 h-3" />
            <span>
              {battleMode === 'dailyBoss'
                ? `深夜饿死鬼 · ${battleUI.timer.toFixed(1)}s`
                : battleMode === 'tower'
                ? `大扫除 第${save.towerFloor}层 · ${battleUI.timer.toFixed(1)}s`
                : `BOSS 倒计时 ${battleUI.timer.toFixed(1)}s`}
            </span>
          </div>
        )}

        {/* 敌人名称 + Debuff */}
        <div className="flex items-center gap-1 mb-1">
          <span className="text-xs font-black text-white drop-shadow">
            {battleMode === 'dailyBoss'
              ? '👻 深夜饿死鬼 (累计伤害模式)'
              : battleMode === 'tower'
              ? `🧹 过期杂物 第${save.towerFloor}层`
              : `${stageInfo.isBoss ? '👑 ' : ''}${stageInfo.name}`}
          </span>
          {battleUI.debuffs.burn > 0 && <span className="text-[9px] bg-red-600 px-1 rounded">🔥</span>}
          {battleUI.debuffs.poison > 0 && <span className="text-[9px] bg-lime-600 px-1 rounded">☠️</span>}
          {battleUI.debuffs.defDown > 0 && <span className="text-[9px] bg-sky-600 px-1 rounded">💧</span>}
          {battleUI.debuffs.stun > 0 && <span className="text-[9px] bg-purple-600 px-1 rounded">💫</span>}
        </div>

        {/* 血条或累计伤害条 */}
        {battleMode === 'dailyBoss' ? (
          <div className="px-3 py-1 rounded-full bg-purple-950/90 border border-purple-400 text-amber-300 text-xs font-black mb-1.5">
            累计伤害: {formatNum(battleUI.dailyDamage)}
          </div>
        ) : (
          <div className="w-52 h-3.5 bg-slate-950/90 rounded-full border border-slate-700 overflow-hidden relative mb-1.5">
            <div
              className="h-full bg-gradient-to-r from-rose-600 to-amber-500 transition-all duration-100"
              style={{ width: `${hpPct}%` }}
            />
            <span className="absolute inset-0 flex items-center justify-center text-[9px] font-black text-white drop-shadow">
              {formatNum(battleUI.enemyHp)} / {formatNum(battleUI.enemyMaxHp)}
            </span>
          </div>
        )}

        {/* 敌人形象 */}
        <div className={`transition-transform ${battleUI.enemyHit ? 'animate-hit' : ''}`}>
          <EnemyAvatar
            mode={battleMode}
            zoneIdx={battleMode === 'tower' ? save.towerFloor : stageInfo.zoneIdx}
            isBoss={battleMode === 'dailyBoss' || stageInfo.isBoss || (battleMode === 'tower' && save.towerFloor % 10 === 0)}
            size={battleMode === 'dailyBoss' ? 86 : 70}
          />
        </div>

        {/* 飘字层 */}
        <div className="absolute inset-0 pointer-events-none overflow-visible">
          {floaters.map((f) => (
            <div
              key={f.id}
              style={{ left: `${f.x}%`, top: `${f.y}%` }}
              className={`absolute font-black whitespace-nowrap drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)] ${
                f.type === 'ult'
                  ? 'animate-float-ult text-xs text-amber-300 bg-slate-950/85 px-2 py-0.5 rounded-full border border-amber-400/60'
                  : f.type === 'crit'
                  ? 'animate-float text-base text-amber-300'
                  : f.type === 'poison' || f.type === 'heal'
                  ? 'animate-float text-xs text-emerald-400'
                  : f.type === 'dot'
                  ? 'animate-float text-xs text-orange-400'
                  : f.type === 'box'
                  ? 'animate-float text-xs text-sky-300'
                  : 'animate-float text-xs text-white'
              }`}
            >
              {f.text}
            </div>
          ))}
        </div>
      </div>

      {/* 底部我方小队 + 主角鸡蛋 + 微波炉按钮 */}
      <div className="flex items-end justify-between gap-1.5 z-20">
        <div className="flex flex-col items-center">
          <div className={`transition-transform duration-100 ${battleUI.eggBounce ? '-translate-y-4 scale-110' : ''}`}>
            <HeroAvatar id="egg" size={42} />
          </div>
          <span className="text-[9px] font-bold bg-amber-500/20 text-amber-200 px-1 rounded border border-amber-400/40">
            狂点砸蛋
          </span>
        </div>

        <div className="flex items-center gap-1 flex-1 justify-center">
          {save.team.map((hid) => {
            const cfg = HEROES.find((h) => h.id === hid);
            const st = battleUI.heroStates[hid] || { hp: 100, maxHp: 100, energy: 0, alive: true, berserked: false };
            const rStyle = RARITY_STYLES[cfg.rarity];
            const isLunging = battleUI.lungingHero === hid;
            return (
              <div key={hid} className={`flex flex-col items-center transition-transform duration-100 ${isLunging ? '-translate-y-2.5' : ''} ${!st.alive ? 'opacity-35 grayscale' : ''}`}>
                <div className={`relative w-9 h-9 rounded-lg border-2 ${st.berserked ? 'border-orange-400 shadow-orange-500/60 shadow-md' : rStyle.border} bg-slate-900/90 flex items-center justify-center overflow-hidden`}>
                  <HeroAvatar id={hid} size={32} />
                </div>
                {/* 血条 */}
                <div className="w-9 h-1 bg-slate-950 rounded-full mt-0.5 overflow-hidden">
                  <div className="h-full bg-emerald-400" style={{ width: `${Math.max(0, (st.hp / st.maxHp) * 100)}%` }} />
                </div>
                {/* 怒气条 */}
                <div className="w-9 h-1 bg-slate-950 rounded-full mt-0.5 overflow-hidden">
                  <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, st.energy)}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={(e) => { e.stopPropagation(); onActivateMicrowave(); }}
          disabled={battleUI.microwaveEnergy < 100 && battleUI.microwaveActive <= 0}
          className={`w-13 h-13 px-2 py-1.5 rounded-2xl border-2 flex flex-col items-center justify-center transition active:scale-95 shrink-0 ${
            battleUI.microwaveActive > 0
              ? 'bg-orange-600 border-yellow-300 text-white animate-pulse shadow-lg shadow-orange-500/50'
              : battleUI.microwaveEnergy >= 100
              ? 'bg-gradient-to-br from-orange-500 to-red-600 border-amber-300 text-white shadow-lg shadow-orange-600/40'
              : 'bg-slate-800/90 border-slate-700 text-slate-400'
          }`}
        >
          <Flame className="w-4 h-4" />
          <span className="text-[9px] font-black leading-tight mt-0.5">
            {battleUI.microwaveActive > 0
              ? `${battleUI.microwaveActive.toFixed(0)}s`
              : battleUI.microwaveEnergy >= 100
              ? '微波炉!'
              : `${Math.floor(battleUI.microwaveEnergy)}%`}
          </span>
        </button>
      </div>
    </section>
  );
}
