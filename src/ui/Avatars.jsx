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

export const EnemyAvatar = ({ mode, zoneIdx, isBoss, size = 84 }) => {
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
      <path d="M24 36 L34 40 M56 36 L46 40" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="30" cy="43" r="4" fill="#fff" />
      <circle cx="50" cy="43" r="4" fill="#fff" />
      <circle cx="30" cy="43" r="2" fill="#0f172a" />
      <circle cx="50" cy="43" r="2" fill="#0f172a" />
      <path d="M28 56 Q40 48 52 56" fill="none" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
      {zoneIdx >= 3 && <polygon points="14,20 30,20 14,36" fill="#e0f2fe" opacity="0.75" />}
    </svg>
  );
};
