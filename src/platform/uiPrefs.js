import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { isNativePlatform } from './env.js';

// ============================================================================
// 平台适配层：界面缩放 / 昼夜主题（封装 document、matchMedia 与原生 SystemBars）
// ============================================================================
export const UI_SCALE_PRESETS = {
  normal: { id: 'normal', label: '标准', value: 1 },
  large: { id: 'large', label: '大', value: 1.15 },
  xlarge: { id: 'xlarge', label: '特大', value: 1.3 },
};

export const UI_THEME_OPTIONS = [
  { id: 'night', label: '🌙 黑夜' },
  { id: 'day', label: '☀️ 白天' },
  { id: 'auto', label: '🔄 跟随系统' },
];

export const getUiScaleValue = (scaleId) => (UI_SCALE_PRESETS[scaleId] || UI_SCALE_PRESETS.large).value;

export const applyUiScale = (scaleId) => {
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty('--fk-ui-scale', String(getUiScaleValue(scaleId)));
};

const systemPrefersDark = () => {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

// 解析最终生效主题（auto 跟随系统）
export const resolveTheme = (themeId) => {
  if (themeId === 'day' || themeId === 'night') return themeId;
  return systemPrefersDark() ? 'night' : 'day';
};

// 同步原生状态栏/导航栏明暗图标（Light = 浅底深字；Dark = 深底浅字）
export const syncNativeSystemBars = (resolvedTheme) => {
  if (!isNativePlatform() || typeof SystemBars?.setStyle !== 'function') return;
  try {
    const style = resolvedTheme === 'day' ? SystemBarsStyle.Light : SystemBarsStyle.Dark;
    SystemBars.setStyle({ style }).catch(() => {});
  } catch (e) {}
};

export const applyTheme = (themeId) => {
  const resolved = resolveTheme(themeId);
  if (typeof document === 'undefined') return resolved;
  document.documentElement.setAttribute('data-theme', resolved);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', resolved === 'day' ? '#f8fafc' : '#020617');
  syncNativeSystemBars(resolved);
  return resolved;
};

// 监听系统配色变化（仅 auto 模式需要），返回取消订阅函数
export const watchSystemTheme = (onChange) => {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const handler = () => onChange();
  if (mq.addEventListener) mq.addEventListener('change', handler);
  else if (mq.addListener) mq.addListener(handler);
  return () => {
    if (mq.removeEventListener) mq.removeEventListener('change', handler);
    else if (mq.removeListener) mq.removeListener(handler);
  };
};
