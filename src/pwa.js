// Kheluma PWA helpers, no deps. registerServiceWorker guarded
// (feature-detect + https/localhost), throw kabhi nahi.
// createInstallPrompt beforeinstallprompt pakadta hai taaki UI
// sahi waqt par "ऐप लगाओ" dikhaye. Update flow: waiting worker
// pakdo, hi/en/hinglish prompt, accept par hi SKIP_WAITING,
// controllerchange par zyada se zyada ek reload. sw.js install
// par skipWaiting nahi karta — update asal mein jawab ka intezaar
// karta hai. Sab injected fakes lete hain (Node test).

import { triTable } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows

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

/** Install prompt pakdo: canInstall(), promptInstall() ->
 * {ok:true,outcome} | {ok:false,reason}, dispose().
 * beforeinstallprompt stash, appinstalled par saaf. Node/
 * unsupported par canInstall() false, surakshit. */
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

// Update prompt flow: pure pieces pehle (strings, detection,
// state machine, message, reload guard), phir createUpdatePrompt
// wiring. Strings yahin hain, strings.js mein nahi: update prompt
// stale cached bundle ke saath bhi kaam kare.

export const UPDATE_PROMPT_STRINGS = triTable({
  title: ["नया अपडेट तैयार है", "Update ready", "Naya update taiyaar hai"],
  message: ["खेलुमा का नया वर्शन आ गया है। अभी अपडेट करोगे? तुम्हारे सेव किए गेम वैसे ही रहेंगे।", "A new version of Kheluma is ready. Update now? Your saved games stay as they are.", "Kheluma ka naya version aa gaya hai. Abhi update karoge? Tumhare save kiye game waise hi rahenge."],
  updateNow: ["अभी अपडेट करो", "Update now", "Abhi update karo"],
  later: ["बाद में", "Later", "Baad me"],
});

/** Prompt strings for a lang ('hi' default); 'hi-IN'/'en-US' prefixes ok. */
export function getUpdatePromptStrings(lang) {
  const code = String(lang ?? 'hi').toLowerCase();
  if (code === 'hinglish') return UPDATE_PROMPT_STRINGS.hinglish;
  if (code.startsWith('en')) return UPDATE_PROMPT_STRINGS.en;
  return UPDATE_PROMPT_STRINGS.hi; // Hindi-first default, unknown langs too
}

// Message the page posts to the waiting worker; sw.js listens for
// exactly this shape and calls self.skipWaiting(). Fresh object every
// call so a caller mutating it cannot corrupt the shared constant.
export const SKIP_WAITING_MESSAGE = Object.freeze({ type: 'SKIP_WAITING' });
export function buildSkipWaitingMessage() {
  return { type: SKIP_WAITING_MESSAGE.type };
}
export function isSkipWaitingMessage(message) {
  return Boolean(message) && typeof message === 'object'
    && message.type === SKIP_WAITING_MESSAGE.type;
}

/** Waiting worker asal UPDATE hai? Controller na ho to woh first
 * install hai, prompt nahi hona chahiye. {hasUpdate,worker,
 * reason}, throw kabhi nahi. */
export function detectWaitingWorker(registration, controller) {
  if (!registration || typeof registration !== 'object') {
    return { hasUpdate: false, worker: null, reason: 'no-registration' };
  }
  const worker = registration.waiting ?? null;
  if (!worker) return { hasUpdate: false, worker: null, reason: 'no-waiting-worker' };
  if (controller !== undefined && !controller) {
    return { hasUpdate: false, worker, reason: 'first-install' };
  }
  return { hasUpdate: true, worker, reason: 'waiting-worker' };
}

// Prompt state machine: idle -> update-available ->
// dismissed/accepted. Dismissed naye update par phir aa sakta
// hai; accepted terminal hai (double-tap reload ke beech phir
// prompt na laaye). Invalid transition no-op, wahi state object.
export const UPDATE_STATES = Object.freeze(
  ['idle', 'update-available', 'dismissed', 'accepted']);
export const initialUpdateState = () => ({ status: 'idle' });

const UPDATE_TRANSITIONS = Object.freeze({
  idle: Object.freeze({ 'update-available': 'update-available' }),
  'update-available': Object.freeze({ dismiss: 'dismissed', accept: 'accepted' }),
  dismissed: Object.freeze({ 'update-available': 'update-available', reset: 'idle' }),
  accepted: Object.freeze({ reset: 'idle' }),
});

/** Pure transition; event is 'update-available'|'dismiss'|'accept'|'reset' or {type}. */
export function transitionUpdateState(state, event) {
  const type = typeof event === 'string' ? event : event?.type;
  const from = UPDATE_STATES.includes(state?.status) ? state.status : 'idle';
  if (type === 'reset' && from === 'idle') return state?.status === 'idle' ? state : { status: 'idle' };
  const next = UPDATE_TRANSITIONS[from]?.[type];
  return next ? { status: next } : (state?.status === from ? state : { status: from });
}

/** controllerchange par reload-at-most-once guard (reload loop
 * kamzor phone par brick jaisa lagta hai). Flag call se PEHLE
 * set hota hai — throwing reloadFn bhi loop nahi bana sakta. */
export function createReloadOnceGuard(reloadFn) {
  let reloaded = false;
  return {
    tryReload() {
      if (reloaded) return false;
      reloaded = true;
      if (typeof reloadFn === 'function') reloadFn();
      return true;
    },
    hasReloaded: () => reloaded,
    reset() { reloaded = false; },
  };
}

/** Post SKIP_WAITING to a worker. Returns false (never throws) if it cannot. */
export function requestSkipWaiting(worker) {
  if (!worker || typeof worker.postMessage !== 'function') return false;
  try {
    worker.postMessage(buildSkipWaitingMessage());
    return true;
  } catch {
    return false;
  }
}

/** Update prompt registration se jodo: check()/watch()/accept()/
 * dismiss()/state()/strings()/dispose(). Reload sirf accept +
 * controllerchange ke baad, ek baar. Missing/fake registration
 * par bhi surakshit. */
export function createUpdatePrompt(options = {}) {
  const registration = options.registration ?? null;
  const container = options.serviceWorker
    ?? globalThis.navigator?.serviceWorker ?? null;
  const reload = options.reload
    ?? (() => globalThis.location?.reload?.());
  const guard = createReloadOnceGuard(reload);
  let state = initialUpdateState();
  let waitingWorker = null;
  const bindings = [];

  const strings = () => getUpdatePromptStrings(options.lang);
  const notify = () => {
    try { options.onChange?.({ ...state }, strings()); } catch { /* UI callback must not break the flow */ }
  };
  const apply = (event) => {
    const next = transitionUpdateState(state, event);
    if (next !== state) { state = next; notify(); }
    return state;
  };
  const offer = (worker) => {
    waitingWorker = worker;
    apply('update-available');
    return state.status === 'update-available';
  };

  const onControllerChange = () => {
    // Only an accepted update reloads; the first-install claim (or a
    // dismissed update activating on next visit) must not yank the page.
    if (state.status === 'accepted') guard.tryReload();
  };
  const onUpdateFound = () => {
    const installing = registration?.installing;
    if (!installing || typeof installing.addEventListener !== 'function') return;
    const onStateChange = () => {
      if (installing.state === 'installed' && container?.controller) offer(installing);
    };
    installing.addEventListener('statechange', onStateChange);
    bindings.push([installing, 'statechange', onStateChange]);
  };

  const check = () => {
    const found = detectWaitingWorker(registration, container?.controller);
    return found.hasUpdate ? offer(found.worker) : false;
  };

  return {
    state: () => ({ ...state }),
    strings,
    check,
    watch() {
      if (registration && typeof registration.addEventListener === 'function') {
        registration.addEventListener('updatefound', onUpdateFound);
        bindings.push([registration, 'updatefound', onUpdateFound]);
      }
      if (container && typeof container.addEventListener === 'function') {
        container.addEventListener('controllerchange', onControllerChange);
        bindings.push([container, 'controllerchange', onControllerChange]);
      }
      return check();
    },
    dismiss() {
      if (state.status !== 'update-available') return { ok: false, reason: 'not-available' };
      apply('dismiss');
      return { ok: true, outcome: 'dismissed' };
    },
    accept() {
      if (state.status !== 'update-available') return { ok: false, reason: 'not-available' };
      if (!requestSkipWaiting(waitingWorker)) {
        return { ok: false, reason: 'no-waiting-worker' }; // stay promptable, honestly
      }
      apply('accept');
      return { ok: true, outcome: 'accepted' };
    },
    handleControllerChange: onControllerChange,
    hasReloaded: () => guard.hasReloaded(),
    dispose() {
      for (const [target, type, fn] of bindings.splice(0)) {
        target.removeEventListener?.(type, fn);
      }
    },
  };
}
