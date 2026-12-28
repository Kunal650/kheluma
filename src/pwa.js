// Kheluma PWA helpers — Task 23 + Wave 3 Task 48 (update prompt).
// Vanilla JS, no dependencies.
// registerServiceWorker(): guarded (feature-detect + https/localhost),
// never throws. createInstallPrompt(): captures beforeinstallprompt so
// the UI can offer "ऐप लगाओ" (strings.install) at a good moment.
// Update flow (Task 48): detect a waiting worker, prompt in
// Hindi/English/Hinglish, post SKIP_WAITING only on accept, reload at
// most once on controllerchange. sw.js no longer skipWaiting()s on
// install, so an update really waits for the user's answer.
// All accept injected fakes for Node tests; defaults are browser globals.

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

// ---- Update prompt flow (Wave 3 Task 48) ----------------------------------
// Pure/testable pieces first (strings, detection, state machine, message
// builder, reload guard), then createUpdatePrompt() wiring them to a
// registration + serviceWorker container with injected fakes for tests.
// Strings live here, not strings.js: the update prompt must work even if
// the app bundle that carries strings.js is the stale cached one.

export const UPDATE_PROMPT_STRINGS = Object.freeze({
  hi: Object.freeze({
    title: 'नया अपडेट तैयार है',
    message: 'खेलुमा का नया संस्करण आ गया है। अभी अपडेट करोगे? तुम्हारे सेव किए गेम वैसे ही रहेंगे।',
    updateNow: 'अभी अपडेट करो',
    later: 'बाद में',
  }),
  en: Object.freeze({
    title: 'Update ready',
    message: 'A new version of Kheluma is ready. Update now? Your saved games stay as they are.',
    updateNow: 'Update now',
    later: 'Later',
  }),
  hinglish: Object.freeze({
    title: 'Naya update taiyaar hai',
    message: 'Kheluma ka naya version aa gaya hai. Abhi update karoge? Tumhare save kiye game waise hi rahenge.',
    updateNow: 'Abhi update karo',
    later: 'Baad mein',
  }),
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

/**
 * Is there a waiting worker that is really an UPDATE? Pass the current
 * controller (navigator.serviceWorker.controller): a waiting worker
 * with no controller is a first install, not an update, and must not
 * prompt. Omit controller to treat any waiting worker as an update.
 * Returns { hasUpdate, worker, reason } — never throws.
 */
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

// Prompt state machine: idle -> update-available -> dismissed/accepted.
// A dismissed prompt may be offered again when a NEW update arrives
// (dismissed + update-available); accepted is terminal until reset, so
// a double-tap or stray event can never re-prompt mid-reload. Invalid
// transitions are no-ops returning the SAME state object.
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

/**
 * Reload-at-most-once guard for controllerchange (which can fire more
 * than once, and a reload loop on a low-end phone is a brick-feeling
 * bug). tryReload() runs reloadFn the first time only and returns
 * whether it did; the flag is set BEFORE calling, so even a throwing
 * reloadFn cannot be retried into a loop.
 */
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

/**
 * Wire the update prompt to a registration.
 *   const update = createUpdatePrompt({ registration, serviceWorker,
 *     lang, onChange: (state, strings) => ..., reload: () => location.reload() });
 *   update.check()               -> detect an already-waiting worker
 *   update.watch()               -> also catch updatefound + controllerchange
 *   update.accept() / dismiss()  -> answer the prompt
 *   update.state() / strings()   -> current machine state / localised copy
 *   update.dispose()
 * Reload happens only after accept() AND controllerchange, once.
 * Safe with missing/fake registration or container (Node tests).
 */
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
