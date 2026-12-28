// Kheluma PWA helpers — Task 23. Vanilla JS, no dependencies.
// registerServiceWorker(): guarded (feature-detect + https/localhost),
// never throws. createInstallPrompt(): captures beforeinstallprompt so
// the UI can offer "ऐप लगाओ" (strings.install) at a good moment.
// Both accept injected fakes for Node tests; defaults are the browser globals.

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

export function isSecurePwaContext(loc) {
  if (!loc) return false;
  if (loc.protocol === 'https:') return true;
  return LOCAL_HOSTS.has(loc.hostname);
}

/**
 * Register sw.js. Resolves (never rejects) to one of:
 *   { ok: true, registration }
 *   { ok: false, reason: 'unsupported' | 'insecure' | 'error', error? }
 */
export async function registerServiceWorker(options = {}) {
  const nav = options.navigator ?? globalThis.navigator;
  const loc = options.location ?? globalThis.location;
  const swUrl = options.swUrl ?? 'sw.js';
  if (!nav || !nav.serviceWorker || typeof nav.serviceWorker.register !== 'function') {
    return { ok: false, reason: 'unsupported' };
  }
  if (!isSecurePwaContext(loc)) {
    return { ok: false, reason: 'insecure' };
  }
  try {
    const registration = await nav.serviceWorker.register(swUrl, {
      scope: options.scope ?? './',
    });
    return { ok: true, registration };
  } catch (error) {
    return { ok: false, reason: 'error', error };
  }
}

/**
 * Capture the browser install prompt.
 *   const install = createInstallPrompt(window, { onChange: (can) => ... });
 *   install.canInstall()          -> boolean
 *   await install.promptInstall() -> { ok: true, outcome: 'accepted'|'dismissed' }
 *                                    | { ok: false, reason: 'unavailable'|'error', error? }
 *   install.dispose()             -> remove listeners
 * Listens for 'beforeinstallprompt' (preventDefault + stash) and
 * 'appinstalled' (clear stash). Safe in Node / unsupported browsers:
 * a target without addEventListener yields canInstall() === false.
 */
export function createInstallPrompt(target = globalThis, { onChange } = {}) {
  let deferred = null;
  const notify = () => { try { onChange?.(deferred !== null); } catch { /* UI callback must not break capture */ } };
  const onBeforeInstall = (event) => {
    event?.preventDefault?.();
    deferred = event;
    notify();
  };
  const onInstalled = () => { deferred = null; notify(); };
  const canListen = target && typeof target.addEventListener === 'function';
  if (canListen) {
    target.addEventListener('beforeinstallprompt', onBeforeInstall);
    target.addEventListener('appinstalled', onInstalled);
  }
  return {
    canInstall: () => deferred !== null,
    async promptInstall() {
      if (!deferred) return { ok: false, reason: 'unavailable' };
      const event = deferred;
      deferred = null; // a stashed prompt can only be used once
      notify();
      try {
        await event.prompt();
        const choice = await event.userChoice;
        return { ok: true, outcome: choice?.outcome ?? 'dismissed' };
      } catch (error) {
        return { ok: false, reason: 'error', error };
      }
    },
    dispose() {
      if (canListen && typeof target.removeEventListener === 'function') {
        target.removeEventListener('beforeinstallprompt', onBeforeInstall);
        target.removeEventListener('appinstalled', onInstalled);
      }
      deferred = null;
    },
  };
}
export const captureInstallPrompt = createInstallPrompt;
