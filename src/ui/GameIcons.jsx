import React from 'react';

// ============================================================================
// 原创粗描边美漫游戏 SVG 图标库（统一 #090e1a 墨线描边 + 卡通高光色块，零外链离线可用）
// ============================================================================

/** 食盐罐（核心金币货币） */
export const SaltIcon = ({ size = 18, className = '' }) => (
  <svg viewBox="0 0 36 36" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={`inline-block shrink-0 ${className}`} aria-hidden="true">
    {/* 金属多孔盐罐盖 */}
    <rect x="10" y="4" width="16" height="6" rx="2.5" fill="#cbd5e1" stroke="#090e1a" strokeWidth="2.4" />
    <circle cx="15" cy="7" r="1" fill="#334155" />
    <circle cx="18" cy="7" r="1" fill="#334155" />
    <circle cx="21" cy="7" r="1" fill="#334155" />
    {/* 饱满白瓷/玻璃盐罐身 */}
    <path d="M9 11 L27 11 L29 29 C29 31.5 27 33 24.5 33 L11.5 33 C9 33 7 31.5 7 29 Z" fill="#f8fafc" stroke="#090e1a" strokeWidth="2.5" strokeLinejoin="round" />
    {/* 经典深海蓝腰带标签 */}
    <path d="M8.2 17 L27.8 17 L28.4 26 L7.6 26 Z" fill="#0284c7" stroke="#090e1a" strokeWidth="1.8" />
    {/* 亮白高光条 */}
    <line x1="11.5" y1="13" x2="10.8" y2="29" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
    {/* 居中“盐”字晶粒菱形徽章 */}
    <polygon points="18,18.2 21.8,21.5 18,24.8 14.2,21.5" fill="#fef08a" stroke="#090e1a" strokeWidth="1.4" />
  </svg>
);

/** 保鲜膜卷（突破 / 进阶 / 洗炼核心材料） */
export const WrapIcon = ({ size = 18, className = '' }) => (
  <svg viewBox="0 0 36 36" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={`inline-block shrink-0 ${className}`} aria-hidden="true">
    {/* 拉出的半透明反光保鲜膜片 */}
    <path d="M18 11 L32 6 L33 19 L20 22 Z" fill="#bae6fd" fillOpacity="0.85" stroke="#090e1a" strokeWidth="2.2" strokeLinejoin="round" />
    <line x1="22" y1="12" x2="29" y2="10" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
    {/* 明黄卡通锯齿纸盒 */}
    <path d="M4 15 L23 11 L25 27 L6 31 Z" fill="#facc15" stroke="#090e1a" strokeWidth="2.4" strokeLinejoin="round" />
    {/* 红色锯齿裁切条 */}
    <path d="M5 15 L23 11.2 L23.5 15 L5.5 18.8 Z" fill="#ef4444" stroke="#090e1a" strokeWidth="1.6" strokeLinejoin="round" />
    {/* 左侧卷芯圆口 */}
    <ellipse cx="7.5" cy="23.5" rx="3.4" ry="5.5" transform="rotate(-10 7.5 23.5)" fill="#e0f2fe" stroke="#090e1a" strokeWidth="2" />
    <ellipse cx="7.5" cy="23.5" rx="1.4" ry="2.6" transform="rotate(-10 7.5 23.5)" fill="#0284c7" />
  </svg>
);

/** 四档冰箱保鲜盒专属厚描边漫画立绘（plastic / glass / vacuum / gold） */
export const BoxIcon = ({ type = 'plastic', size = 44, className = '' }) => {
  switch (type) {
    case 'glass':
      return (
        <svg viewBox="0 0 64 64" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={`inline-block shrink-0 ${className}`} aria-hidden="true">
          {/* 底部投影 */}
          <ellipse cx="32" cy="56" rx="22" ry="4" fill="#090e1a" opacity="0.35" />
          {/* 晶透冰蓝厚壁玻璃盒身 */}
          <path d="M10 26 L54 26 L49 52 C48.5 54 46.5 55 44 55 L20 55 C17.5 55 15.5 54 15 52 Z" fill="#38bdf8" stroke="#090e1a" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M14 29 L50 29 L46.5 49 L17.5 49 Z" fill="#bae6fd" opacity="0.6" />
          {/* 玻璃斜向高光 */}
          <path d="M19 32 L25 32 L21 48 L17 48 Z" fill="#ffffff" opacity="0.7" />
          <path d="M29 32 L32 32 L28 48 L25.5 48 Z" fill="#ffffff" opacity="0.45" />
          {/* 密封深蓝橡胶盒盖 + 四边卡扣 */}
          <rect x="6" y="16" width="52" height="11" rx="4" fill="#0284c7" stroke="#090e1a" strokeWidth="3.2" />
          <rect x="12" y="19" width="40" height="3.5" rx="1.5" fill="#7dd3fc" opacity="0.85" />
          {/* 左右卡扣 */}
          <rect x="5" y="23" width="8" height="10" rx="2.5" fill="#e0f2fe" stroke="#090e1a" strokeWidth="2.6" />
          <rect x="51" y="23" width="8" height="10" rx="2.5" fill="#e0f2fe" stroke="#090e1a" strokeWidth="2.6" />
          {/* 冰晶高光星 */}
          <path d="M47 10 L49 14 L53 16 L49 18 L47 22 L45 18 L41 16 L45 14 Z" fill="#fef08a" stroke="#090e1a" strokeWidth="1.5" />
        </svg>
      );

    case 'vacuum':
      return (
        <svg viewBox="0 0 64 64" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={`inline-block shrink-0 ${className}`} aria-hidden="true">
          <ellipse cx="32" cy="56" rx="22" ry="4" fill="#090e1a" opacity="0.4" />
          {/* 紫晶高压厚盒体 */}
          <path d="M10 26 L54 26 L50 52 C49.5 54 47 55 44 55 L20 55 C17 55 14.5 54 14 52 Z" fill="#9333ea" stroke="#090e1a" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M15 30 L49 30 L46 49 L18 49 Z" fill="#c084fc" opacity="0.45" />
          {/* 高压金属锁带 */}
          <rect x="27" y="26" width="10" height="29" fill="#581c87" stroke="#090e1a" strokeWidth="2.4" />
          {/* 紫电密封盖 */}
          <rect x="6" y="15" width="52" height="12" rx="4.5" fill="#c026d3" stroke="#090e1a" strokeWidth="3.2" />
          {/* 顶部真空抽气阀圆盘 */}
          <ellipse cx="32" cy="14" rx="11" ry="5" fill="#f5d0fe" stroke="#090e1a" strokeWidth="2.8" />
          <circle cx="32" cy="14" r="3.2" fill="#facc15" stroke="#090e1a" strokeWidth="2" />
          {/* 左右金属卡扣 */}
          <rect x="5" y="23" width="8" height="11" rx="2.5" fill="#f0abfc" stroke="#090e1a" strokeWidth="2.6" />
          <rect x="51" y="23" width="8" height="11" rx="2.5" fill="#f0abfc" stroke="#090e1a" strokeWidth="2.6" />
          {/* 能量闪电标记 */}
          <polygon points="33,31 28,41 32,41 30,49 37,38 33,38" fill="#fef08a" stroke="#090e1a" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );

    case 'gold':
      return (
        <svg viewBox="0 0 64 64" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={`inline-block shrink-0 ${className}`} aria-hidden="true">
          <ellipse cx="32" cy="57" rx="23" ry="4" fill="#090e1a" opacity="0.42" />
          {/* 顶部皇家小皇冠 */}
          <path d="M21 16 L24 6 L32 12 L40 6 L43 16 Z" fill="#fde047" stroke="#090e1a" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="32" cy="12" r="2.2" fill="#ef4444" />
          {/* 鎏金奢华宝箱盒身 */}
          <path d="M9 27 L55 27 L50 53 C49.5 55 47 56 44 56 L20 56 C17 56 14.5 55 14 53 Z" fill="#f59e0b" stroke="#090e1a" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M15 31 L49 31 L46 50 L18 50 Z" fill="#fef08a" opacity="0.4" />
          {/* 红宝石中轴锁扣 */}
          <rect x="26" y="27" width="12" height="29" fill="#b45309" stroke="#090e1a" strokeWidth="2.4" />
          {/* 皇金密封厚盖 */}
          <rect x="6" y="16" width="52" height="12" rx="4.5" fill="#fbbf24" stroke="#090e1a" strokeWidth="3.2" />
          <rect x="12" y="19" width="40" height="3.5" rx="1.5" fill="#fef9c3" opacity="0.9" />
          {/* 中央大红宝石锁 */}
          <polygon points="32,29 38,37 32,45 26,37" fill="#ef4444" stroke="#090e1a" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="32,32 35,37 32,41 29,37" fill="#fca5a5" />
          {/* 闪耀星芒 */}
          <path d="M53 7 L55 11 L59 13 L55 15 L53 19 L51 15 L47 13 L51 11 Z" fill="#ffffff" stroke="#090e1a" strokeWidth="1.3" />
          <circle cx="11" cy="11" r="2.4" fill="#fef08a" stroke="#090e1a" strokeWidth="1.2" />
        </svg>
      );

    case 'plastic':
    default:
      return (
        <svg viewBox="0 0 64 64" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={`inline-block shrink-0 ${className}`} aria-hidden="true">
          <ellipse cx="32" cy="56" rx="21" ry="4" fill="#090e1a" opacity="0.32" />
          {/* 经典半透明塑料盒身 */}
          <path d="M11 26 L53 26 L49 52 C48.5 54 46.5 55 44 55 L20 55 C17.5 55 15.5 54 15 52 Z" fill="#cbd5e1" stroke="#090e1a" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M16 31 L48 31 L45 49 L19 49 Z" fill="#f1f5f9" opacity="0.72" />
          <path d="M20 33 L24 33 L21.5 47 L18.5 47 Z" fill="#ffffff" opacity="0.85" />
          {/* 浅蓝灰塑料软盖 */}
          <rect x="7" y="17" width="50" height="10" rx="4" fill="#64748b" stroke="#090e1a" strokeWidth="3.2" />
          <rect x="13" y="20" width="38" height="3" rx="1.5" fill="#94a3b8" />
          {/* 盒身塑料笑脸贴纸 */}
          <rect x="24" y="36" width="16" height="10" rx="2.5" fill="#fef08a" stroke="#090e1a" strokeWidth="2" />
          <line x1="27" y1="40" x2="37" y2="40" stroke="#090e1a" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="27" y1="43" x2="34" y2="43" stroke="#090e1a" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
};

/** 四件厨具装备专属粗描边漫画图标（knife / wrap / foil / icepack） */
export const EquipIcon = ({ slotId = 'knife', size = 36, className = '' }) => {
  switch (slotId) {
    case 'knife':
      return (
        <svg viewBox="0 0 48 48" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={`inline-block shrink-0 ${className}`} aria-hidden="true">
          {/* 木纹刀柄 */}
          <path d="M8 34 L17 25 L22 30 L13 39 C11.5 40.5 9.5 40.5 8 39 C6.5 37.5 6.5 35.5 8 34 Z" fill="#b45309" stroke="#090e1a" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="11.5" cy="35.5" r="1.4" fill="#fef08a" />
          {/* 寒光厚背大菜刀刃 */}
          <path d="M16 24 L34 7 L43 16 L27 33 L18 28 Z" fill="#e2e8f0" stroke="#090e1a" strokeWidth="2.8" strokeLinejoin="round" />
          {/* 锋利亮白刃口 */}
          <path d="M27 33 L43 16 L39 14 L25 29 Z" fill="#ffffff" />
          {/* 刀背圆孔 */}
          <circle cx="34" cy="14" r="2.2" fill="#090e1a" />
          {/* 漫画闪光 */}
          <path d="M19 10 L20.5 13 L23.5 14.5 L20.5 16 L19 19 L17.5 16 L14.5 14.5 L17.5 13 Z" fill="#fde047" stroke="#090e1a" strokeWidth="1.2" />
        </svg>
      );

    case 'wrap':
      return (
        <svg viewBox="0 0 48 48" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={`inline-block shrink-0 ${className}`} aria-hidden="true">
          {/* 韧性保鲜膜生命大盾 */}
          <path d="M24 6 L40 12 L38 28 C37 36 31 41 24 44 C17 41 11 36 10 28 L8 12 Z" fill="#10b981" stroke="#090e1a" strokeWidth="3" strokeLinejoin="round" />
          <path d="M24 10 L36 15 L34.5 27 C33.8 33 29.5 37 24 39.5 C18.5 37 14.2 33 13.5 27 L12 15 Z" fill="#a7f3d0" opacity="0.85" />
          {/* 膜面光泽斜线 */}
          <path d="M16 16 L24 14 L18 32 L14 28 Z" fill="#ffffff" opacity="0.65" />
          {/* 治愈十字 */}
          <path d="M24 18 L24 32 M17 25 L31 25" stroke="#059669" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M24 18 L24 32 M17 25 L31 25" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'foil':
      return (
        <svg viewBox="0 0 48 48" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={`inline-block shrink-0 ${className}`} aria-hidden="true">
          {/* 银亮厚铝箔折叠胸甲 */}
          <path d="M14 9 L20 13 L28 13 L34 9 L42 16 L38 25 L35 23 L35 40 L13 40 L13 23 L10 25 L6 16 Z" fill="#94a3b8" stroke="#090e1a" strokeWidth="2.8" strokeLinejoin="round" />
          {/* 金属折面高光 */}
          <polygon points="15,15 24,18 24,38 15,38" fill="#e2e8f0" opacity="0.85" />
          <polygon points="24,18 33,15 33,38 24,38" fill="#cbd5e1" opacity="0.6" />
          {/* 护甲中线菱形徽章 */}
          <polygon points="24,20 29,26 24,32 19,26" fill="#38bdf8" stroke="#090e1a" strokeWidth="2" />
        </svg>
      );

    case 'icepack':
    default:
      return (
        <svg viewBox="0 0 48 48" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={`inline-block shrink-0 ${className}`} aria-hidden="true">
          {/* 冰蓝凝霜蓄冷冰袋 */}
          <rect x="8" y="10" width="32" height="30" rx="7" fill="#0ea5e9" stroke="#090e1a" strokeWidth="3" />
          {/* 顶部压边封口 */}
          <rect x="11" y="7" width="26" height="6" rx="2.5" fill="#bae6fd" stroke="#090e1a" strokeWidth="2.4" />
          {/* 内部冰霜光面 */}
          <rect x="12" y="15" width="24" height="21" rx="4" fill="#7dd3fc" opacity="0.7" />
          {/* 极速暴击雪花闪电 */}
          <polygon points="26,16 18,27 24,27 22,35 31,23 25,23" fill="#fef08a" stroke="#090e1a" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
  }
};
