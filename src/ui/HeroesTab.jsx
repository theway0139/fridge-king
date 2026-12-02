import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, BookOpen, ChevronDown, ChevronUp, GitBranch, LayoutGrid, Link2, Lock, RotateCcw, Sparkles } from 'lucide-react';
import { FACTIONS, HEROES, RARITY_STYLES } from '../data/heroes';
import { HERO_TALENT_TIERS } from '../data/talents';
import { ALLY_SLOTS } from '../data/formations';
import { FORMULAS, formatNum } from '../core/formulas';
import { defaultEquip, defaultEquipTier, defaultTalents, normalizeFormation } from '../core/saveManager';
import { HeroAvatar } from './Avatars';

const UPGRADE_MODES = [
  { id: 1, label: '×1' },
  { id: 10, label: '×10' },
  { id: 50, label: '×50' },
  { id: 'breakthrough', label: '升至突破' },
];

const FACTION_FILTERS = [
  { id: 'all', label: '全部' },
  { id: 'overnight', label: '隔夜派' },
  { id: 'seasoning', label: '调料派' },
  { id: 'fresh', label: '生鲜派' },
  { id: 'fastfood', label: '速食派' },
];

const RARITY_RANK = { red: 3, orange: 2, purple: 1 };
const HERO_BY_ID = Object.fromEntries(HEROES.map((h) => [h.id, h]));

export default function HeroesTab({
  save,
  collectionBonus,
  bondBonus,
  onAutoBestTeam,
  onOpenFormation,
  onUpgradeEgg,
  onUpgradeHero,
  onStarUpOrUnlockHero,
  onToggleDeploy,
  onRebirthHero,
  onInheritHero,
  onSelectHeroTalent,
}) {
  const [upgradeMode, setUpgradeMode] = useState(10);
  const [factionFilter, setFactionFilter] = useState('all');
  const [rebirthConfirmId, setRebirthConfirmId] = useState(null);
  const [inheritSourceId, setInheritSourceId] = useState(null);
  const [talentHeroId, setTalentHeroId] = useState(null);
  const [showBonds, setShowBonds] = useState(false);

  const formation = normalizeFormation(save.formation, save.team, save.heroes);
  const deployedCount = formation.filter(Boolean).length;
  const colInfo = collectionBonus || FORMULAS.getCollectionBonus(save.heroes);
  const activeBond = bondBonus || FORMULAS.getBondBonuses(save.heroes);

  const eggPreview = FORMULAS.previewHeroUpgrade(
    save.eggLevel,
    save.eggBreakthrough,
    save.salt,
    save.wraps,
    upgradeMode
  );
  const eggTap = FORMULAS.getEggTapDamage(save, activeBond);

  const modeLabel = upgradeMode === 'breakthrough' ? '至突破' : `+${upgradeMode}`;

  const unlockedHeroes = useMemo(
    () => HEROES.filter((c) => save.heroes[c.id]?.unlocked),
    [save.heroes]
  );

  // 智能排序：已上阵优先 → 已解锁优先 → 稀有度（红>橙>紫）→ 等级降序 → 碎片降序
  const filteredHeroes = useMemo(() => {
    return HEROES
      .filter((cfg) => factionFilter === 'all' || cfg.faction === factionFilter)
      .sort((a, b) => {
        const aIn = formation.includes(a.id) ? 1 : 0;
        const bIn = formation.includes(b.id) ? 1 : 0;
        if (aIn !== bIn) return bIn - aIn;

        const ha = save.heroes[a.id] || {};
        const hb = save.heroes[b.id] || {};
        const aUn = ha.unlocked ? 1 : 0;
        const bUn = hb.unlocked ? 1 : 0;
        if (aUn !== bUn) return bUn - aUn;

        const rDiff = (RARITY_RANK[b.rarity] || 0) - (RARITY_RANK[a.rarity] || 0);
        if (rDiff !== 0) return rDiff;

        const lvDiff = (hb.level || 1) - (ha.level || 1);
        if (lvDiff !== 0) return lvDiff;

        return (hb.shards || 0) - (ha.shards || 0);
      });
  }, [factionFilter, formation, save.heroes]);

  return (
    <>
      {/* 冰箱图鉴收集 + 羁绊全局加成条 */}
      <div className="rounded-xl bg-gradient-to-r from-indigo-950/90 via-slate-900 to-sky-950/80 border border-sky-700/50 overflow-hidden">
        <div className="px-2.5 py-1.5 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-black text-sky-200 min-w-0">
            <BookOpen className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="truncate">图鉴 {colInfo.unlockedCount}/{colInfo.totalCount}</span>
            <span className="text-[10px] text-amber-200 font-bold shrink-0">+{Math.round(colInfo.bonus * 100)}%</span>
          </div>
          <button
            type="button"
            onClick={() => setShowBonds((p) => !p)}
            className={`shrink-0 text-[10px] font-black px-2 py-0.5 rounded-full border flex items-center gap-1 active:scale-95 transition ${
              activeBond.activeCount > 0
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                : 'bg-slate-800/90 border-slate-600 text-slate-300'
            }`}
          >
            <Link2 className="w-3 h-3" />
            <span>羁绊 {activeBond.activeCount}/{activeBond.totalCount}</span>
            {showBonds ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        {/* 可展开：8 组冰箱羁绊图鉴（解锁即永久生效，无需同时上阵） */}
        {showBonds && (
          <div className="px-2.5 pb-2.5 pt-1.5 border-t border-sky-800/60 space-y-1.5 bg-slate-950/60">
            <div className="flex items-center justify-between text-[9px] text-slate-400">
              <span>收集对应食材即永久全局生效，随全员最低星级升阶 (1★/3★/6★)</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {activeBond.items.map((bond) => {
                const isActive = bond.level > 0;
                return (
                  <div
                    key={bond.id}
                    className={`p-2 rounded-lg border space-y-1 ${
                      isActive
                        ? 'bg-amber-950/25 border-amber-500/50'
                        : 'bg-slate-900/70 border-slate-800 opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="text-xs">{bond.icon}</span>
                        <span className={`text-[11px] font-black truncate ${isActive ? 'text-amber-200' : 'text-slate-300'}`}>
                          {bond.name}
                        </span>
                        <span className={`text-[9px] px-1.5 py-[1px] rounded font-black shrink-0 ${
                          bond.level >= 3
                            ? 'bg-rose-600 text-white'
                            : bond.level === 2
                            ? 'bg-amber-500 text-slate-950'
                            : bond.level === 1
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-800 text-slate-400'
                        }`}>
                          {isActive ? `Lv.${bond.level}` : `${bond.unlockedNum}/${bond.totalNum}`}
                        </span>
                      </div>
                      <span className={`text-[9px] font-bold shrink-0 ${isActive ? 'text-emerald-300' : 'text-slate-400'}`}>
                        {bond.desc}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <div className="flex items-center gap-1 flex-wrap">
                        {bond.heroes.map((hid) => {
                          const hCfg = HERO_BY_ID[hid];
                          const hSave = save.heroes[hid];
                          const un = Boolean(hSave?.unlocked);
                          return (
                            <span
                              key={hid}
                              className={`text-[9px] px-1.5 py-[1px] rounded border font-bold ${
                                un
                                  ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-200'
                                  : 'bg-slate-950 border-slate-800 text-slate-500'
                              }`}
                            >
                              {hCfg?.shortName || hid}{un ? ` ${hSave.stars || 1}★` : ''}
                            </span>
                          );
                        })}
                      </div>
                      {isActive && bond.nextStarLevel && (
                        <span className="text-[9px] text-sky-300 font-bold">
                          全员≥{bond.nextStarLevel.minStars}★ → Lv.{bond.nextStarLevel.level}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 顶部布阵栏 + 快捷入口 */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-black text-sky-300">已上阵 {deployedCount}/5</span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenFormation}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-sky-500/60 text-sky-200 active:scale-95 text-[11px] font-black flex items-center gap-1"
          >
            <LayoutGrid className="w-3 h-3" /> 2-3 布阵
          </button>
          <button
            onClick={onAutoBestTeam}
            className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 active:scale-95 text-[11px] font-black flex items-center gap-1 shadow"
          >
            <Sparkles className="w-3 h-3" /> 一键最优
          </button>
        </div>
      </div>

      {/* 批量升级挡位切换条 */}
      <div className="flex items-center justify-between gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800">
        <span className="text-[10px] font-bold text-slate-400 pl-1.5 shrink-0">升级挡位</span>
        <div className="flex items-center gap-1">
          {UPGRADE_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setUpgradeMode(m.id)}
              className={`px-2 py-1 rounded-lg text-[10px] font-black transition active:scale-95 ${
                upgradeMode === m.id
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* 主角临期鸡蛋 */}
      <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-950/60 to-slate-800/90 border border-amber-500/40 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-slate-900 border-2 border-amber-400 flex items-center justify-center shrink-0">
            <HeroAvatar id="egg" size={38} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-xs text-amber-200 truncate">临期鸡蛋 (主角)</span>
              <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 rounded font-bold shrink-0">Lv.{save.eggLevel}</span>
            </div>
            <div className="text-[10px] text-slate-300 mt-0.5 truncate">
              砸蛋伤害: <span className="text-amber-400 font-black">{formatNum(eggTap.total)}</span>
              {eggTap.inherited > 0 && (
                <span className="text-sky-300 ml-1">(含主C 12% +{formatNum(eggTap.inherited)})</span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onUpgradeEgg(upgradeMode)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black active:scale-95 transition ${
              eggPreview.needBt
                ? (eggPreview.affordable
                  ? 'bg-emerald-600 text-white animate-pulse'
                  : 'bg-slate-800 text-slate-400 border border-slate-700')
                : (eggPreview.affordable
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800 text-slate-400 border border-slate-700')
            }`}
          >
            <div>
              {eggPreview.needBt
                ? '突破 ×1.65'
                : eggPreview.steps > 0
                ? `升级 +${eggPreview.steps}`
                : `升级 ${modeLabel}`}
            </div>
            <div className="text-[9px]">
              {eggPreview.needBt ? `🎞️${eggPreview.totalWraps}` : `🧂${formatNum(eggPreview.totalSalt)}`}
            </div>
          </button>
        </div>
      </div>

      {/* 阵营筛选胶囊条 */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
        {FACTION_FILTERS.map((f) => {
          const active = factionFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFactionFilter(f.id)}
              className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-black border transition active:scale-95 ${
                active
                  ? 'bg-sky-500 text-slate-950 border-sky-300 shadow'
                  : 'bg-slate-900/90 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* 16 名核心食材列表 */}
      <div className="space-y-2 pb-2">
        {filteredHeroes.map((cfg) => {
          const h = save.heroes[cfg.id] || {
            unlocked: false,
            level: 1,
            stars: 1,
            shards: 0,
            breakthrough: 0,
            equip: defaultEquip(),
            equipTier: defaultEquipTier(),
            talents: defaultTalents(),
          };
          const slotIdx = formation.indexOf(cfg.id);
          const inTeam = slotIdx >= 0;
          const slotDef = inTeam ? ALLY_SLOTS[slotIdx] : null;
          const rStyle = RARITY_STYLES[cfg.rarity];
          const fStyle = FACTIONS[cfg.faction];
          const heroPreview = h.unlocked
            ? FORMULAS.previewHeroUpgrade(h.level, h.breakthrough, save.salt, save.wraps, upgradeMode)
            : null;
          const starTier = h.unlocked ? FORMULAS.getStarTierInfo(h.stars) : null;
          const shardNeed = h.unlocked ? FORMULAS.getStarUpShards(h.stars) : cfg.unlockShards;
          const canShard = h.shards >= shardNeed;

          const lvRefund = h.unlocked ? FORMULAS.calcHeroRebirthRefund(h) : { salt: 0, wraps: 0 };
          const eqRefund = h.unlocked ? FORMULAS.calcEquipRebirthRefundDetail(h.equip, h.equipTier) : { salt: 0, wraps: 0 };
          const totalRefundSalt = lvRefund.salt + eqRefund.salt;
          const totalRefundWraps = lvRefund.wraps + eqRefund.wraps;
          const canRebirth = h.unlocked && ((h.level || 1) > 1 || (h.breakthrough || 0) > 0 || eqRefund.salt > 0 || eqRefund.wraps > 0);
          const stats = h.unlocked ? FORMULAS.getHeroStats(cfg.id, h, colInfo.bonus, activeBond) : null;

          // 觉醒天赋待选提示（达到 Lv.50/150/300 且尚未选择该层分支）
          const hasUnpickedTalent = h.unlocked && HERO_TALENT_TIERS.some(
            (t) => (h.level || 1) >= t.unlockLv && !h.talents?.[t.key]
          );
          const pickedTalentCount = h.unlocked
            ? HERO_TALENT_TIERS.filter((t) => (h.level || 1) >= t.unlockLv && Boolean(h.talents?.[t.key])).length
            : 0;

          return (
            <div key={cfg.id} className={`p-2.5 rounded-xl bg-gradient-to-r ${rStyle.bg} border ${h.unlocked ? rStyle.border : 'border-slate-700/80 opacity-85'} space-y-1.5`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`relative w-11 h-11 rounded-xl bg-slate-950/80 border-2 ${rStyle.border} flex items-center justify-center shrink-0`}>
                    <HeroAvatar id={cfg.id} size={38} className={h.unlocked ? '' : 'grayscale opacity-50'} />
                    {!h.unlocked && <Lock className="w-4 h-4 text-slate-300 absolute" />}
                    {slotDef && (
                      <span className={`absolute -top-1.5 -left-1.5 text-[8px] font-black px-1 rounded shadow ${
                        slotDef.row === 'front' ? 'bg-amber-400 text-slate-950' : 'bg-sky-600 text-white'
                      }`}>
                        {slotDef.shortLabel}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className={`text-[9px] px-1 rounded font-black ${rStyle.badge}`}>{rStyle.label}</span>
                      <span className="font-black text-xs text-white truncate">{cfg.name}</span>
                      {h.unlocked && <span className="text-[10px] text-amber-300 font-bold">Lv.{h.level}</span>}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 text-[10px] flex-wrap">
                      <span className={`px-1 rounded border ${fStyle.bg} ${fStyle.color}`}>{fStyle.name}</span>
                      <span className="text-slate-300">{cfg.role}</span>
                      {h.unlocked && starTier && (
                        <span
                          title={`${starTier.name} (${h.stars}★)：${starTier.desc}`}
                          className={`px-1 rounded border text-[9px] font-black inline-flex items-center ${starTier.badgeClass}`}
                        >
                          {starTier.shortBadge}
                        </span>
                      )}
                      {stats && (
                        <span className="text-red-300 font-bold">攻{formatNum(stats.atk)}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {h.unlocked && heroPreview ? (
                    <>
                      <button
                        onClick={() => onToggleDeploy(cfg.id)}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-black active:scale-95 ${inTeam ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300 border border-slate-600'}`}
                      >
                        {inTeam ? '下阵' : '上阵'}
                      </button>
                      <button
                        onClick={() => onUpgradeHero(cfg.id, upgradeMode)}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-black active:scale-95 transition ${
                          heroPreview.needBt
                            ? (heroPreview.affordable
                              ? 'bg-emerald-600 text-white animate-pulse'
                              : 'bg-slate-800 text-slate-400 border border-slate-700')
                            : (heroPreview.affordable
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-800 text-slate-400 border border-slate-700')
                        }`}
                      >
                        <div>
                          {heroPreview.needBt
                            ? '突破'
                            : heroPreview.steps > 0
                            ? `+${heroPreview.steps}`
                            : modeLabel}
                        </div>
                        <div className="text-[9px]">
                          {heroPreview.needBt ? `🎞️${heroPreview.totalWraps}` : `🧂${formatNum(heroPreview.totalSalt)}`}
                        </div>
                      </button>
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

              {/* 技能描述 */}
              <div className="flex items-center justify-between gap-1.5 text-[10px] bg-slate-950/55 px-2 py-1 rounded-lg">
                <span className="text-slate-300 leading-snug"><strong className={rStyle.text}>【{cfg.ultName}】</strong>{cfg.ultDesc}</span>
              </div>

              {/* 彩色星阶特权条（紫星 6★ 及以上激活） */}
              {h.unlocked && starTier && starTier.minStars >= 6 && (
                <div className={`px-2 py-0.5 rounded-lg border text-[9px] font-bold flex items-center justify-between gap-1 ${starTier.badgeClass}`}>
                  <span>{starTier.icon} {starTier.name}质变 ({h.stars}★)</span>
                  <span>{starTier.desc}</span>
                </div>
              )}

              {/* 100 / 300 / 500 级突破被动里程碑 + 养成工具按钮 */}
              {h.unlocked && (
                <div className="space-y-1.5">
                  {cfg.passives && (
                    <div className="grid grid-cols-3 gap-1">
                      {cfg.passives.map((p) => {
                        const active = h.level >= p.lv;
                        return (
                          <div
                            key={p.lv}
                            title={`Lv.${p.lv} ${p.name}：${p.desc}`}
                            className={`px-1.5 py-0.5 rounded border text-[9px] truncate ${
                              active
                                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 font-bold'
                                : 'bg-slate-950/50 border-slate-800 text-slate-500'
                            }`}
                          >
                            Lv.{p.lv} {p.name}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="flex items-center gap-1 flex-wrap">
                      {slotDef && (
                        <button
                          onClick={onOpenFormation}
                          className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-sky-300 text-[10px] font-bold flex items-center gap-0.5 active:scale-95"
                        >
                          <LayoutGrid className="w-2.5 h-2.5" /> {slotDef.row === 'front' ? '🛡️' : '⚔️'}{slotDef.label}·调位
                        </button>
                      )}
                      {onSelectHeroTalent && (
                        <button
                          onClick={() => {
                            setInheritSourceId(null);
                            setRebirthConfirmId(null);
                            setTalentHeroId((prev) => (prev === cfg.id ? null : cfg.id));
                          }}
                          className={`relative px-1.5 py-0.5 rounded border text-[10px] font-bold flex items-center gap-0.5 active:scale-95 ${
                            talentHeroId === cfg.id
                              ? 'bg-purple-600 border-purple-300 text-white'
                              : hasUnpickedTalent
                              ? 'bg-emerald-600/90 border-emerald-300 text-white animate-pulse'
                              : 'bg-slate-800/90 hover:bg-slate-700 border-purple-500/45 text-purple-200'
                          }`}
                        >
                          <GitBranch className="w-2.5 h-2.5" />
                          <span>天赋{pickedTalentCount > 0 ? `(${pickedTalentCount}/3)` : ''}</span>
                        </button>
                      )}
                      {onInheritHero && unlockedHeroes.length >= 2 && (
                        <button
                          onClick={() => {
                            setRebirthConfirmId(null);
                            setTalentHeroId(null);
                            setInheritSourceId((prev) => (prev === cfg.id ? null : cfg.id));
                          }}
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-bold flex items-center gap-0.5 active:scale-95 ${
                            inheritSourceId === cfg.id
                              ? 'bg-sky-600 border-sky-300 text-white'
                              : 'bg-slate-800/90 hover:bg-slate-700 border-sky-500/40 text-sky-300'
                          }`}
                        >
                          <ArrowLeftRight className="w-2.5 h-2.5" /> 继承
                        </button>
                      )}
                      {canRebirth && (
                        rebirthConfirmId === cfg.id ? (
                          <div className="flex items-center gap-1 bg-rose-950/90 border border-rose-500/70 px-1.5 py-0.5 rounded">
                            <span className="text-[9px] text-rose-200 font-bold">
                              返🧂{formatNum(totalRefundSalt)}{totalRefundWraps > 0 ? `+🎞️${totalRefundWraps}` : ''}
                            </span>
                            <button
                              onClick={() => {
                                onRebirthHero(cfg.id);
                                setRebirthConfirmId(null);
                              }}
                              className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-black active:scale-95"
                            >
                              确认
                            </button>
                            <button
                              onClick={() => setRebirthConfirmId(null)}
                              className="px-1.5 py-0.5 rounded bg-slate-700 text-slate-200 text-[9px] font-bold"
                            >
                              取消
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setInheritSourceId(null);
                              setTalentHeroId(null);
                              setRebirthConfirmId(cfg.id);
                            }}
                            className="px-1.5 py-0.5 rounded bg-slate-800/90 hover:bg-slate-700 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold flex items-center gap-0.5 active:scale-95"
                          >
                            <RotateCcw className="w-2.5 h-2.5" /> 无损重生
                          </button>
                        )
                      )}
                    </div>

                    <button
                      onClick={() => onStarUpOrUnlockHero(cfg.id)}
                      className={`shrink-0 px-2 py-0.5 rounded font-bold text-[10px] active:scale-95 ${
                        canShard ? 'bg-amber-400 text-slate-950 animate-pulse' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      升星(×1.32) {h.shards}/{shardNeed}
                    </button>
                  </div>

                  {/* 食材觉醒天赋树面板（Lv.50 / 150 / 300 免费自由切换 A/B 流派） */}
                  {talentHeroId === cfg.id && (
                    <div className="p-2 rounded-lg bg-slate-950/90 border border-purple-500/60 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-black text-purple-200">
                          觉醒天赋树（免费随时切换流派 · {cfg.frontPref ? '前排推荐右路生存' : '输出推荐左路爆发'}）
                        </span>
                        <button
                          onClick={() => setTalentHeroId(null)}
                          className="text-slate-400 hover:text-white font-bold px-1 shrink-0"
                        >
                          收起
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {HERO_TALENT_TIERS.map((tier) => {
                          const unlockedTier = (h.level || 1) >= tier.unlockLv;
                          const picked = h.talents?.[tier.key] || null;
                          const recChoice = cfg.frontPref ? 'b' : 'a';
                          return (
                            <div key={tier.key} className="space-y-1">
                              <div className="flex items-center justify-between text-[9px]">
                                <span className={`font-black ${unlockedTier ? 'text-amber-300' : 'text-slate-500'}`}>
                                  {tier.title} (Lv.{tier.unlockLv})
                                </span>
                                {!unlockedTier && <span className="text-slate-500">🔒 未达等级</span>}
                              </div>
                              <div className="grid grid-cols-2 gap-1.5">
                                {['a', 'b'].map((choice) => {
                                  const br = tier.branches[choice];
                                  const selected = unlockedTier && picked === choice;
                                  return (
                                    <button
                                      key={choice}
                                      type="button"
                                      disabled={!unlockedTier}
                                      onClick={() => onSelectHeroTalent?.(cfg.id, tier.key, choice)}
                                      className={`text-left p-1.5 rounded-lg border transition ${
                                        !unlockedTier
                                          ? 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                                          : selected
                                          ? `${br.style} ring-1 ring-amber-300 shadow`
                                          : 'border-slate-700 bg-slate-900/90 text-slate-300 hover:border-slate-500 active:scale-95'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-1">
                                        <span className="text-[10px] font-black">{br.name}</span>
                                        <span className="text-[8px] px-1 rounded bg-slate-950/60 font-bold">
                                          {selected ? '已选' : (recChoice === choice ? '推荐' : br.tag)}
                                        </span>
                                      </div>
                                      <div className="text-[9px] opacity-90 mt-0.5 leading-tight">{br.desc}</div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 一键无损继承选择面板 */}
                  {inheritSourceId === cfg.id && (
                    <div className="p-2 rounded-lg bg-slate-950/90 border border-sky-500/60 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-black text-sky-200">
                          与哪位食材无损互换等级/突破/厨具/词条？（星级保留）
                        </span>
                        <button
                          onClick={() => setInheritSourceId(null)}
                          className="text-slate-400 hover:text-white font-bold px-1 shrink-0"
                        >
                          取消
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {unlockedHeroes
                          .filter((other) => other.id !== cfg.id)
                          .map((other) => {
                            const oh = save.heroes[other.id];
                            const oStyle = RARITY_STYLES[other.rarity];
                            return (
                              <button
                                key={other.id}
                                onClick={() => {
                                  onInheritHero(cfg.id, other.id);
                                  setInheritSourceId(null);
                                }}
                                className={`px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border ${oStyle.border} text-[10px] font-bold text-slate-100 flex items-center gap-1 active:scale-95`}
                              >
                                <span>{other.shortName || other.name}</span>
                                <span className="text-amber-300">Lv.{oh?.level || 1}</span>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
