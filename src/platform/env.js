import { Capacitor } from '@capacitor/core';

// ============================================================================
// 平台适配层：运行环境检测（Web / Android / iOS）
// ============================================================================

export const isNativePlatform = () => {
  try {
    return Boolean(Capacitor?.isNativePlatform?.());
  } catch (e) {
    return false;
  }
};

export const getPlatform = () => {
  try {
    return Capacitor?.getPlatform?.() || 'web';
  } catch (e) {
    return 'web';
  }
};

export const isIOS = () => getPlatform() === 'ios';

export const isAndroid = () => getPlatform() === 'android';

export const isWeb = () => !isNativePlatform();
