import { App as CapApp } from '@capacitor/app';
import { isNativePlatform, isAndroid } from './env.js';

// ============================================================================
// 平台适配层：应用前后台生命周期 & Android 物理返回键封装
// ============================================================================

export const subscribeAppLifecycle = ({ onBackground, onForeground, onExit } = {}) => {
  let inBackground = typeof document !== 'undefined' ? Boolean(document.hidden) : false;
  let disposed = false;
  const listenerPromises = [];

  const markBackground = () => {
    if (disposed || inBackground) return;
    inBackground = true;
    onBackground?.();
  };

  const markForeground = () => {
    if (disposed || !inBackground) return;
    inBackground = false;
    onForeground?.();
  };

  const handleExit = () => {
    if (disposed) return;
    onExit?.({ wasBackground: inBackground });
  };

  const onVisibility = () => {
    if (typeof document === 'undefined') return;
    if (document.hidden) markBackground();
    else markForeground();
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibility);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', handleExit);
    window.addEventListener('beforeunload', handleExit);
  }

  if (isNativePlatform() && typeof CapApp?.addListener === 'function') {
    const track = (promise) => {
      if (!promise || typeof promise.then !== 'function') return;
      listenerPromises.push(promise);
      promise
        .then((handle) => {
          if (disposed) handle?.remove?.();
        })
        .catch(() => {});
    };

    try {
      track(
        CapApp.addListener('appStateChange', ({ isActive }) => {
          if (isActive) markForeground();
          else markBackground();
        })
      );
      track(CapApp.addListener('pause', markBackground));
      track(CapApp.addListener('resume', markForeground));
    } catch (e) {}
  }

  return () => {
    disposed = true;
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibility);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', handleExit);
      window.removeEventListener('beforeunload', handleExit);
    }
    listenerPromises.forEach((p) => {
      p.then((handle) => handle?.remove?.()).catch(() => {});
    });
  };
};

export const subscribeBackButton = (handler) => {
  if (!isNativePlatform() || !isAndroid() || typeof CapApp?.addListener !== 'function') {
    return () => {};
  }

  let disposed = false;
  let listenerPromise = null;
  try {
    listenerPromise = CapApp.addListener('backButton', (event) => {
      if (!disposed) handler?.(event);
    });
    listenerPromise
      ?.then((handle) => {
        if (disposed) handle?.remove?.();
      })
      .catch(() => {});
  } catch (e) {}

  return () => {
    disposed = true;
    listenerPromise?.then((handle) => handle?.remove?.()).catch(() => {});
  };
};

export const minimizeOrExitApp = () => {
  if (!isNativePlatform()) return;
  try {
    if (typeof CapApp?.minimizeApp === 'function') {
      CapApp.minimizeApp().catch(() => {
        CapApp?.exitApp?.().catch?.(() => {});
      });
    } else if (typeof CapApp?.exitApp === 'function') {
      CapApp.exitApp().catch(() => {});
    }
  } catch (e) {}
};
