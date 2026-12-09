import { Preferences } from '@capacitor/preferences';
import { isNativePlatform } from './env.js';

// ============================================================================
// 平台适配层：统一持久化存储（Web 同步 localStorage + 原生端双写容灾备份）
// ============================================================================

export const getStorageItem = (key) => {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
};

export const setStorageItem = (key, value) => {
  let ok = false;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
      ok = true;
    }
  } catch (e) {
    ok = false;
  }

  if (isNativePlatform()) {
    try {
      Preferences.set({ key, value }).catch(() => {});
    } catch (e) {}
  }

  return ok;
};

export const removeStorageItem = (key) => {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  } catch (e) {}

  if (isNativePlatform()) {
    try {
      Preferences.remove({ key }).catch(() => {});
    } catch (e) {}
  }
};

// 当 iOS WKWebView 缓存被系统清理导致 localStorage 丢失时，从原生 Preferences 恢复存档
export const getNativeBackupItem = async (key) => {
  if (!isNativePlatform()) return null;
  try {
    const res = await Preferences.get({ key });
    return res?.value ?? null;
  } catch (e) {
    return null;
  }
};
