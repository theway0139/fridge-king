import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeftRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  GitBranch,
  LayoutGrid,
  Link2,
  Lock,
  RotateCcw,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { FACTIONS, HEROES, RARITY_STYLES } from '../data/heroes';
import { HERO_TALENT_TIERS } from '../data/talents';
import { ALLY_SLOTS } from '../data/formations';
import { FORMULAS, formatNum } from '../core/formulas';
import { defaultEquip, defaultEquipTier, defaultTalents, normalizeFormation } from '../core/saveManager';
import { HeroAvatar } from './Avatars';
import { SaltIcon, WrapIcon } from './GameIcons';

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

const RARITY_CARD_THEME = {
  red: {
    cardBg: 'bg-gradient-to-r from-[var(--fk-tint-red)] via-[var(--fk-surface-3)] to-[var(--fk-surface)]',
    portraitBg: 'bg-gradient-to-b from-rose-950/90 to-[var(--fk-frame)]',
    stripe: 'bg-gradient-to-r from-rose-500 via-red-500 to-amber-400',
    spotlightBg: 'from-rose-950 via-[var(--fk-tint-red)] to-[var(--fk-surface)]',
    rayColor: 'rgba(244, 63, 94, 0.24)',
    frameBorder: 'border-rose-400',
  },
  orange: {
    cardBg: 'bg-gradient-to-r from-[var(--fk-tint-amber)] via-[var(--fk-surface-3)] to-[var(--fk-surface)]',
    portraitBg: 'bg-gradient-to-b from-amber-950/90 to-[var(--fk-frame)]',
    stripe: 'bg-gradient-to-r from-amber-400 via-orange-400 to-yellow-300',
    spotlightBg: 'from-amber-950 via-[var(--fk-tint-amber)] to-[var(--fk-surface)]',
    rayColor: 'rgba(251, 191, 36, 0.24)',
    frameBorder: 'border-amber-400',
  },
  purple: {
    cardBg: 'bg-gradient-to-r from-[var(--fk-tint-purple)] via-[var(--fk-surface-2)] to-[var(--fk-surface)]',
    portraitBg: 'bg-gradient-to-b from-purple-950/90 to-[var(--fk-frame)]',
    stripe: 'bg-gradient-to-r from-purple-500 via-fuchsia-500 to-sky-400',
    spotlightBg: 'from-purple-950 via-[var(--fk-tint-purple)] to-[var(--fk-surface)]',
    rayColor: 'rgba(192, 132, 252, 0.24)',
    frameBorder: 'border-purple-400',
  },
};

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
  const [showBonds, setShowBonds] = useState(false);

  // 食材大图鉴详情窗状态
  const [inspectHeroId, setInspectHeroId] = useState(null);
  const [rebirthConfirm, setRebirthConfirm] = useState(false);
  const [showInheritPicker, setShowInheritPicker] = useState(false);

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

  const openHeroSpotlight = (heroId) => {
    setInspectHeroId(heroId);
    setRebirthConfirm(false);
    setShowInheritPicker(false);
  };

  const closeHeroSpotlight = () => {
    setInspectHeroId(null);
    setRebirthConfirm(false);
    setShowInheritPicker(false);
  };

  const inspectCfg = inspectHeroId ? HERO_BY_ID[inspectHeroId] : null;
  const inspectSave = inspectCfg
    ? (save.heroes[inspectCfg.id] || {
        unlocked: false,
        level: 1,
        stars: 1,
        shards: 0,
        breakthrough: 0,
        equip: defaultEquip(),
        equipTier: defaultEquipTier(),
        talents: defaultTalents(),
      })
    : null;

  return (
    <>
      {/* 1. 冰箱图鉴收集 + 羁绊全局加成条 */}
      <div className="rounded-2xl comic-card-sm bg-[var(--fk-surface-3)] overflow-hidden">
        <div className="px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[0.6875rem] font-black text-sky-100 min-w-0 tabular-nums">
            <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="truncate">食材图鉴 {colInfo.unlockedCount}/{colInfo.totalCount}</span>
            <span className="text-[0.625rem] px-1.5 py-0.5 rounded-md bg-amber-400/20 border border-amber-400/60 text-amber-200 font-black shrink-0">
              全队 +{Math.round(colInfo.bonus * 100)}%
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowBonds((p) => !p)}
            className={`shrink-0 text-[0.625rem] font-black px-2.5 py-1 rounded-xl flex items-center gap-1 whitespace-nowrap ${
              activeBond.activeCount > 0 ? 'comic-btn comic-btn-gold' : 'comic-btn comic-btn-slate'
            }`}
          >
            <Link2 className="w-3 h-3" />
            <span className="tabular-nums">羁绊 {activeBond.activeCount}/{activeBond.totalCount}</span>
            {showBonds ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        {/* 可展开：8 组冰箱羁绊图鉴 */}
        {showBonds && (
          <div className="px-2.5 pb-2.5 pt-2 border-t-2 border-[#080d18] space-y-1.5 bg-[var(--fk-surface-2)]">
            <div className="text-[0.59375rem] text-slate-300 font-bold">
              收集对应食材即永久全局生效，随全员最低星级升阶 (1★ / 3★ / 6★)
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {activeBond.items.map((bond) => {
                const isActive = bond.level > 0;
                return (
                  <div
                    key={bond.id}
                    className={`p-2 rounded-xl comic-card-sm space-y-1 ${
                      isActive ? 'bg-[var(--fk-tint-amber)]' : 'bg-[var(--fk-surface)] opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs">{bond.icon}</span>
                        <span className={`text-[0.6875rem] font-black truncate ${isActive ? 'text-amber-200' : 'text-slate-300'}`}>
                          {bond.name}
                        </span>
                        <span className={`text-[0.5625rem] px-1.5 py-[1px] rounded-md border border-[#080d18] font-black shrink-0 tabular-nums ${
                          bond.level >= 3
                            ? 'bg-rose-500 text-white'
                            : bond.level === 2
                            ? 'bg-amber-400 text-[#080d18]'
                            : bond.level === 1
                            ? 'bg-emerald-500 text-[#080d18]'
                            : 'bg-slate-800 text-slate-400'
                        }`}>
                          {isActive ? `Lv.${bond.level}` : `${bond.unlockedNum}/${bond.totalNum}`}
                        </span>
                      </div>
                      <span className={`text-[0.59375rem] font-black shrink-0 ${isActive ? 'text-emerald-300' : 'text-slate-400'}`}>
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
                              className={`text-[0.5625rem] px-1.5 py-[1px] rounded-md border font-black ${
                                un
                                  ? 'bg-emerald-950 border-emerald-500/70 text-emerald-200'
                                  : 'bg-slate-950 border-slate-700 text-slate-500'
                              }`}
                            >
                              {hCfg?.shortName || hid}{un ? ` ${hSave.stars || 1}★` : ''}
                            </span>
                          );
                        })}
                      </div>
                      {isActive && bond.nextStarLevel && (
                        <span className="text-[0.5625rem] text-sky-300 font-black tabular-nums">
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

      {/* 2. 顶部布阵栏 + 升级挡位 */}
      <div className="flex items-center justify-between gap-2">
        <div className="comic-inset px-2.5 py-1 rounded-xl text-[0.6875rem] font-black text-sky-200 tabular-nums">
          已上阵 <span className="text-amber-300">{deployedCount}</span> / 5
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenFormation}
            className="px-2.5 py-1.5 rounded-xl comic-btn comic-btn-slate text-sky-200 text-[0.6875rem] font-black flex items-center gap-1 whitespace-nowrap"
          >
            <LayoutGrid className="w-3.5 h-3.5" /> 2-3 布阵
          </button>
          <button
            type="button"
            onClick={onAutoBestTeam}
            className="px-2.5 py-1.5 rounded-xl comic-btn comic-btn-sky text-[0.6875rem] font-black flex items-center gap-1 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" /> 一键最优
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-1.5 comic-inset p-1 rounded-xl">
        <span className="text-[0.625rem] font-black text-slate-300 pl-2 shrink-0">升级挡位</span>
        <div className="flex items-center gap-1">
          {UPGRADE_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setUpgradeMode(m.id)}
              className={`px-2.5 py-1 rounded-lg text-[0.625rem] font-black whitespace-nowrap ${
                upgradeMode === m.id
                  ? 'comic-btn comic-btn-gold'
                  : 'bg-[var(--fk-surface-3)] border border-[#080d18] text-slate-300 hover:text-slate-50'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. 主角「临期鸡蛋」专属金卡 */}
      <div className="rounded-2xl comic-card bg-gradient-to-r from-[var(--fk-tint-amber)] via-[var(--fk-surface-3)] to-[var(--fk-surface)] overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-500" />
        <div className="p-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[var(--fk-surface-2)] border-2 border-amber-400 shadow-[0_2px_0_#080d18] flex items-center justify-center shrink-0">
              <HeroAvatar id="egg" size={40} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-xs text-amber-200 comic-text-stroke truncate">临期鸡蛋</span>
                <span className="text-[0.59375rem] bg-amber-400 text-[#080d18] border border-[#080d18] px-1.5 py-[1px] rounded-md font-black shrink-0 tabular-nums">
                  主角 Lv.{save.eggLevel}
                </span>
              </div>
              <div className="text-[0.625rem] text-slate-200 font-bold mt-1 truncate tabular-nums">
                砸蛋伤害 <span className="text-amber-300 font-black">{formatNum(eggTap.total)}</span>
                {eggTap.inherited > 0 && (
                  <span className="text-sky-300 ml-1 text-[0.59375rem]">(含主C +{formatNum(eggTap.inherited)})</span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpgradeEgg(upgradeMode)}
            className={`shrink-0 min-w-[4.625rem] px-2.5 py-1.5 rounded-xl text-[0.6875rem] font-black flex flex-col items-center justify-center leading-tight whitespace-nowrap ${
              eggPreview.needBt
                ? (eggPreview.affordable ? 'comic-btn comic-btn-emerald' : 'comic-btn comic-btn-slate opacity-65')
                : (eggPreview.affordable ? 'comic-btn comic-btn-gold' : 'comic-btn comic-btn-slate opacity-65')
            }`}
          >
            <span>
              {eggPreview.needBt
                ? '突破 ×1.65'
                : eggPreview.steps > 0
                ? `升级 +${eggPreview.steps}`
                : `升级 ${modeLabel}`}
            </span>
            <span className="text-[0.59375rem] flex items-center gap-0.5 mt-0.5 tabular-nums">
              {eggPreview.needBt ? (
                <>
                  <WrapIcon size={11} />
                  {eggPreview.totalWraps}
                </>
              ) : (
                <>
                  <SaltIcon size={11} />
                  {formatNum(eggPreview.totalSalt)}
                </>
              )}
            </span>
          </button>
        </div>
      </div>

      {/* 4. 阵营筛选漫画条 */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {FACTION_FILTERS.map((f) => {
          const active = factionFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFactionFilter(f.id)}
              className={`shrink-0 px-3 py-1 rounded-xl text-[0.65625rem] font-black whitespace-nowrap ${
                active ? 'comic-btn comic-btn-sky' : 'comic-btn comic-btn-slate text-slate-300'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* 5. 精简高质感 16 食材漫画卡列表（点击立绘或图鉴按钮打开大图鉴详情窗） */}
      <div className="space-y-2.5 pb-2">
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
          const theme = RARITY_CARD_THEME[cfg.rarity] || RARITY_CARD_THEME.purple;
          const fStyle = FACTIONS[cfg.faction];
          const heroPreview = h.unlocked
            ? FORMULAS.previewHeroUpgrade(h.level, h.breakthrough, save.salt, save.wraps, upgradeMode)
            : null;
          const starTier = h.unlocked ? FORMULAS.getStarTierInfo(h.stars) : null;
          const shardNeed = h.unlocked ? FORMULAS.getStarUpShards(h.stars) : cfg.unlockShards;
          const canShard = h.shards >= shardNeed;
          const shardPct = Math.min(100, Math.round((h.shards / Math.max(1, shardNeed)) * 100));
          const stats = h.unlocked ? FORMULAS.getHeroStats(cfg.id, h, colInfo.bonus, activeBond) : null;

          const hasUnpickedTalent = h.unlocked && HERO_TALENT_TIERS.some(
            (t) => (h.level || 1) >= t.unlockLv && !h.talents?.[t.key]
          );
          const pickedTalentCount = h.unlocked
            ? HERO_TALENT_TIERS.filter((t) => (h.level || 1) >= t.unlockLv && Boolean(h.talents?.[t.key])).length
            : 0;

          return (
            <div
              key={cfg.id}
              className={`rounded-2xl comic-card ${theme.cardBg} ${h.unlocked ? '' : 'opacity-90'} overflow-hidden`}
            >
              {/* 稀有度顶部色带 */}
              <div className={`h-1 ${theme.stripe}`} />

              <div className="p-2.5 space-y-2">
                {/* 主体行：大头像 + 核心信息 + 右侧核心按钮 */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {/* 可点击立绘框 → 打开大图鉴 */}
                    <button
                      type="button"
                      onClick={() => openHeroSpotlight(cfg.id)}
                      className={`relative w-14 h-14 rounded-2xl ${theme.portraitBg} border-2 ${theme.frameBorder} shadow-[0_3px_0_#080d18] flex items-center justify-center shrink-0 active:translate-y-[2px] transition group`}
                      title="点击查看食材大图鉴与天赋详情"
                    >
                      <HeroAvatar id={cfg.id} size={46} className={h.unlocked ? 'group-hover:scale-105 transition' : 'grayscale opacity-50'} />
                      {!h.unlocked && <Lock className="w-4 h-4 text-slate-200 absolute drop-shadow" />}
                      {slotDef && (
                        <span className={`absolute -top-1.5 -left-1.5 text-[0.53125rem] font-black px-1.5 py-[1px] rounded-md border border-[#080d18] shadow-[0_1.5px_0_#080d18] ${
                          slotDef.row === 'front' ? 'bg-amber-400 text-[#080d18]' : 'bg-sky-500 text-white'
                        }`}>
                          {slotDef.shortLabel}
                        </span>
                      )}
                      {hasUnpickedTalent && (
                        <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#080d18]" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className={`text-[0.5625rem] px-1.5 py-[1px] rounded-md border border-[#080d18] font-black ${rStyle.badge}`}>
                          {rStyle.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => openHeroSpotlight(cfg.id)}
                          className="font-black text-[0.8125rem] text-white comic-text-stroke truncate hover:text-amber-200 text-left"
                        >
                          {cfg.name}
                        </button>
                        {h.unlocked && (
                          <span className="text-[0.65625rem] text-amber-300 font-black tabular-nums shrink-0">
                            Lv.{h.level}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 mt-1 text-[0.59375rem] flex-wrap">
                        <span className={`px-1.5 py-[1px] rounded-md border font-black ${fStyle.bg} ${fStyle.color}`}>
                          {fStyle.name}
                        </span>
                        <span className="text-slate-300 font-bold">{cfg.role}</span>
                        {h.unlocked && starTier && (
                          <span className={`px-1.5 py-[1px] rounded-md border text-[0.5625rem] font-black inline-flex items-center ${starTier.badgeClass}`}>
                            {starTier.shortBadge}
                          </span>
                        )}
                      </div>

                      {stats ? (
                        <div className="flex items-center gap-2.5 mt-1 text-[0.625rem] font-black tabular-nums">
                          <span className="text-rose-300">攻 {formatNum(stats.atk)}</span>
                          <span className="text-emerald-300">血 {formatNum(stats.hp)}</span>
                        </div>
                      ) : (
                        <div className="mt-1 text-[0.625rem] text-slate-300 truncate font-bold">
                          <span className={rStyle.text}>【{cfg.ultName}】</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 右侧主要操作按钮 */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {h.unlocked && heroPreview ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onToggleDeploy(cfg.id)}
                          className={`px-2.5 py-2 rounded-xl text-[0.6875rem] font-black whitespace-nowrap ${
                            inTeam ? 'comic-btn comic-btn-sky' : 'comic-btn comic-btn-slate'
                          }`}
                        >
                          {inTeam ? '下阵' : '上阵'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpgradeHero(cfg.id, upgradeMode)}
                          className={`min-w-[4.125rem] px-2 py-1.5 rounded-xl text-[0.6875rem] font-black flex flex-col items-center justify-center leading-tight whitespace-nowrap ${
                            heroPreview.needBt
                              ? (heroPreview.affordable ? 'comic-btn comic-btn-emerald' : 'comic-btn comic-btn-slate opacity-65')
                              : (heroPreview.affordable ? 'comic-btn comic-btn-gold' : 'comic-btn comic-btn-slate opacity-65')
                          }`}
                        >
                          <span>
                            {heroPreview.needBt
                              ? '突破'
                              : heroPreview.steps > 0
                              ? `+${heroPreview.steps}`
                              : modeLabel}
                          </span>
                          <span className="text-[0.59375rem] flex items-center gap-0.5 mt-0.5 tabular-nums">
                            {heroPreview.needBt ? (
                              <>
                                <WrapIcon size={11} />
                                {heroPreview.totalWraps}
                              </>
                            ) : (
                              <>
                                <SaltIcon size={11} />
                                {formatNum(heroPreview.totalSalt)}
                              </>
                            )}
                          </span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onStarUpOrUnlockHero(cfg.id)}
                        className={`px-3 py-2 rounded-xl text-[0.6875rem] font-black tabular-nums whitespace-nowrap ${
                          canShard ? 'comic-btn comic-btn-emerald' : 'comic-btn comic-btn-slate opacity-75'
                        }`}
                      >
                        解锁 {h.shards}/{shardNeed}
                      </button>
                    )}
                  </div>
                </div>

                {/* 底部紧凑功能行：碎片进度 + 大图鉴详情入口 + 快捷升星 */}
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => openHeroSpotlight(cfg.id)}
                    className={`px-2.5 py-1 rounded-xl text-[0.625rem] font-black flex items-center gap-1 whitespace-nowrap ${
                      hasUnpickedTalent ? 'comic-btn comic-btn-emerald' : 'comic-btn comic-btn-slate text-sky-200'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>
                      {hasUnpickedTalent
                        ? '图鉴 · 天赋待选'
                        : h.unlocked
                        ? `图鉴详情${pickedTalentCount > 0 ? ` · 天赋${pickedTalentCount}/3` : ''}`
                        : '查看图鉴与技能'}
                    </span>
                  </button>

                  {h.unlocked ? (
                    <div className="flex items-center gap-2 flex-1 justify-end min-w-0">
                      <div className="hidden xs:block flex-1 max-w-[4.5rem] h-2 bg-[var(--fk-well)] rounded-full border border-[#080d18] overflow-hidden">
                        <div
                          className={`h-full ${canShard ? 'bg-amber-400' : 'bg-sky-400'}`}
                          style={{ width: `${shardPct}%` }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => onStarUpOrUnlockHero(cfg.id)}
                        className={`shrink-0 px-2.5 py-1 rounded-xl text-[0.625rem] font-black flex items-center gap-1 tabular-nums whitespace-nowrap ${
                          canShard ? 'comic-btn comic-btn-gold' : 'comic-btn comic-btn-slate text-slate-300'
                        }`}
                      >
                        <Star className="w-3 h-3" />
                        升星 {h.shards}/{shardNeed}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 flex-1 justify-end max-w-[8.75rem]">
                      <div className="flex-1 h-2 bg-[var(--fk-well)] rounded-full border border-[#080d18] overflow-hidden">
                        <div className="h-full bg-emerald-400" style={{ width: `${shardPct}%` }} />
                      </div>
                      <span className="text-[0.59375rem] font-black text-slate-300 tabular-nums shrink-0">
                        {shardPct}%
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ================= 6. 食材大图鉴详情窗（Spotlight Modal） ================= */}
      {inspectCfg && inspectSave && (() => {
        const cfg = inspectCfg;
        const h = inspectSave;
        const rStyle = RARITY_STYLES[cfg.rarity];
        const theme = RARITY_CARD_THEME[cfg.rarity] || RARITY_CARD_THEME.purple;
        const fStyle = FACTIONS[cfg.faction];
        const slotIdx = formation.indexOf(cfg.id);
        const inTeam = slotIdx >= 0;
        const slotDef = inTeam ? ALLY_SLOTS[slotIdx] : null;
        const starTier = h.unlocked ? FORMULAS.getStarTierInfo(h.stars) : null;
        const shardNeed = h.unlocked ? FORMULAS.getStarUpShards(h.stars) : cfg.unlockShards;
        const canShard = h.shards >= shardNeed;
        const stats = h.unlocked ? FORMULAS.getHeroStats(cfg.id, h, colInfo.bonus, activeBond) : null;
        const heroPreview = h.unlocked
          ? FORMULAS.previewHeroUpgrade(h.level, h.breakthrough, save.salt, save.wraps, upgradeMode)
          : null;
        const lvRefund = h.unlocked ? FORMULAS.calcHeroRebirthRefund(h) : { salt: 0, wraps: 0 };
        const eqRefund = h.unlocked ? FORMULAS.calcEquipRebirthRefundDetail(h.equip, h.equipTier) : { salt: 0, wraps: 0 };
        const totalRefundSalt = lvRefund.salt + eqRefund.salt;
        const totalRefundWraps = lvRefund.wraps + eqRefund.wraps;
        const canRebirth = h.unlocked && ((h.level || 1) > 1 || (h.breakthrough || 0) > 0 || eqRefund.salt > 0 || eqRefund.wraps > 0);

        const portalTarget = typeof document !== 'undefined'
          ? (document.getElementById('fridge-app-frame') || document.body)
          : null;
        if (!portalTarget) return null;

        return createPortal(
          <div
            onClick={closeHeroSpotlight}
            className="absolute inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-3"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[24.375rem] max-h-[86dvh] rounded-[1.625rem] comic-modal bg-[var(--fk-surface)] flex flex-col overflow-hidden animate-comic-pop"
            >
              {/* 顶部漫画高光立绘舞台 */}
              <div className={`relative px-4 pt-3.5 pb-3 bg-gradient-to-b ${theme.spotlightBg} border-b-[2.5px] border-[#080d18] overflow-hidden shrink-0`}>
                {/* 旋转漫画放射光线 */}
                <div
                  className="absolute left-1/2 top-1/2 w-[22.5rem] h-[22.5rem] pointer-events-none animate-sunburst"
                  style={{
                    background: `repeating-conic-gradient(${theme.rayColor} 0deg 14deg, transparent 14deg 30deg)`,
                  }}
                />

                {/* 顶部标签行 + 关闭按钮 */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`text-[0.625rem] px-2 py-0.5 rounded-lg border-2 border-[#080d18] shadow-[0_2px_0_#080d18] font-black ${rStyle.badge}`}>
                      {rStyle.label}将
                    </span>
                    <span className={`text-[0.625rem] px-2 py-0.5 rounded-lg border-2 border-[#080d18] font-black ${fStyle.bg} ${fStyle.color}`}>
                      {fStyle.name}
                    </span>
                    <span className="text-[0.625rem] px-2 py-0.5 rounded-lg bg-[var(--fk-surface-2)] border-2 border-[#080d18] text-slate-200 font-black">
                      {cfg.role}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={closeHeroSpotlight}
                    className="w-8 h-8 rounded-xl comic-btn comic-btn-slate flex items-center justify-center shrink-0"
                    aria-label="关闭食材图鉴"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* 大立绘展示舞台 */}
                <div className="relative z-10 flex flex-col items-center mt-2">
                  <div className="relative drop-shadow-[0_10px_14px_rgba(2,6,23,0.9)]">
                    <HeroAvatar id={cfg.id} size={104} className={h.unlocked ? 'animate-unit-idle' : 'grayscale opacity-65'} />
                    {!h.unlocked && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="px-2.5 py-1 rounded-xl bg-black/70 border-2 border-[#080d18] text-xs font-black text-slate-200 flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5" /> 未解锁
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-1.5 flex items-center justify-center gap-2 flex-wrap">
                    <h3 className="text-base font-black text-white comic-text-stroke">{cfg.name}</h3>
                    {h.unlocked && (
                      <span className="text-xs px-2 py-0.5 rounded-lg bg-amber-400 text-[#080d18] border-2 border-[#080d18] font-black tabular-nums">
                        Lv.{h.level}
                      </span>
                    )}
                    {h.unlocked && starTier && (
                      <span className={`text-[0.625rem] px-2 py-0.5 rounded-lg border-2 border-[#080d18] font-black ${starTier.badgeClass}`}>
                        {starTier.icon} {starTier.name} {h.stars}★
                      </span>
                    )}
                  </div>

                  {/* 四维核心属性格 */}
                  {stats && (
                    <div className="grid grid-cols-4 gap-1.5 w-full mt-2.5">
                      <div className="comic-inset rounded-xl py-1.5 px-1 text-center">
                        <div className="text-[0.5625rem] text-slate-400 font-bold">攻击</div>
                        <div className="text-[0.6875rem] font-black text-rose-300 tabular-nums">{formatNum(stats.atk)}</div>
                      </div>
                      <div className="comic-inset rounded-xl py-1.5 px-1 text-center">
                        <div className="text-[0.5625rem] text-slate-400 font-bold">生命</div>
                        <div className="text-[0.6875rem] font-black text-emerald-300 tabular-nums">{formatNum(stats.hp)}</div>
                      </div>
                      <div className="comic-inset rounded-xl py-1.5 px-1 text-center">
                        <div className="text-[0.5625rem] text-slate-400 font-bold">防御</div>
                        <div className="text-[0.6875rem] font-black text-sky-300 tabular-nums">{formatNum(stats.def || 0)}</div>
                      </div>
                      <div className="comic-inset rounded-xl py-1.5 px-1 text-center">
                        <div className="text-[0.5625rem] text-slate-400 font-bold">暴击</div>
                        <div className="text-[0.6875rem] font-black text-amber-300 tabular-nums">
                          {Math.round((stats.crit || 0.1) * 100)}%
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 中段可滚动详情内容 */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[var(--fk-surface)]">
                {/* 专属大招 */}
                <div className="p-2.5 rounded-2xl comic-inset space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-black ${rStyle.text}`}>必杀技 · 【{cfg.ultName}】</span>
                    {slotDef && (
                      <button
                        type="button"
                        onClick={() => {
                          closeHeroSpotlight();
                          onOpenFormation?.();
                        }}
                        className="px-2 py-0.5 rounded-lg comic-btn comic-btn-sky text-[0.59375rem] font-black flex items-center gap-1"
                      >
                        <LayoutGrid className="w-2.5 h-2.5" />
                        {slotDef.label} · 调位
                      </button>
                    )}
                  </div>
                  <p className="text-[0.6875rem] text-slate-200 leading-relaxed font-medium">{cfg.ultDesc}</p>
                </div>

                {/* 彩色星阶质变条 */}
                {h.unlocked && starTier && starTier.minStars >= 6 && (
                  <div className={`px-3 py-1.5 rounded-xl border-2 border-[#080d18] text-[0.625rem] font-black flex items-center justify-between gap-2 ${starTier.badgeClass}`}>
                    <span>{starTier.icon} {starTier.name}质变 ({h.stars}★)</span>
                    <span>{starTier.desc}</span>
                  </div>
                )}

                {/* 100 / 300 / 500 级突破被动 */}
                {cfg.passives && (
                  <div className="space-y-1.5">
                    <div className="text-[0.6875rem] font-black text-amber-200">突破被动里程碑</div>
                    <div className="space-y-1.5">
                      {cfg.passives.map((p) => {
                        const active = h.unlocked && h.level >= p.lv;
                        return (
                          <div
                            key={p.lv}
                            className={`p-2 rounded-xl border-2 border-[#080d18] ${
                              active ? 'bg-[var(--fk-tint-amber)] text-amber-100' : 'bg-[var(--fk-surface-2)] text-slate-400'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className={`text-[0.6875rem] font-black ${active ? 'text-amber-300' : 'text-slate-300'}`}>
                                Lv.{p.lv} · {p.name}
                              </span>
                              <span className={`text-[0.5625rem] px-1.5 py-[1px] rounded-md font-black ${
                                active ? 'bg-emerald-500 text-[#080d18]' : 'bg-slate-800 text-slate-400'
                              }`}>
                                {active ? '已激活' : '未解锁'}
                              </span>
                            </div>
                            <div className="text-[0.625rem] mt-0.5 leading-snug opacity-90">{p.desc}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 觉醒天赋树（已解锁可用） */}
                {h.unlocked && onSelectHeroTalent && (
                  <div className="p-2.5 rounded-2xl comic-card-sm bg-[var(--fk-surface-3)] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[0.6875rem] font-black text-purple-200 flex items-center gap-1">
                        <GitBranch className="w-3.5 h-3.5 text-purple-300" />
                        觉醒天赋树（免费随时切换）
                      </span>
                      <span className="text-[0.59375rem] text-slate-400 font-bold">
                        {cfg.frontPref ? '前排推荐右路' : '输出推荐左路'}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {HERO_TALENT_TIERS.map((tier) => {
                        const unlockedTier = (h.level || 1) >= tier.unlockLv;
                        const picked = h.talents?.[tier.key] || null;
                        const recChoice = cfg.frontPref ? 'b' : 'a';
                        return (
                          <div key={tier.key} className="space-y-1">
                            <div className="flex items-center justify-between text-[0.59375rem]">
                              <span className={`font-black ${unlockedTier ? 'text-amber-300' : 'text-slate-500'}`}>
                                {tier.title} (Lv.{tier.unlockLv})
                              </span>
                              {!unlockedTier && <span className="text-slate-500 font-bold">🔒 未达等级</span>}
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
                                    onClick={() => onSelectHeroTalent(cfg.id, tier.key, choice)}
                                    className={`text-left p-2 rounded-xl border-2 transition ${
                                      !unlockedTier
                                        ? 'border-[#080d18] bg-[var(--fk-surface-2)] text-slate-500 cursor-not-allowed'
                                        : selected
                                        ? `${br.style} border-amber-300 shadow-[0_2px_0_#080d18]`
                                        : 'border-[#080d18] bg-[var(--fk-surface-2)] text-slate-200 hover:bg-[var(--fk-surface-3)] active:translate-y-[1px]'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="text-[0.65625rem] font-black">{br.name}</span>
                                      <span className="text-[0.53125rem] px-1 rounded bg-slate-950/70 font-black">
                                        {selected ? '已选' : (recChoice === choice ? '推荐' : br.tag)}
                                      </span>
                                    </div>
                                    <div className="text-[0.59375rem] opacity-90 mt-0.5 leading-tight">{br.desc}</div>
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

                {/* 无损继承 & 无损重生工具区 */}
                {h.unlocked && (canRebirth || (onInheritHero && unlockedHeroes.length >= 2)) && (
                  <div className="p-2.5 rounded-2xl comic-inset space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      {onInheritHero && unlockedHeroes.length >= 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            setRebirthConfirm(false);
                            setShowInheritPicker((v) => !v);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-[0.65625rem] font-black flex items-center gap-1 ${
                            showInheritPicker ? 'comic-btn comic-btn-sky' : 'comic-btn comic-btn-slate text-sky-200'
                          }`}
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" /> 无损继承互换
                        </button>
                      )}
                      {canRebirth && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowInheritPicker(false);
                            setRebirthConfirm((v) => !v);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-[0.65625rem] font-black flex items-center gap-1 ${
                            rebirthConfirm ? 'comic-btn comic-btn-crimson' : 'comic-btn comic-btn-slate text-emerald-300'
                          }`}
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> 100% 无损重生
                        </button>
                      )}
                    </div>

                    {rebirthConfirm && canRebirth && (
                      <div className="p-2 rounded-xl bg-rose-950/90 border-2 border-[#080d18] flex items-center justify-between gap-2">
                        <div className="text-[0.625rem] font-black text-rose-100 flex items-center gap-1.5 flex-wrap tabular-nums">
                          <span>返还</span>
                          <span className="inline-flex items-center gap-0.5 text-amber-200">
                            <SaltIcon size={12} /> {formatNum(totalRefundSalt)}
                          </span>
                          {totalRefundWraps > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-sky-200">
                              <WrapIcon size={12} /> {totalRefundWraps}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onRebirthHero(cfg.id);
                              setRebirthConfirm(false);
                            }}
                            className="px-2.5 py-1 rounded-lg comic-btn comic-btn-crimson text-[0.625rem] font-black"
                          >
                            确认重生
                          </button>
                          <button
                            type="button"
                            onClick={() => setRebirthConfirm(false)}
                            className="px-2 py-1 rounded-lg comic-btn comic-btn-slate text-[0.625rem] font-black"
                          >
                            取消
                          </button>
                        </div>
                      </div>
                    )}

                    {showInheritPicker && onInheritHero && (
                      <div className="space-y-1.5 pt-1">
                        <div className="text-[0.625rem] font-black text-sky-200">
                          选择互换对象（等级 / 突破 / 厨具 / 词条全额互换，星级保留）：
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {unlockedHeroes
                            .filter((other) => other.id !== cfg.id)
                            .map((other) => {
                              const oh = save.heroes[other.id];
                              const oStyle = RARITY_STYLES[other.rarity];
                              return (
                                <button
                                  key={other.id}
                                  type="button"
                                  onClick={() => {
                                    onInheritHero(cfg.id, other.id);
                                    setShowInheritPicker(false);
                                  }}
                                  className={`px-2.5 py-1 rounded-xl comic-btn comic-btn-slate text-[0.625rem] font-black flex items-center gap-1 ${oStyle.border}`}
                                >
                                  <span>{other.shortName || other.name}</span>
                                  <span className="text-amber-300 tabular-nums">Lv.{oh?.level || 1}</span>
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 底部粘性 3D 养成操作栏 */}
              <div className="shrink-0 p-3 bg-[var(--fk-bar)] border-t-[2.5px] border-[#080d18] flex items-center gap-2">
                {h.unlocked && heroPreview ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onToggleDeploy(cfg.id)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-black whitespace-nowrap ${
                        inTeam ? 'comic-btn comic-btn-sky' : 'comic-btn comic-btn-slate'
                      }`}
                    >
                      {inTeam ? '下阵' : '上阵'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onStarUpOrUnlockHero(cfg.id)}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1 tabular-nums whitespace-nowrap ${
                        canShard ? 'comic-btn comic-btn-gold' : 'comic-btn comic-btn-slate opacity-80'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                      升星 {h.shards}/{shardNeed}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpgradeHero(cfg.id, upgradeMode)}
                      className={`flex-1 py-2 rounded-xl text-xs font-black flex flex-col items-center justify-center leading-tight whitespace-nowrap ${
                        heroPreview.needBt
                          ? (heroPreview.affordable ? 'comic-btn comic-btn-emerald' : 'comic-btn comic-btn-slate opacity-70')
                          : (heroPreview.affordable ? 'comic-btn comic-btn-gold' : 'comic-btn comic-btn-slate opacity-70')
                      }`}
                    >
                      <span>
                        {heroPreview.needBt
                          ? '立即突破'
                          : heroPreview.steps > 0
                          ? `升级 +${heroPreview.steps}`
                          : `升级 ${modeLabel}`}
                      </span>
                      <span className="text-[0.625rem] flex items-center gap-0.5 tabular-nums">
                        {heroPreview.needBt ? (
                          <>
                            <WrapIcon size={12} />
                            {heroPreview.totalWraps}
                          </>
                        ) : (
                          <>
                            <SaltIcon size={12} />
                            {formatNum(heroPreview.totalSalt)}
                          </>
                        )}
                      </span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => onStarUpOrUnlockHero(cfg.id)}
                    className={`w-full py-2.5 rounded-xl text-xs font-black tabular-nums ${
                      canShard ? 'comic-btn comic-btn-emerald' : 'comic-btn comic-btn-slate opacity-80'
                    }`}
                  >
                    {canShard ? `立即解锁 ${cfg.name} (${h.shards}/${shardNeed})` : `碎片不足 (${h.shards}/${shardNeed})`}
                  </button>
                )}
              </div>
            </div>
          </div>,
          portalTarget
        );
      })()}
    </>
  );
}
