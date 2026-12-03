import React from 'react';

// ============================================================================
// 高精拟人化主角团 SVG 立绘（80×80 粗描边漫画风，统一朝右迎战姿态）
// ============================================================================
export const HeroAvatar = ({ id, size = 48, className = '' }) => {
  switch (id) {
    // 0. 主角：临期鸡蛋（热血红头带 + 裂纹蛋壳 + 金色煎蛋锅铲 + 小战靴）
    case 'egg':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 飘扬的红头带尾端（朝左飞扬，制造向右冲锋动态） */}
          <path d="M22 25 L6 19 L11 26 L5 31 L22 30 Z" fill="#dc2626" stroke="#0f172a" strokeWidth="2.4" strokeLinejoin="round" />
          {/* 脚丫小短靴 */}
          <ellipse cx="30" cy="69" rx="6.5" ry="4" fill="#b45309" stroke="#0f172a" strokeWidth="2.5" />
          <ellipse cx="47" cy="69" rx="6.5" ry="4" fill="#b45309" stroke="#0f172a" strokeWidth="2.5" />
          {/* 主体圆润蛋身 */}
          <path d="M38 12 C54 12 62 32 60 51 C58 63 49 68 38 68 C26 68 18 62 17 50 C16 32 23 12 38 12 Z" fill="#fef3c7" stroke="#0f172a" strokeWidth="3.2" />
          {/* 立体背光阴影 + 左侧蛋壳高光 */}
          <path d="M24 58 C29 64 46 65 55 56 C52 65 44 67 38 67 C30 67 25 63 24 58 Z" fill="#f59e0b" opacity="0.45" />
          <ellipse cx="28" cy="34" rx="4" ry="8" transform="rotate(-14 28 34)" fill="#ffffff" opacity="0.7" />
          {/* 临期壳裂纹 */}
          <path d="M23 36 L29 41 L25 46 L31 49" fill="none" stroke="#92400e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          {/* 热血红色「临期」头带 */}
          <path d="M20 26 Q39 20 57 26 L58 34 Q39 28 19 34 Z" fill="#ef4444" stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" />
          <text x="39" y="30.5" fontSize="7.5" fill="#fef08a" textAnchor="middle" fontWeight="900">临期</text>
          {/* 朝右霸气眉眼 + 热血嘴角 */}
          <path d="M31 39 L40 42 M54 39 L46 42" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="36" cy="45" r="3.4" fill="#0f172a" />
          <circle cx="50" cy="45" r="3.4" fill="#0f172a" />
          <circle cx="37.2" cy="43.8" r="1.2" fill="#ffffff" />
          <circle cx="51.2" cy="43.8" r="1.2" fill="#ffffff" />
          <ellipse cx="30" cy="50" rx="3" ry="1.6" fill="#fb7185" opacity="0.65" />
          <ellipse cx="54" cy="50" rx="3" ry="1.6" fill="#fb7185" opacity="0.65" />
          <path d="M38 52 Q44 56 50 51" fill="none" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
          {/* 右手高举金色锅铲 */}
          <path d="M58 47 L67 36" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M58 47 L67 36" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M64 25 L75 31 L71 40 L60 34 Z" fill="#fbbf24" stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="65" y1="30" x2="70" y2="33" stroke="#92400e" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="59" cy="48" r="4.2" fill="#fde68a" stroke="#0f172a" strokeWidth="2.2" />
        </svg>
      );

    // 1. 冻成砖的僵尸肉（红将·锁血狂战：硬核五花肉战砖 + 冰棱护肩 + 冻骨巨棒 + 燃魂金瞳）
    case 'zombie_meat':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 背后冲锋寒气披风/冰刺 */}
          <polygon points="14,22 6,12 22,16" fill="#7dd3fc" stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="10,40 3,34 15,35" fill="#bae6fd" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
          {/* 粗壮战靴（扎马步朝右） */}
          <rect x="20" y="62" width="12" height="9" rx="4" fill="#1e293b" stroke="#0f172a" strokeWidth="2.4" />
          <rect x="44" y="62" width="13" height="9" rx="4" fill="#1e293b" stroke="#0f172a" strokeWidth="2.4" />
          {/* 冰砖五花肉身躯 */}
          <rect x="13" y="18" width="46" height="46" rx="8" fill="#991b1b" stroke="#0f172a" strokeWidth="3.2" />
          {/* 肥瘦相间雪花纹理 */}
          <path d="M16 28 Q36 24 56 28 L56 34 Q36 30 16 34 Z" fill="#fecaca" opacity="0.72" />
          <path d="M16 48 Q36 52 56 48 L56 54 Q36 58 16 54 Z" fill="#fca5a5" opacity="0.58" />
          {/* 极寒冻霜角甲 */}
          <polygon points="13,18 33,18 13,37" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.8" opacity="0.92" />
          <polygon points="59,18 45,18 59,30" fill="#e0f2fe" opacity="0.75" />
          <polygon points="59,64 43,64 59,50" fill="#7dd3fc" opacity="0.82" />
          {/* 凶悍狂战斜眉 + 燃金双目 + 锯齿獠牙 */}
          <path d="M24 34 L36 38 M52 34 L42 38" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="31" cy="41" rx="4.5" ry="3.8" fill="#fef08a" stroke="#0f172a" strokeWidth="1.6" />
          <ellipse cx="47" cy="41" rx="4.5" ry="3.8" fill="#fef08a" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="32.5" cy="41" r="1.8" fill="#dc2626" />
          <circle cx="48.5" cy="41" r="1.8" fill="#dc2626" />
          <path d="M27 52 L32 48 L37 53 L43 48 L48 53 L52 50" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          {/* 右手巨型冻骨大棒 */}
          <g transform="rotate(14 64 44)">
            <rect x="61" y="18" width="9" height="36" rx="4" fill="#f1f5f9" stroke="#0f172a" strokeWidth="2.6" />
            <circle cx="62" cy="18" r="5" fill="#e0f2fe" stroke="#0f172a" strokeWidth="2.4" />
            <circle cx="69" cy="18" r="5" fill="#e0f2fe" stroke="#0f172a" strokeWidth="2.4" />
            <polygon points="60,26 71,24 68,35 61,33" fill="#38bdf8" opacity="0.65" />
          </g>
          <circle cx="59" cy="48" r="5" fill="#b91c1c" stroke="#0f172a" strokeWidth="2.4" />
        </svg>
      );

    // 2. 老干妈女帝（红将·核心辅助：帝王金冠 + 红油大披风 + 御用辣勺 + 霸气女王眼）
    case 'laoganma':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 烈焰红油大披风（向左飘扬） */}
          <path d="M22 30 Q6 40 8 64 L28 60 Z" fill="#b91c1c" stroke="#0f172a" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M14 55 Q20 50 26 54" stroke="#fbbf24" strokeWidth="2" fill="none" />
          {/* 帝王凤冠 */}
          <path d="M25 18 L29 7 L38 14 L46 6 L51 18 Z" fill="#facc15" stroke="#0f172a" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="38" cy="14" r="2.2" fill="#ef4444" />
          {/* 红色经典罐盖 */}
          <rect x="21" y="17" width="34" height="10" rx="3" fill="#dc2626" stroke="#0f172a" strokeWidth="2.8" />
          <line x1="25" y1="21" x2="51" y2="21" stroke="#fca5a5" strokeWidth="1.8" opacity="0.7" />
          {/* 玻璃辣酱罐身 */}
          <rect x="18" y="27" width="40" height="41" rx="9" fill="#7f1d1d" stroke="#0f172a" strokeWidth="3.2" />
          {/* 金边皇家标签 */}
          <rect x="21" y="33" width="34" height="28" rx="4" fill="#fef2f2" stroke="#f59e0b" strokeWidth="2.2" />
          {/* 女王微眯霸气面容 */}
          <circle cx="39" cy="44" r="9.5" fill="#fde68a" stroke="#b91c1c" strokeWidth="1.8" />
          <path d="M33 41 L38 42.5 M46 41 L41 42.5" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
          <circle cx="36" cy="44.5" r="1.6" fill="#0f172a" />
          <circle cx="43.5" cy="44.5" r="1.6" fill="#0f172a" />
          <path d="M37 48.5 Q40 50.5 43 48" fill="none" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" />
          <text x="38" y="59" fontSize="7" fill="#dc2626" textAnchor="middle" fontWeight="900">辣帝</text>
          {/* 右手高举滴辣油的御用金勺 */}
          <path d="M58 46 L68 28" stroke="#0f172a" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M58 46 L68 28" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="69" cy="24" rx="6.5" ry="4.5" transform="rotate(-20 69 24)" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.3" />
          <path d="M66 24 Q70 21 73 25 Q70 28 66 24 Z" fill="#dc2626" />
          <circle cx="71" cy="34" r="2.2" fill="#ef4444" />
          <circle cx="58" cy="48" r="4.2" fill="#fde68a" stroke="#0f172a" strokeWidth="2.2" />
        </svg>
      );

    // 3. 半颗洋葱（红将·全体控制/献祭：立体紫皮白心切面 + 冲天绿芽 + 双瀑布飙泪 + 催泪葱弹）
    case 'half_onion':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 冲天绿芽呆毛 */}
          <path d="M37 16 Q32 5 26 7 M39 16 Q42 4 49 7" fill="none" stroke="#22c55e" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M37 16 Q32 5 26 7 M39 16 Q42 4 49 7" fill="none" stroke="#86efac" strokeWidth="1.6" strokeLinecap="round" />
          {/* 脚丫 */}
          <ellipse cx="29" cy="69" rx="5.5" ry="3.5" fill="#7e22ce" stroke="#0f172a" strokeWidth="2.2" />
          <ellipse cx="47" cy="69" rx="5.5" ry="3.5" fill="#7e22ce" stroke="#0f172a" strokeWidth="2.2" />
          {/* 紫色洋葱外皮 */}
          <path d="M38 14 C19 23 13 42 18 59 C24 67 52 67 58 59 C63 42 57 23 38 14 Z" fill="#9333ea" stroke="#0f172a" strokeWidth="3.2" />
          {/* 切开年轮白心 */}
          <path d="M39 20 C25 27 21 43 25 56 C30 62 49 62 54 56 C58 43 53 27 39 20 Z" fill="#f3e8ff" stroke="#a855f7" strokeWidth="2" />
          <path d="M39 26 C30 31 27 43 30 52 C34 57 46 57 49 52 C52 43 49 31 39 26 Z" fill="#ffffff" opacity="0.8" />
          {/* 委屈催泪大眼 + 瀑布双泪柱 */}
          <path d="M28 45 L24 63 M50 45 L54 63" stroke="#38bdf8" strokeWidth="4.5" strokeLinecap="round" opacity="0.88" />
          <path d="M28 45 L25 60 M50 45 L53 60" stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="32" cy="42" rx="4.2" ry="4.8" fill="#0f172a" />
          <ellipse cx="48" cy="42" rx="4.2" ry="4.8" fill="#0f172a" />
          <circle cx="33.5" cy="40.2" r="1.6" fill="#ffffff" />
          <circle cx="49.5" cy="40.2" r="1.6" fill="#ffffff" />
          <path d="M36 53 Q40 49 44 53" fill="none" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
          {/* 右手高举冒烟催泪弹 */}
          <circle cx="65" cy="39" r="8" fill="#6b21a8" stroke="#0f172a" strokeWidth="2.5" />
          <circle cx="63" cy="36" r="2.2" fill="#e9d5ff" opacity="0.8" />
          <path d="M67 31 Q71 25 74 27" fill="none" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="75" cy="27" r="2.4" fill="#ef4444" />
        </svg>
      );

    // 4. 摇晃过的冰可乐（红将·单体核爆：高压鼓胀易拉罐 + 炫酷冰蓝护目镜 + 狂喷气泡白沫）
    case 'shaken_cola':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 高压喷涌白沫与冰蓝水花 */}
          <path d="M31 15 L23 4 M39 13 L40 2 M47 15 L56 4" stroke="#bae6fd" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="29" cy="11" r="4.5" fill="#f8fafc" stroke="#38bdf8" strokeWidth="1.6" />
          <circle cx="40" cy="9" r="5.5" fill="#ffffff" stroke="#38bdf8" strokeWidth="1.6" />
          <circle cx="50" cy="12" r="4" fill="#f8fafc" stroke="#38bdf8" strokeWidth="1.6" />
          {/* 底部运动鞋 */}
          <ellipse cx="30" cy="69" rx="6" ry="3.8" fill="#0f172a" />
          <ellipse cx="49" cy="69" rx="6" ry="3.8" fill="#0f172a" />
          {/* 略微鼓胀的高压红罐身（前倾战斗姿态） */}
          <path d="M22 20 Q16 42 22 64 Q39 68 56 64 Q62 42 56 20 Z" fill="#ef4444" stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" />
          {/* 金属拉环罐顶 */}
          <ellipse cx="39" cy="20" rx="16.5" ry="4.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2.4" />
          {/* 经典白色浪花飘带 */}
          <path d="M19 42 Q39 33 59 42 L58 51 Q39 42 20 51 Z" fill="#ffffff" />
          {/* 炫酷冰蓝护目镜（朝右偏置） */}
          <rect x="24" y="29" width="34" height="10" rx="5" fill="#0f172a" />
          <rect x="27" y="31" width="12" height="6" rx="3" fill="#38bdf8" />
          <rect x="43" y="31" width="12" height="6" rx="3" fill="#38bdf8" />
          <line x1="29" y1="32.5" x2="34" y2="32.5" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="45" y1="32.5" x2="50" y2="32.5" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
          {/* 嚣张歪嘴笑 */}
          <path d="M35 55 Q43 60 51 54" fill="none" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
          {/* 蓄力高压拳套 */}
          <circle cx="64" cy="47" r="6.2" fill="#f59e0b" stroke="#0f172a" strokeWidth="2.5" />
          <path d="M62 45 L67 45" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    // 5. 发芽土豆（橙将·毒伤杀手：荧光毒芽 + 狡黠反派眉眼 + 剧毒试管权杖）
    case 'sprouted_potato':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 荧光绿毒芽触角 */}
          <path d="M34 24 Q26 10 18 13 M42 24 Q48 8 58 12" fill="none" stroke="#65a30d" strokeWidth="5" strokeLinecap="round" />
          <path d="M34 24 Q26 10 18 13 M42 24 Q48 8 58 12" fill="none" stroke="#bef264" strokeWidth="2" strokeLinecap="round" />
          <circle cx="17" cy="13" r="3.5" fill="#a3e635" stroke="#0f172a" strokeWidth="1.8" />
          <circle cx="59" cy="12" r="4" fill="#a3e635" stroke="#0f172a" strokeWidth="1.8" />
          {/* 小脚 */}
          <ellipse cx="29" cy="67" rx="5.5" ry="3.5" fill="#713f12" stroke="#0f172a" strokeWidth="2.2" />
          <ellipse cx="47" cy="67" rx="5.5" ry="3.5" fill="#713f12" stroke="#0f172a" strokeWidth="2.2" />
          {/* 胖圆土豆身躯 */}
          <path d="M38 23 C56 23 63 35 61 50 C59 63 48 67 36 66 C21 65 14 55 15 43 C16 30 24 23 38 23 Z" fill="#ca8a04" stroke="#0f172a" strokeWidth="3.2" />
          {/* 斑点与发青毒斑 */}
          <circle cx="24" cy="36" r="2.8" fill="#854d0e" opacity="0.65" />
          <circle cx="24" cy="54" r="4.5" fill="#84cc16" opacity="0.6" />
          <circle cx="52" cy="55" r="4" fill="#a3e635" opacity="0.7" />
          {/* 狡黠坏笑眉眼（朝右） */}
          <path d="M29 37 L38 40 M53 37 L44 40" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="34" cy="43" r="3.6" fill="#fef08a" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="48" cy="43" r="3.6" fill="#fef08a" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="35.2" cy="43" r="1.6" fill="#0f172a" />
          <circle cx="49.2" cy="43" r="1.6" fill="#0f172a" />
          <path d="M34 53 Q42 57 51 51" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          {/* 右手荧光毒液烧瓶 */}
          <g transform="rotate(12 65 47)">
            <rect x="61" y="34" width="7" height="8" rx="1.5" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
            <circle cx="64.5" cy="49" r="8" fill="#84cc16" stroke="#0f172a" strokeWidth="2.4" />
            <circle cx="62" cy="47" r="2.2" fill="#ecfccb" />
          </g>
        </svg>
      );

    // 6. 过期酸奶（橙将·奶妈/破防：鼓包锡纸盖 + 治愈十字发卡 + 蓝白吸管法杖 + 益生菌泡泡）
    case 'expired_yogurt':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 漂浮活性益生菌泡泡 */}
          <circle cx="20" cy="18" r="3.5" fill="#86efac" stroke="#15803d" strokeWidth="1.4" />
          <circle cx="57" cy="14" r="4.2" fill="#a3e635" stroke="#15803d" strokeWidth="1.4" />
          {/* 小脚 */}
          <ellipse cx="30" cy="68" rx="5" ry="3.2" fill="#0284c7" stroke="#0f172a" strokeWidth="2.2" />
          <ellipse cx="46" cy="68" rx="5" ry="3.2" fill="#0284c7" stroke="#0f172a" strokeWidth="2.2" />
          {/* 经典梯形酸奶杯身 */}
          <polygon points="18,28 58,28 52,66 24,66" fill="#f8fafc" stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="21,49 55,49 52,64 24,64" fill="#bae6fd" opacity="0.7" />
          {/* 发酵鼓包蓝锡纸盖 */}
          <path d="M14 29 Q38 11 62 29 Z" fill="#38bdf8" stroke="#0f172a" strokeWidth="2.8" strokeLinejoin="round" />
          {/* 奶妈红十字小徽章 */}
          <circle cx="38" cy="21" r="5.5" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M38 18 L38 24 M35 21 L41 21" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" />
          {/* 温柔眯眼笑脸 */}
          <path d="M29 42 Q33 38 37 42 M44 42 Q48 38 52 42" fill="none" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="28" cy="46" rx="2.8" ry="1.5" fill="#fda4af" />
          <ellipse cx="52" cy="46" rx="2.8" ry="1.5" fill="#fda4af" />
          <path d="M36 49 Q40 53 45 49" fill="none" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
          {/* 右手超大弯头吸管法杖 */}
          <path d="M58 55 L65 26 L73 22" fill="none" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M58 55 L65 26 L73 22" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="74" cy="21" r="3" fill="#bef264" stroke="#0f172a" strokeWidth="1.6" />
        </svg>
      );

    // 7. 干瘪小葱（紫将·献祭挂件：热血白头带双葱叶 + 葱白身躯 + 悲壮中二眼 + 冲锋小木剑）
    case 'withered_scallion':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 飘扬白头带尾 */}
          <path d="M26 42 L13 38 L16 44 L11 48 L26 46 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
          {/* 左右双葱叶 */}
          <path d="M33 48 C30 30 28 16 17 12" fill="none" stroke="#0f172a" strokeWidth="11" strokeLinecap="round" />
          <path d="M33 48 C30 30 28 16 17 12" fill="none" stroke="#16a34a" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M44 48 C46 28 48 15 58 13" fill="none" stroke="#0f172a" strokeWidth="11" strokeLinecap="round" />
          <path d="M44 48 C46 28 48 15 58 13" fill="none" stroke="#4ade80" strokeWidth="6.5" strokeLinecap="round" />
          {/* 葱白根须小脚 */}
          <path d="M32 66 L29 72 M38 67 L38 73 M45 66 L48 72" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
          {/* 洁白葱白身体 */}
          <rect x="26" y="41" width="25" height="26" rx="9" fill="#f8fafc" stroke="#0f172a" strokeWidth="3" />
          {/* 必胜白红头带 */}
          <rect x="26" y="41" width="25" height="6.5" rx="2" fill="#ef4444" stroke="#0f172a" strokeWidth="1.8" />
          {/* 视死如归的热血表情 */}
          <path d="M31 51 L37 53 M47 51 L41 53" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="34.5" cy="55.5" r="2.2" fill="#0f172a" />
          <circle cx="44" cy="55.5" r="2.2" fill="#0f172a" />
          <path d="M36 61 L42 61" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
          {/* 右手冲锋小木剑 */}
          <path d="M52 54 L70 38" stroke="#0f172a" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M52 54 L70 38" stroke="#d97706" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M54 47 L61 54" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    // 8. 三天老卤猪蹄（红将·前排护盾/反伤坦：油亮酱色猪蹄 + 晶莹肉冻厚盾 + 坚毅粗眉）
    case 'braised_trotter':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 战靴 */}
          <ellipse cx="26" cy="69" rx="6.5" ry="3.8" fill="#451a03" stroke="#0f172a" strokeWidth="2.4" />
          <ellipse cx="44" cy="69" rx="6.5" ry="3.8" fill="#451a03" stroke="#0f172a" strokeWidth="2.4" />
          {/* 顶部露出的大骨头 */}
          <rect x="29" y="10" width="12" height="14" rx="4" fill="#fef3c7" stroke="#0f172a" strokeWidth="2.6" />
          <circle cx="30" cy="11" r="4.5" fill="#fefce8" stroke="#0f172a" strokeWidth="2.4" />
          <circle cx="40" cy="11" r="4.5" fill="#fefce8" stroke="#0f172a" strokeWidth="2.4" />
          {/* 酱红油亮大猪蹄身躯 */}
          <path d="M16 26 C16 18 52 18 54 28 C58 45 54 64 36 66 C18 66 12 52 16 26 Z" fill="#9a3412" stroke="#0f172a" strokeWidth="3.2" />
          {/* 焦糖卤汁高光 */}
          <path d="M21 28 Q34 22 47 28" fill="none" stroke="#fb923c" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
          <ellipse cx="24" cy="36" rx="3.2" ry="6" transform="rotate(-15 24 36)" fill="#fed7aa" opacity="0.55" />
          {/* 坚毅重甲粗眉 + 严肃眼神 */}
          <path d="M23 36 L34 39 M48 36 L39 39" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="29" cy="43" r="3.4" fill="#fef08a" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="44" cy="43" r="3.4" fill="#fef08a" stroke="#0f172a" strokeWidth="1.6" />
          <circle cx="30.2" cy="43" r="1.5" fill="#0f172a" />
          <circle cx="45.2" cy="43" r="1.5" fill="#0f172a" />
          <path d="M31 53 L43 52" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
          {/* 右手持晶莹胶原肉冻大盾牌 */}
          <path d="M54 27 L73 31 L71 54 L62 64 L52 54 Z" fill="#fde68a" stroke="#0f172a" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M57 32 L69 35 L67 51 L62 58 L56 51 Z" fill="#f59e0b" opacity="0.65" />
          <line x1="60" y1="36" x2="65" y2="41" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.85" />
        </svg>
      );

    // 9. 隔夜冷米饭（紫将·前排减伤/降攻：青边白瓷碗 + 冻成硬块冷饭团 + 银色铁勺）
    case 'cold_rice':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 碗底脚丫 */}
          <ellipse cx="30" cy="69" rx="5.5" ry="3.2" fill="#334155" stroke="#0f172a" strokeWidth="2.2" />
          <ellipse cx="48" cy="69" rx="5.5" ry="3.2" fill="#334155" stroke="#0f172a" strokeWidth="2.2" />
          {/* 结成冰硬棱角方块的隔夜米饭山 */}
          <polygon points="18,40 24,20 40,15 56,21 60,40" fill="#f8fafc" stroke="#0f172a" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="24,22 36,18 30,34" fill="#e0f2fe" opacity="0.75" />
          {/* 米粒纹理与冰硬裂纹 */}
          <path d="M44 21 L41 29 L46 33" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
          <circle cx="30" cy="27" r="1.5" fill="#94a3b8" />
          <circle cx="50" cy="29" r="1.5" fill="#94a3b8" />
          {/* 白瓷碗身 + 蓝花边 */}
          <path d="M14 40 L64 40 C62 58 52 67 39 67 C26 67 16 58 14 40 Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M18 47 L60 47" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
          {/* 硬扛呆萌坚定表情 */}
          <path d="M27 51 L35 53 M51 51 L43 53" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="32" cy="56" r="2.6" fill="#0f172a" />
          <circle cx="46" cy="56" r="2.6" fill="#0f172a" />
          <line x1="36" y1="61" x2="43" y2="61" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
          {/* 右手硬顶小铁勺 */}
          <path d="M60 50 L70 30" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M60 50 L70 30" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="71" cy="26" rx="5.5" ry="7" transform="rotate(20 71 26)" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2.2" />
        </svg>
      );

    // 10. 特辣芥末管（红将·切后排刺客/沉默：翠绿芥末软管忍者 + 蒙面斜眼 + 毒辣绿刃）
    case 'wasabi_tube':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 飘扬的暗绿忍者头巾尾 */}
          <path d="M24 24 L8 17 L13 24 L6 30 L24 29 Z" fill="#14532d" stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
          {/* 疾风忍者小鞋 */}
          <ellipse cx="29" cy="69" rx="5.5" ry="3.4" fill="#14532d" stroke="#0f172a" strokeWidth="2.2" />
          <ellipse cx="49" cy="69" rx="5.5" ry="3.4" fill="#14532d" stroke="#0f172a" strokeWidth="2.2" />
          {/* 尾部压扁折痕 */}
          <rect x="24" y="11" width="28" height="7" rx="2" fill="#bef264" stroke="#0f172a" strokeWidth="2.4" />
          {/* 翠绿芥末软管身体 */}
          <path d="M22 18 L54 18 L50 61 L26 61 Z" fill="#65a30d" stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" />
          {/* 白色螺旋小尖盖（底部/斜侧） */}
          <rect x="33" y="61" width="10" height="6" rx="2" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.2" />
          {/* 忍者蒙面头带与犀利红眸 */}
          <rect x="22" y="25" width="32" height="14" rx="2" fill="#14532d" stroke="#0f172a" strokeWidth="2.2" />
          <rect x="26" y="28" width="25" height="8" rx="3" fill="#ecfccb" />
          <path d="M29 30 L37 32 M49 30 L41 32" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="34" cy="33" r="2" fill="#dc2626" />
          <circle cx="45" cy="33" r="2" fill="#dc2626" />
          {/* 管身「辣」字腰带 */}
          <rect x="25" y="45" width="26" height="10" rx="3" fill="#fef08a" stroke="#0f172a" strokeWidth="1.8" />
          <text x="38" y="52.5" fontSize="7" fill="#14532d" textAnchor="middle" fontWeight="900">芥末</text>
          {/* 右手毒辣绿雾苦无短刃 */}
          <path d="M52 46 L73 36 L67 48 Z" fill="#a3e635" stroke="#0f172a" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="71" cy="31" r="2.8" fill="#bef264" opacity="0.85" />
          <circle cx="74" cy="43" r="2.2" fill="#84cc16" opacity="0.85" />
        </svg>
      );

    // 11. 陈年黑豆瓣（橙将·灼烧引爆/副C：暗红陶罐 + 辣椒火纹 + 烈焰红油火把）
    case 'aged_douban':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 脚丫 */}
          <ellipse cx="28" cy="69" rx="5.5" ry="3.5" fill="#450a0a" stroke="#0f172a" strokeWidth="2.2" />
          <ellipse cx="47" cy="69" rx="5.5" ry="3.5" fill="#450a0a" stroke="#0f172a" strokeWidth="2.2" />
          {/* 陶罐木塞盖 + 红绳 */}
          <rect x="25" y="14" width="26" height="10" rx="3" fill="#b45309" stroke="#0f172a" strokeWidth="2.6" />
          <line x1="23" y1="24" x2="53" y2="24" stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" />
          {/* 厚重暗红豆瓣酱缸 */}
          <path d="M21 25 C12 38 14 58 24 66 L52 66 C62 58 64 38 55 25 Z" fill="#7f1d1d" stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" />
          {/* 溢出滚烫辣油 */}
          <path d="M21 26 Q28 35 35 27 Q44 37 55 26" fill="none" stroke="#f97316" strokeWidth="4" strokeLinecap="round" />
          {/* 狂热烈焰双眸 + 咧嘴 */}
          <path d="M25 38 L35 42 M51 38 L42 42" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
          <circle cx="31" cy="44" r="3.6" fill="#fef08a" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="46" cy="44" r="3.6" fill="#fef08a" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="32" cy="44" r="1.6" fill="#dc2626" />
          <circle cx="47" cy="44" r="1.6" fill="#dc2626" />
          <path d="M31 54 Q39 59 48 53" fill="none" stroke="#fde68a" strokeWidth="2.6" strokeLinecap="round" />
          {/* 右手高举烈焰红油火把 */}
          <path d="M57 50 L67 34" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
          <path d="M57 50 L67 34" stroke="#92400e" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M67 16 C75 23 75 33 67 36 C59 33 60 24 67 16 Z" fill="#f97316" stroke="#0f172a" strokeWidth="2.2" />
          <path d="M67 22 C71 26 71 32 67 34 C63 32 64 26 67 22 Z" fill="#fef08a" />
        </svg>
      );

    // 12. 半瓶生抽（紫将·怒气充电/提鲜辅：琥珀黑玻璃酱油瓶 + 金色闪电头饰 + 能量滴）
    case 'half_soysauce':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 脚丫 */}
          <ellipse cx="30" cy="69" rx="5" ry="3.2" fill="#1c1917" stroke="#0f172a" strokeWidth="2.2" />
          <ellipse cx="46" cy="69" rx="5" ry="3.2" fill="#1c1917" stroke="#0f172a" strokeWidth="2.2" />
          {/* 红色翻盖瓶嘴 */}
          <rect x="31" y="10" width="14" height="10" rx="3" fill="#dc2626" stroke="#0f172a" strokeWidth="2.5" />
          {/* 玻璃瓶肩与瓶身（上半透明下半酱油） */}
          <path d="M29 20 L47 20 L55 34 L55 64 Q55 67 50 67 L26 67 Q21 67 21 64 L21 34 Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="3" strokeLinejoin="round" />
          {/* 半瓶浓黑生抽液面 */}
          <path d="M22 41 Q38 37 54 41 L54 64 Q54 66 50 66 L26 66 Q22 66 22 64 Z" fill="#292524" />
          {/* 金黄提鲜标签 + 微笑表情 */}
          <rect x="24" y="42" width="28" height="20" rx="3" fill="#fef3c7" stroke="#d97706" strokeWidth="1.8" />
          <circle cx="33" cy="49" r="2.4" fill="#0f172a" />
          <circle cx="44" cy="49" r="2.4" fill="#0f172a" />
          <path d="M35 55 Q39 59 43 55" fill="none" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
          {/* 充能金色大闪电徽章（右上方） */}
          <polygon points="62,15 53,31 61,31 56,46 72,26 63,26" fill="#facc15" stroke="#0f172a" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="67" cy="47" r="3" fill="#fde047" stroke="#0f172a" strokeWidth="1.6" />
        </svg>
      );

    // 13. 冰镇半个西瓜（红将·全体冰冻/控场法核：红瓤翠皮半圆瓜 + 霜雪皇冠 + 冰沙弹幕）
    case 'iced_watermelon':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 霜雪冰皇冠 */}
          <path d="M26 24 L31 12 L39 20 L47 12 L52 24 Z" fill="#7dd3fc" stroke="#0f172a" strokeWidth="2.4" strokeLinejoin="round" />
          {/* 脚丫 */}
          <ellipse cx="29" cy="69" rx="5.5" ry="3.4" fill="#15803d" stroke="#0f172a" strokeWidth="2.2" />
          <ellipse cx="48" cy="69" rx="5.5" ry="3.4" fill="#15803d" stroke="#0f172a" strokeWidth="2.2" />
          {/* 翠绿瓜皮外弧 */}
          <path d="M12 38 C12 61 25 68 39 68 C53 68 65 61 65 38 Z" fill="#16a34a" stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" />
          {/* 浅白瓜皮内圈 */}
          <path d="M16 39 C16 57 26 63 39 63 C52 63 61 57 61 39 Z" fill="#dcfce7" />
          {/* 鲜红冰镇瓜瓤 + 冰霜高光 */}
          <path d="M19 39 C19 54 27 59 39 59 C51 59 58 54 58 39 Z" fill="#f43f5e" stroke="#be123c" strokeWidth="1.5" />
          <path d="M12 38 Q38 25 65 38 Z" fill="#fb7185" stroke="#0f172a" strokeWidth="2.8" strokeLinejoin="round" />
          {/* 西瓜籽 */}
          <ellipse cx="26" cy="44" rx="1.6" ry="2.6" fill="#0f172a" />
          <ellipse cx="52" cy="45" rx="1.6" ry="2.6" fill="#0f172a" />
          {/* 冰冷霸气表情（朝右） */}
          <path d="M29 44 L36 46 M49 44 L42 46" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="34" cy="49" r="3" fill="#e0f2fe" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="46" cy="49" r="3" fill="#e0f2fe" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="35" cy="49" r="1.4" fill="#0284c7" />
          <circle cx="47" cy="49" r="1.4" fill="#0284c7" />
          <path d="M36 55 Q40 53 45 55" fill="none" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
          {/* 右侧悬浮冰晶弹幕 */}
          <polygon points="71,22 76,28 71,34 66,28" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.8" />
          <polygon points="71,43 75,48 71,53 67,48" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.6" />
        </svg>
      );

    // 14. 独头老蒜王（橙将·重伤克奶/副坦：胖白紫纹独头蒜 + 霸气胡须 + 蒜瓣重锤）
    case 'aged_garlic':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 战靴 */}
          <ellipse cx="27" cy="69" rx="6" ry="3.5" fill="#6b21a8" stroke="#0f172a" strokeWidth="2.2" />
          <ellipse cx="46" cy="69" rx="6" ry="3.5" fill="#6b21a8" stroke="#0f172a" strokeWidth="2.2" />
          {/* 蒜尖发髻 */}
          <path d="M37 10 C35 18 22 25 18 42 C15 58 24 66 37 66 C50 66 58 58 56 42 C53 25 40 18 37 10 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" />
          {/* 淡紫蒜皮纹理 */}
          <path d="M26 29 Q23 46 27 63 M47 29 Q51 46 47 63" fill="none" stroke="#c084fc" strokeWidth="2.2" opacity="0.6" />
          {/* 霸气浓白眉与大胡子 */}
          <path d="M23 39 L35 42 M51 39 L40 42" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="30" cy="45" r="3" fill="#0f172a" />
          <circle cx="44" cy="45" r="3" fill="#0f172a" />
          <circle cx="31" cy="44" r="1" fill="#ffffff" />
          <circle cx="45" cy="44" r="1" fill="#ffffff" />
          <path d="M25 53 Q37 49 49 53 Q44 63 37 60 Q30 63 25 53 Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
          {/* 右手翠绿蒜毒重锤 */}
          <path d="M56 50 L66 35" stroke="#0f172a" strokeWidth="4.6" strokeLinecap="round" />
          <path d="M56 50 L66 35" stroke="#92400e" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="59" y="19" width="16" height="13" rx="4" transform="rotate(24 67 25)" fill="#86efac" stroke="#0f172a" strokeWidth="2.5" />
          <circle cx="71" cy="18" r="2.6" fill="#4ade80" opacity="0.85" />
        </svg>
      );

    // 15. 铁皮午餐肉（红将·叠攻战神/持久核心：蓝黄铁皮方罐头 + 卷起铁盖 + 双刀肉片）
    case 'canned_spam':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 战靴 */}
          <rect x="20" y="62" width="12" height="8" rx="3.5" fill="#1e3a8a" stroke="#0f172a" strokeWidth="2.4" />
          <rect x="44" y="62" width="12" height="8" rx="3.5" fill="#1e3a8a" stroke="#0f172a" strokeWidth="2.4" />
          {/* 卷起掀开的金属拉环盖 + 露出的粉红肉砖头顶 */}
          <rect x="17" y="17" width="42" height="10" rx="3" fill="#fb7185" stroke="#0f172a" strokeWidth="2.6" />
          <path d="M16 18 Q24 8 36 12 L42 18" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2.4" strokeLinejoin="round" />
          {/* 经典蓝铁皮方罐体 */}
          <rect x="15" y="25" width="46" height="40" rx="5" fill="#1d4ed8" stroke="#0f172a" strokeWidth="3.2" />
          {/* 经典明黄战神腰带标签 */}
          <rect x="18" y="34" width="40" height="22" rx="3" fill="#facc15" stroke="#0f172a" strokeWidth="2" />
          {/* 热血战神粗眉大眼 */}
          <path d="M24 38 L34 41 M52 38 L42 41" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
          <circle cx="30" cy="44" r="3.4" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="46" cy="44" r="3.4" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="31.2" cy="44" r="1.6" fill="#0f172a" />
          <circle cx="47.2" cy="44" r="1.6" fill="#0f172a" />
          <path d="M32 52 Q38 56 46 51" fill="none" stroke="#991b1b" strokeWidth="2.6" strokeLinecap="round" />
          {/* 右手亮银切片菜刀 */}
          <path d="M59 49 L66 43" stroke="#0f172a" strokeWidth="4.6" strokeLinecap="round" />
          <path d="M62 24 L76 28 L72 45 L61 42 Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="72" y1="29" x2="69" y2="41" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    // 16. 剩半包辣条（紫将·高速连击/暴击辅：火红撕口零食袋 + 窜出油亮辣条 + 嚣张墨镜）
    case 'half_latiao':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }} className={className}>
          {/* 疾驰跑鞋 */}
          <ellipse cx="27" cy="69" rx="6" ry="3.5" fill="#facc15" stroke="#0f172a" strokeWidth="2.2" />
          <ellipse cx="49" cy="69" rx="6" ry="3.5" fill="#facc15" stroke="#0f172a" strokeWidth="2.2" />
          {/* 袋口窜出的几根油亮麻辣辣条 */}
          <rect x="24" y="9" width="7" height="20" rx="3" transform="rotate(-14 27 19)" fill="#ea580c" stroke="#0f172a" strokeWidth="2.2" />
          <rect x="35" y="7" width="7" height="22" rx="3" fill="#dc2626" stroke="#0f172a" strokeWidth="2.2" />
          <rect x="46" y="10" width="7" height="20" rx="3" transform="rotate(14 49 20)" fill="#f97316" stroke="#0f172a" strokeWidth="2.2" />
          {/* 撕开锯齿口火红包装袋 */}
          <path d="M16 26 L24 22 L31 27 L39 22 L47 27 L55 22 L60 27 L57 65 L19 65 Z" fill="#ef4444" stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" />
          {/* 亮黄包装条纹 */}
          <rect x="20" y="51" width="36" height="10" rx="2" fill="#facc15" stroke="#0f172a" strokeWidth="1.8" />
          <text x="38" y="58.5" fontSize="6.8" fill="#b91c1c" textAnchor="middle" fontWeight="900">大辣条</text>
          {/* 嚣张尖角黑墨镜 */}
          <polygon points="21,34 37,36 35,44 23,43" fill="#0f172a" />
          <polygon points="40,36 57,34 55,43 42,44" fill="#0f172a" />
          <line x1="36" y1="37" x2="41" y2="37" stroke="#0f172a" strokeWidth="2.4" />
          <line x1="25" y1="37" x2="31" y2="38" stroke="#fef08a" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="44" y1="38" x2="51" y2="37" stroke="#fef08a" strokeWidth="1.6" strokeLinecap="round" />
          {/* 狂奔速度线 */}
          <path d="M63 34 L73 34 M65 42 L75 42 M63 50 L71 50" stroke="#fb923c" strokeWidth="2.6" strokeLinecap="round" />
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
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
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
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
          <MonsterAccessory accessory="steam" isBoss cycleIdx={cycleIdx} />
          <rect x="30" y="14" width="20" height="12" rx="3" fill="#b45309" stroke="#1c1917" strokeWidth="2.5" />
          <ellipse cx="40" cy="48" rx="25" ry="24" fill="#292524" stroke="#d97706" strokeWidth="3" />
          <rect x="25" y="36" width="30" height="22" rx="4" fill="#fef08a" stroke="#92400e" strokeWidth="2" />
          <MonsterFace mood="menacing" y={46} />
        </svg>
      );
    case 'boss_broccoli':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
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
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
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
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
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
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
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
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
          <MonsterAccessory accessory="frost" isBoss cycleIdx={cycleIdx} />
          <path d="M10 52 C12 24 28 18 40 18 C52 18 68 24 70 52 C68 66 56 70 40 70 C24 70 12 66 10 52 Z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="3.2" />
          <path d="M22 25 Q26 32 30 23 Q36 31 40 22 Q44 31 50 23 Q54 32 58 25" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
          <MonsterFace mood="menacing" y={46} />
        </svg>
      );
    case 'boss_hairtail':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
          <MonsterAccessory accessory="frost" isBoss cycleIdx={cycleIdx} />
          <path d="M14 58 Q18 22 44 20 Q66 20 68 42 Q64 66 36 68 Q22 68 14 58 Z" fill="#64748b" stroke="#0f172a" strokeWidth="3" />
          <path d="M24 30 L56 30 M20 42 L60 42 M22 54 L56 54" stroke="#bae6fd" strokeWidth="2" opacity="0.65" />
          <MonsterFace mood="menacing" y={44} />
        </svg>
      );
    case 'boss_iceblock':
      return (
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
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
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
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
        <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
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
      <svg viewBox="0 0 96 96" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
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
      <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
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
    <svg viewBox="0 0 80 80" style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}>
      {isBoss && (
        <path d="M22 18 L30 8 L40 16 L50 8 L58 18 Z" fill="#facc15" stroke="#b45309" strokeWidth="2.5" />
      )}
      <rect x="14" y="20" width="52" height="48" rx={isBoss ? 12 : 20} fill={c} stroke="#0f172a" strokeWidth="3.5" />
      <MonsterFace mood="angry" y={43} />
    </svg>
  );
};
