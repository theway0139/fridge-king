import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { isNativePlatform } from './env.js';

// ============================================================================
// 平台适配层：触觉震动反馈（Web navigator.vibrate + 原生 @capacitor/haptics）
// ============================================================================

const CHANNEL_GAPS_MS = {
  tap: 45,
  crit: 90,
  heavy: 140,
  success: 150,
  warning: 150,
};

const vibrateWeb = (pattern) => {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch (e) {}
};

class HapticsEngine {
  constructor() {
    this.enabled = true;
    this._lastAt = {
      tap: 0,
      crit: 0,
      heavy: 0,
      success: 0,
      warning: 0,
    };
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
  }

  _canFire(channel) {
    if (!this.enabled) return false;
    const now = Date.now();
    const minGap = CHANNEL_GAPS_MS[channel] ?? 60;
    if (now - (this._lastAt[channel] || 0) < minGap) return false;
    this._lastAt[channel] = now;
    return true;
  }

  tap() {
    if (!this._canFire('tap')) return;
    if (isNativePlatform()) {
      try {
        Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
      } catch (e) {}
      return;
    }
    vibrateWeb(10);
  }

  crit() {
    if (!this._canFire('crit')) return;
    if (isNativePlatform()) {
      try {
        Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
      } catch (e) {}
      return;
    }
    vibrateWeb(18);
  }

  heavy() {
    if (!this._canFire('heavy')) return;
    if (isNativePlatform()) {
      try {
        Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
      } catch (e) {}
      return;
    }
    vibrateWeb([22, 20, 32]);
  }

  success() {
    if (!this._canFire('success')) return;
    if (isNativePlatform()) {
      try {
        Haptics.notification({ type: NotificationType.Success }).catch(() => {});
      } catch (e) {}
      return;
    }
    vibrateWeb([14, 28, 22]);
  }

  warning() {
    if (!this._canFire('warning')) return;
    if (isNativePlatform()) {
      try {
        Haptics.notification({ type: NotificationType.Warning }).catch(() => {});
      } catch (e) {}
      return;
    }
    vibrateWeb([18, 24, 18]);
  }
}

export const HAPTICS = new HapticsEngine();
