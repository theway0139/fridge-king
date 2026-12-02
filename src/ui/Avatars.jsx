import React from 'react';

// ============================================================================
// 自定义 SVG 角色与怪物图鉴 (INLINE SVG SPRITES)
// ============================================================================
export const HeroAvatar = ({ id, size = 48, className = '' }) => {
  switch (id) {
    case 'egg':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <ellipse cx="32" cy="35" rx="20" ry="25" fill="#fef3c7" stroke="#d97706" strokeWidth="3" />
          <path d="M22 18 L28 24 L24 30" fill="none" stroke="#b45309" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="25" cy="34" r="3" fill="#1e293b" />
          <circle cx="39" cy="34" r="3" fill="#1e293b" />
          <path d="M27 42 Q32 46 37 42" fill="none" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="20" y="10" width="24" height="9" rx="3" fill="#ef4444" />
          <text x="32" y="17" fontSize="6.5" fill="white" textAnchor="middle" fontWeight="bold">临期</text>
        </svg>
      );
    case 'zombie_meat':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <rect x="10" y="14" width="44" height="38" rx="6" fill="#991b1b" stroke="#38bdf8" strokeWidth="3.5" />
          <path d="M14 22 L50 22 M14 38 L50 38" stroke="#fca5a5" strokeWidth="3" strokeDasharray="6 4" opacity="0.7" />
          <polygon points="10,14 22,14 10,26" fill="#bae6fd" opacity="0.85" />
          <polygon points="54,52 40,52 54,38" fill="#bae6fd" opacity="0.85" />
          <circle cx="24" cy="31" r="3.5" fill="#fef08a" />
          <circle cx="40" cy="31" r="3.5" fill="#fef08a" />
          <path d="M23 43 L28 40 L33 43 L38 40 L42 43" fill="none" stroke="#fff" strokeWidth="2" />
        </svg>
      );
    case 'laoganma':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <rect x="18" y="8" width="28" height="10" rx="2" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
          <rect x="14" y="18" width="36" height="38" rx="8" fill="#991b1b" stroke="#f59e0b" strokeWidth="2.5" />
          <rect x="17" y="25" width="30" height="22" rx="3" fill="#fef2f2" />
          <circle cx="32" cy="34" r="7" fill="#fde68a" stroke="#b91c1c" strokeWidth="1.5" />
          <circle cx="29.5" cy="33" r="1.2" fill="#1e293b" />
          <circle cx="34.5" cy="33" r="1.2" fill="#1e293b" />
          <path d="M29 37 Q32 39 35 37" fill="none" stroke="#1e293b" strokeWidth="1.5" />
          <text x="32" y="45" fontSize="6" fill="#dc2626" textAnchor="middle" fontWeight="bold">辣帝</text>
        </svg>
      );
    case 'half_onion':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <path d="M32 8 C16 18 12 36 16 50 C22 56 42 56 48 50 C52 36 48 18 32 8 Z" fill="#a855f7" stroke="#581c87" strokeWidth="2.5" />
          <path d="M32 14 C20 22 18 36 22 47 C26 51 38 51 42 47 C46 36 44 22 32 14 Z" fill="#f3e8ff" />
          <circle cx="25" cy="34" r="3" fill="#1e293b" />
          <circle cx="39" cy="34" r="3" fill="#1e293b" />
          <path d="M25 38 L24 46" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M39 38 L40 46" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'shaken_cola':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <rect x="20" y="14" width="24" height="42" rx="5" fill="#ef4444" stroke="#991b1b" strokeWidth="2.5" />
          <rect x="22" y="10" width="20" height="5" rx="2" fill="#cbd5e1" />
          <path d="M20 28 Q32 22 44 28 L44 36 Q32 30 20 36 Z" fill="#ffffff" />
          <circle cx="26" cy="43" r="2.5" fill="#1e293b" />
          <circle cx="38" cy="43" r="2.5" fill="#1e293b" />
          <path d="M24 7 L20 2 M32 6 L32 1 M40 7 L44 2" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'sprouted_potato':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <path d="M32 18 Q28 8 22 10 M32 18 Q36 6 43 9" fill="none" stroke="#84cc16" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="32" cy="38" rx="20" ry="16" fill="#ca8a04" stroke="#713f12" strokeWidth="2.5" />
          <circle cx="24" cy="36" r="3" fill="#1e293b" />
          <circle cx="40" cy="36" r="3" fill="#1e293b" />
          <circle cx="44" cy="44" r="3" fill="#a3e635" opacity="0.8" />
          <path d="M28 43 Q32 40 36 43" fill="none" stroke="#1e293b" strokeWidth="2" />
        </svg>
      );
    case 'expired_yogurt':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <polygon points="16,20 48,20 43,54 21,54" fill="#f8fafc" stroke="#38bdf8" strokeWidth="2.5" />
          <path d="M14 20 Q32 11 50 20 Z" fill="#38bdf8" />
          <circle cx="26" cy="36" r="2.8" fill="#0f172a" />
          <circle cx="38" cy="36" r="2.8" fill="#0f172a" />
          <path d="M28 44 Q32 48 36 44" fill="none" stroke="#0f172a" strokeWidth="2" />
          <circle cx="45" cy="14" r="3" fill="#a3e635" />
        </svg>
      );
    case 'withered_scallion':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className}>
          <path d="M26 54 L28 24 Q28 12 18 10" fill="none" stroke="#22c55e" strokeWidth="6" strokeLinecap="round" />
          <path d="M36 54 L36 22 Q36 10 46 12" fill="none" stroke="#4ade80" strokeWidth="6" strokeLinecap="round" />
          <rect x="24" y="42" width="16" height="14" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
          <circle cx="29" cy="48" r="1.8" fill="#1e293b" />
          <circle cx="35" cy="48" r="1.8" fill="#1e293b" />
        </svg>
      );
    default:
      return null;
  }
};

// ============================================================================
// 模块化怪物表情 + 质感配饰组件
// ============================================================================
const MonsterFace = ({ mood = 'angry', y = 44 }) => {
  switch (mood) {
    case 'menacing':
      return (
        <g>
          <path d={`M23 ${y - 8} L34 ${y - 3} M57 ${y - 8} L46 ${y - 3}`} stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="30" cy={y} rx="4.5" ry="3.8" fill="#fef08a" stroke="#0f172a" strokeWidth="1.5" />
          <ellipse cx="50" cy={y} rx="4.5" ry="3.8" fill="#fef08a" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="30.5" cy={y} r="1.8" fill="#dc2626" />
          <circle cx="49.5" cy={y} r="1.8" fill="#dc2626" />
          <path d={`M27 ${y + 11} L33 ${y + 8} L40 ${y + 12} L47 ${y + 8} L53 ${y + 11}`} fill="none" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case 'smug':
      return (
        <g>
          <path d={`M24 ${y - 5} Q30 ${y - 8} 35 ${y - 4} M45 ${y - 4} Q50 ${y - 8} 56 ${y - 5}`} fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="30" cy={y} r="3.6" fill="#fff" stroke="#0f172a" strokeWidth="1.4" />
          <circle cx="50" cy={y} r="3.6" fill="#fff" stroke="#0f172a" strokeWidth="1.4" />
          <circle cx="31" cy={y} r="1.7" fill="#0f172a" />
          <circle cx="51" cy={y} r="1.7" fill="#0f172a" />
          <path d={`M31 ${y + 10} Q42 ${y + 14} 50 ${y + 7}`} fill="none" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );
    case 'dizzy':
      return (
        <g>
          <circle cx="30" cy={y} r="4.5" fill="#fff" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="50" cy={y} r="4.5" fill="#fff" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="29" cy={y - 1} r="1.6" fill="#0f172a" />
          <circle cx="51" cy={y + 1} r="1.6" fill="#0f172a" />
          <path d={`M30 ${y + 11} Q35 ${y + 7} 40 ${y + 11} T50 ${y + 11}`} fill="none" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case 'chill':
      return (
        <g>
          <line x1="25" y1={y - 1} x2="35" y2={y - 1} stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
          <line x1="45" y1={y - 1} x2="55" y2={y - 1} stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
          <circle cx="30" cy={y + 1} r="2" fill="#0f172a" />
          <circle cx="50" cy={y + 1} r="2" fill="#0f172a" />
          <path d={`M33 ${y + 10} Q40 ${y + 13} 47 ${y + 10}`} fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case 'angry':
    default:
      return (
        <g>
          <path d={`M24 ${y - 7} L34 ${y - 3} M56 ${y - 7} L46 ${y - 3}`} stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="30" cy={y} r="4" fill="#fff" stroke="#0f172a" strokeWidth="1.4" />
          <circle cx="50" cy={y} r="4" fill="#fff" stroke="#0f172a" strokeWidth="1.4" />
          <circle cx="30" cy={y} r="2" fill="#0f172a" />
          <circle cx="50" cy={y} r="2" fill="#0f172a" />
          <path d={`M29 ${y + 12} Q40 ${y + 5} 51 ${y + 12}`} fill="none" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );
  }
};

const MonsterAccessory = ({ accessory, isBoss, cycleIdx = 0 }) => (
  <g>
    {cycleIdx >= 1 && (
      <circle cx="40" cy="44" r="36" fill="none" stroke={cycleIdx >= 3 ? '#f43f5e' : cycleIdx >= 2 ? '#38bdf8' : '#c084fc'} strokeWidth="2" strokeDasharray="5 4" opacity="0.7" />
    )}
    {(isBoss || accessory === 'crown') && (
      <path d="M24 18 L31 7 L40 15 L49 7 L56 18 Z" fill="#facc15" stroke="#92400e" strokeWidth="2.2" strokeLinejoin="round" />
    )}
    {accessory === 'horn' && (
      <g>
        <path d="M22 22 L14 10 L28 18 Z" fill="#fde047" stroke="#713f12" strokeWidth="2" />
        <path d="M58 22 L66 10 L52 18 Z" fill="#fde047" stroke="#713f12" strokeWidth="2" />
      </g>
    )}
    {accessory === 'frost' && (
      <g opacity="0.85">
        <polygon points="15,24 27,20 20,33" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.2" />
        <polygon points="65,58 53,62 60,48" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.2" />
      </g>
    )}
    {accessory === 'mold' && (
      <g>
        <circle cx="22" cy="28" r="4" fill="#a3e635" opacity="0.9" />
        <circle cx="57" cy="31" r="3" fill="#84cc16" opacity="0.85" />
        <circle cx="54" cy="24" r="2" fill="#bef264" />
      </g>
    )}
    {accessory === 'chili' && (
      <path d="M56 18 Q68 14 66 28 Q62 24 56 23 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
    )}
    {accessory === 'steam' && (
      <g stroke="#cbd5e1" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.75">
        <path d="M26 14 Q23 9 27 5" />
        <path d="M54 14 Q57 9 53 5" />
      </g>
    )}
    {accessory === 'crack' && (
      <path d="M48 24 L43 32 L49 36 L44 43" fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
    )}
    {accessory === 'sparkles' && (
      <g fill="#fef08a">
        <circle cx="16" cy="22" r="2.2" />
        <circle cx="64" cy="24" r="2.6" />
        <circle cx="62" cy="60" r="1.8" />
      </g>
    )}
  </g>
);

// ============================================================================
// 专属温区大 Boss & 大扫除 Boss 精绘 SVG
// ============================================================================
const renderBespokeBoss = (shape, size, cycleIdx = 0) => {
  switch (shape) {
    case 'boss_douban':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size}>
          <MonsterAccessory accessory="chili" isBoss cycleIdx={cycleIdx} />
          <rect x="24" y="18" width="32" height="9" rx="3" fill="#dc2626" stroke="#450a0a" strokeWidth="2.5" />
          <path d="M18 27 Q12 46 18 66 Q40 73 62 66 Q68 46 62 27 Z" fill="#991b1b" stroke="#450a0a" strokeWidth="3" />
          <rect x="21" y="34" width="38" height="26" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
          <path d="M18 29 Q28 36 36 29 Q48 37 62 29" fill="none" stroke="#f97316" strokeWidth="3.5" strokeLinecap="round" />
          <MonsterFace mood="menacing" y={46} />
        </svg>
      );
    case 'boss_vinegar':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size}>
          <MonsterAccessory accessory="steam" isBoss cycleIdx={cycleIdx} />
          <rect x="30" y="14" width="20" height="12" rx="3" fill="#b45309" stroke="#1c1917" strokeWidth="2.5" />
          <ellipse cx="40" cy="48" rx="25" ry="24" fill="#292524" stroke="#d97706" strokeWidth="3" />
          <rect x="25" y="36" width="30" height="22" rx="4" fill="#fef08a" stroke="#92400e" strokeWidth="2" />
          <MonsterFace mood="menacing" y={46} />
        </svg>
      );
    case 'boss_broccoli':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size}>
          <MonsterAccessory isBoss cycleIdx={cycleIdx} />
          <rect x="31" y="50" width="18" height="22" rx="5" fill="#86efac" stroke="#14532d" strokeWidth="3" />
          <circle cx="24" cy="36" r="14" fill="#15803d" stroke="#052e16" strokeWidth="2.8" />
          <circle cx="56" cy="36" r="14" fill="#15803d" stroke="#052e16" strokeWidth="2.8" />
          <circle cx="40" cy="27" r="16" fill="#22c55e" stroke="#052e16" strokeWidth="2.8" />
          <circle cx="40" cy="42" r="18" fill="#16a34a" stroke="#052e16" strokeWidth="2.8" />
          <MonsterFace mood="menacing" y={42} />
        </svg>
      );
    case 'boss_durian':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size}>
          <MonsterAccessory isBoss cycleIdx={cycleIdx} />
          <polygon
            points="40,14 46,22 57,18 57,29 68,34 62,45 69,55 58,59 57,70 46,66 40,74 34,66 23,70 22,59 11,55 18,45 12,34 23,29 23,18 34,22"
            fill="#ca8a04"
            stroke="#422006"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <ellipse cx="40" cy="45" rx="20" ry="20" fill="#eab308" />
          <MonsterFace mood="menacing" y={44} />
        </svg>
      );
    case 'boss_pork':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size}>
          <MonsterAccessory accessory="steam" isBoss cycleIdx={cycleIdx} />
          <rect x="13" y="22" width="54" height="46" rx="10" fill="#9a3412" stroke="#431407" strokeWidth="3.2" />
          <rect x="16" y="25" width="48" height="10" rx="5" fill="#ea580c" opacity="0.85" />
          <rect x="16" y="49" width="48" height="7" rx="3" fill="#fed7aa" opacity="0.65" />
          <ellipse cx="26" cy="28" rx="6" ry="2.2" fill="#4ade80" />
          <ellipse cx="52" cy="29" rx="5" ry="2" fill="#22c55e" />
          <MonsterFace mood="menacing" y={44} />
        </svg>
      );
    case 'boss_stew':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size}>
          <MonsterAccessory accessory="mold" isBoss cycleIdx={cycleIdx} />
          <path d="M12 36 L68 36 L62 68 Q40 74 18 68 Z" fill="#27272a" stroke="#09090b" strokeWidth="3" />
          <ellipse cx="40" cy="36" rx="28" ry="8" fill="#7e22ce" stroke="#18181b" strokeWidth="2.5" />
          <circle cx="28" cy="33" r="4.5" fill="#a3e635" />
          <circle cx="50" cy="34" r="3.5" fill="#c084fc" />
          <MonsterFace mood="menacing" y={52} />
        </svg>
      );
    case 'boss_dumpling':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size}>
          <MonsterAccessory accessory="frost" isBoss cycleIdx={cycleIdx} />
          <path d="M10 52 C12 24 28 18 40 18 C52 18 68 24 70 52 C68 66 56 70 40 70 C24 70 12 66 10 52 Z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="3.2" />
          <path d="M22 25 Q26 32 30 23 Q36 31 40 22 Q44 31 50 23 Q54 32 58 25" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
          <MonsterFace mood="menacing" y={46} />
        </svg>
      );
    case 'boss_hairtail':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size}>
          <MonsterAccessory accessory="frost" isBoss cycleIdx={cycleIdx} />
          <path d="M14 58 Q18 22 44 20 Q66 20 68 42 Q64 66 36 68 Q22 68 14 58 Z" fill="#64748b" stroke="#0f172a" strokeWidth="3" />
          <path d="M24 30 L56 30 M20 42 L60 42 M22 54 L56 54" stroke="#bae6fd" strokeWidth="2" opacity="0.65" />
          <MonsterFace mood="menacing" y={44} />
        </svg>
      );
    case 'boss_iceblock':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size}>
          <MonsterAccessory isBoss cycleIdx={cycleIdx} />
          <polygon points="16,24 32,16 62,20 68,44 60,68 22,70 12,48" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="18,26 36,20 26,42" fill="#e0f2fe" opacity="0.6" />
          <polygon points="62,22 52,40 66,44" fill="#bae6fd" opacity="0.55" />
          <path d="M26 24 L34 38 L28 56 M54 24 L48 44 L56 62" stroke="#f0f9ff" strokeWidth="1.8" fill="none" opacity="0.7" />
          <MonsterFace mood="menacing" y={46} />
        </svg>
      );
    case 'boss_icedragon':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size}>
          <MonsterAccessory isBoss cycleIdx={cycleIdx} />
          <polygon points="18,28 8,14 26,20" fill="#7dd3fc" stroke="#1e1b4b" strokeWidth="2.2" />
          <polygon points="62,28 72,14 54,20" fill="#7dd3fc" stroke="#1e1b4b" strokeWidth="2.2" />
          <path d="M16 32 L40 16 L64 32 L60 64 L40 72 L20 64 Z" fill="#312e81" stroke="#38bdf8" strokeWidth="3" strokeLinejoin="round" />
          <path d="M24 58 L32 66 L40 60 L48 66 L56 58" fill="none" stroke="#e0f2fe" strokeWidth="2.6" />
          <MonsterFace mood="menacing" y={42} />
        </svg>
      );
    case 'boss_ironhand':
      return (
        <svg viewBox="0 0 80 80" width={size} height={size}>
          <MonsterAccessory isBoss cycleIdx={cycleIdx} />
          <rect x="20" y="18" width="9" height="24" rx="4.5" fill="#fbbf24" stroke="#7f1d1d" strokeWidth="2.2" />
          <rect x="30" y="14" width="9" height="28" rx="4.5" fill="#fbbf24" stroke="#7f1d1d" strokeWidth="2.2" />
          <rect x="40" y="15" width="9" height="27" rx="4.5" fill="#fbbf24" stroke="#7f1d1d" strokeWidth="2.2" />
          <rect x="50" y="20" width="9" height="22" rx="4.5" fill="#fbbf24" stroke="#7f1d1d" strokeWidth="2.2" />
          <rect x="18" y="34" width="44" height="34" rx="10" fill="#f43f5e" stroke="#4c0519" strokeWidth="3" />
          <MonsterFace mood="menacing" y={50} />
        </svg>
      );
    default:
      return null;
  }
};

// ============================================================================
// 10 套模块化食材怪物轮廓骨架
// ============================================================================
const renderModularShape = (monster) => {
  const { shape = 'can', primary = '#f59e0b', secondary = '#fde68a', accent = '#ffffff' } = monster;
  switch (shape) {
    case 'pouch':
      return (
        <g>
          <path d="M18 18 L62 18 L58 68 L22 68 Z" fill={primary} stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M18 18 L24 14 L30 18 L36 14 L42 18 L48 14 L54 18 L62 18" fill={secondary} stroke="#0f172a" strokeWidth="2" />
          <rect x="25" y="26" width="30" height="10" rx="3" fill={secondary} opacity="0.85" />
        </g>
      );
    case 'bottle':
      return (
        <g>
          <rect x="31" y="12" width="18" height="12" rx="3" fill={accent} stroke="#0f172a" strokeWidth="2.6" />
          <path d="M26 24 L54 24 L60 36 L60 66 Q60 70 55 70 L25 70 Q20 70 20 66 L20 36 Z" fill={primary} stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" />
          <rect x="24" y="36" width="32" height="22" rx="4" fill={secondary} opacity="0.9" />
        </g>
      );
    case 'leaf':
      return (
        <g>
          <path d="M40 14 C62 20 68 46 56 64 C46 72 34 72 24 64 C12 46 18 20 40 14 Z" fill={primary} stroke="#0f172a" strokeWidth="3.2" />
          <path d="M40 18 L40 66 M40 34 L54 28 M40 46 L26 38" stroke={secondary} strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
        </g>
      );
    case 'berry':
      return (
        <g>
          <path d="M30 22 L40 13 L50 22" fill="none" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M40 20 C60 20 66 36 58 56 C52 68 28 68 22 56 C14 36 20 20 40 20 Z" fill={primary} stroke="#0f172a" strokeWidth="3.2" />
          <circle cx="24" cy="36" r="2" fill={secondary} />
          <circle cx="56" cy="40" r="2" fill={secondary} />
          <circle cx="38" cy="60" r="2" fill={secondary} />
        </g>
      );
    case 'bowl':
      return (
        <g>
          <ellipse cx="40" cy="34" rx="26" ry="12" fill={secondary} stroke="#0f172a" strokeWidth="2.6" />
          <path d="M14 34 L66 34 C64 58 54 68 40 68 C26 68 16 58 14 34 Z" fill={primary} stroke="#0f172a" strokeWidth="3.2" />
          <path d="M22 56 L58 56" stroke={accent} strokeWidth="3" strokeLinecap="round" opacity="0.8" />
        </g>
      );
    case 'meat':
      return (
        <g>
          <rect x="13" y="22" width="54" height="44" rx="14" fill={primary} stroke="#0f172a" strokeWidth="3.2" />
          <path d="M18 32 Q40 26 62 32 M18 54 Q40 60 62 54" stroke={secondary} strokeWidth="3.5" fill="none" opacity="0.75" />
          <circle cx="55" cy="30" r="4" fill={accent} />
        </g>
      );
    case 'dumpling':
      return (
        <g>
          <path d="M12 52 C14 26 26 20 40 20 C54 20 66 26 68 52 C66 64 54 68 40 68 C26 68 14 64 12 52 Z" fill={primary} stroke="#0f172a" strokeWidth="3.2" />
          <path d="M24 26 Q32 32 40 24 Q48 32 56 26" fill="none" stroke={secondary} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case 'ice':
      return (
        <g>
          <rect x="36" y="58" width="8" height="14" rx="3" fill={accent} stroke="#0f172a" strokeWidth="2" />
          <polygon points="22,18 58,18 64,46 54,62 26,62 16,46" fill={primary} stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="24,22 38,22 26,38" fill={secondary} opacity="0.75" />
        </g>
      );
    case 'sponge':
      return (
        <g>
          <rect x="14" y="20" width="52" height="48" rx="8" fill={primary} stroke="#0f172a" strokeWidth="3.2" />
          <rect x="14" y="20" width="52" height="12" rx="6" fill={secondary} stroke="#0f172a" strokeWidth="2.4" />
          <circle cx="23" cy="56" r="2.5" fill={accent} opacity="0.7" />
          <circle cx="56" cy="54" r="3" fill={accent} opacity="0.7" />
        </g>
      );
    case 'can':
    default:
      return (
        <g>
          <rect x="16" y="20" width="48" height="48" rx="10" fill={primary} stroke="#0f172a" strokeWidth="3.2" />
          <ellipse cx="40" cy="22" rx="22" ry="5" fill={secondary} stroke="#0f172a" strokeWidth="2.2" />
          <rect x="18" y="34" width="44" height="22" fill={secondary} opacity="0.35" />
        </g>
      );
  }
};

export const EnemyAvatar = ({ mode, zoneIdx = 0, isBoss = false, size = 84, monster = null }) => {
  // 每日 Boss：深夜饿死鬼
  if (mode === 'dailyBoss') {
    return (
      <svg viewBox="0 0 96 96" width={size} height={size}>
        <defs>
          <radialGradient id="hungryGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="48" cy="48" r="46" fill="url(#hungryGlow)" />
        <path d="M20 76 C16 40 24 14 48 14 C72 14 80 40 76 76 L66 68 L56 78 L48 68 L40 78 L30 68 Z" fill="#312e81" stroke="#c084fc" strokeWidth="3" />
        <ellipse cx="35" cy="40" rx="6" ry="8" fill="#fef08a" />
        <ellipse cx="61" cy="40" rx="6" ry="8" fill="#fef08a" />
        <circle cx="35" cy="41" r="3" fill="#dc2626" />
        <circle cx="61" cy="41" r="3" fill="#dc2626" />
        <path d="M30 56 Q48 70 66 56 Q48 62 30 56 Z" fill="#ef4444" stroke="#fca5a5" strokeWidth="2" />
        <path d="M36 58 L38 63 M48 60 L48 65 M60 58 L58 63" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  // 专属精绘大 Boss
  if (monster?.shape?.startsWith('boss_')) {
    const bossSvg = renderBespokeBoss(monster.shape, size, monster.cycleIdx || 0);
    if (bossSvg) return bossSvg;
  }

  // 模块化怪物造型（配置表驱动）
  if (monster) {
    const faceY = monster.shape === 'bowl' ? 47 : monster.shape === 'bottle' ? 46 : 44;
    return (
      <svg viewBox="0 0 80 80" width={size} height={size}>
        {renderModularShape(monster)}
        <MonsterFace mood={monster.mood} y={faceY} />
        <MonsterAccessory accessory={monster.accessory} isBoss={isBoss} cycleIdx={monster.cycleIdx || 0} />
      </svg>
    );
  }

  // 兜底兼容
  const colors = mode === 'tower'
    ? ['#ec4899', '#8b5cf6', '#06b6d4', '#f59e0b', '#ef4444']
    : ['#f59e0b', '#10b981', '#f97316', '#06b6d4', '#38bdf8'];
  const c = colors[zoneIdx % colors.length];
  return (
    <svg viewBox="0 0 80 80" width={size} height={size}>
      {isBoss && (
        <path d="M22 18 L30 8 L40 16 L50 8 L58 18 Z" fill="#facc15" stroke="#b45309" strokeWidth="2.5" />
      )}
      <rect x="14" y="20" width="52" height="48" rx={isBoss ? 12 : 20} fill={c} stroke="#0f172a" strokeWidth="3.5" />
      <MonsterFace mood="angry" y={43} />
    </svg>
  );
};
