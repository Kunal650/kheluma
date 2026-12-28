// Kheluma tab conflict — Wave 16 Task 144 (do tab, ek hi game).
//
// Wahi project do tab mein khula ho to dono ka autosave (storage.js) ek
export const TAB_CONFLICT_CHANNEL = "kheluma-tab-conflict-v1";
export const TAB_PRESENCE_KEY = "kheluma-tab-presence-v1";
export const TAB_HEARTBEAT_MS = 2500;
export const TAB_STALE_MS = 10000;
const MESSAGE_TYPES = new Set(["hello", "here", "ping", "bye", "leave"]);
const MAX_ID_CHARS = 256; // storage.js MAX_PROJECT_ID_CHARS jaisa
// Wave 17 caps: asli message ~600 chars se chhota; peers flood cap.
export const MAX_TAB_MESSAGE_CHARS = 2048;
export const MAX_TAB_PEERS = 32;
const MAX_TAB_NAME_CHARS = 80; // schema.js game-name cap jaisa
const HERE_WINDOW_MS = 1000; // hello-flood par jawab/presence-write throttle
const HOSTILE_NAME_CHARS = /[\u0000-\u001f\u007f-\u009f\u200b\u202a-\u202e\u2066-\u2069\ufeff]/g;
const HOSTILE_ID_CHARS = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/;
export const TAB_CONFLICT_LABELS = Object.freeze({
  hi: Object.freeze({
    warning: (name) =>
      name
        ? `⚠️ यही गेम “${name}” दूसरे टैब में भी खुला है — दोनों जगह बदलोगे तो एक का काम दूसरे से मिट सकता है। एक टैब बंद कर दो, फिर यहाँ बनाओ।`
        : "⚠️ यही गेम दूसरे टैब में भी खुला है — दोनों जगह बदलोगे तो एक का काम दूसरे से मिट सकता है। एक टैब बंद कर दो, फिर यहाँ बनाओ।",
    aria: "चेतावनी: यही गेम दूसरे टैब में भी खुला है",
  }),
  en: Object.freeze({
    warning: (name) =>
      name
        ? `⚠️ This game “${name}” is also open in another tab — editing in both places can overwrite each other's work. Close one tab, then build here.`
        : "⚠️ This game is also open in another tab — editing in both places can overwrite each other's work. Close one tab, then build here.",
    aria: "Warning: this game is also open in another tab",
  }),
  hinglish: Object.freeze({
    warning: (name) =>
      name
        ? `⚠️ Yahi game “${name}” doosre tab me bhi khula hai — dono jagah badloge to ek ka kaam doosre se mit sakta hai. Ek tab band kar do, phir yahan banao.`
        : "⚠️ Yahi game doosre tab me bhi khula hai — dono jagah badloge to ek ka kaam doosre se mit sakta hai. Ek tab band kar do, phir yahan banao.",
    aria: "Chetaavni: yahi game doosre tab me bhi khula hai",
  }),
});
export function tabConflictLabels(lang = "hi") {
  // Allowlist: '__proto__'/'constructor' prototype se truthy milte the.
  return typeof lang === "string" && Object.hasOwn(TAB_CONFLICT_LABELS, lang)
    ? TAB_CONFLICT_LABELS[lang]
    : TAB_CONFLICT_LABELS.hi;
}
export function tabConflictWarning(lang = "hi", gameName = null) {
  // textContent hai (XSS nahi), par bidi/control + cap ki safai.
  let name = null;
  if (typeof gameName === "string") {
    const clean = gameName
      .slice(0, 1024)
      .replace(HOSTILE_NAME_CHARS, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (clean) {
      const chars = Array.from(clean);
      name =
        chars.length > MAX_TAB_NAME_CHARS
          ? chars.slice(0, MAX_TAB_NAME_CHARS - 1).join("").trimEnd() + "…"
          : clean;
    }
  }
  return tabConflictLabels(lang).warning(name);
}
function usableId(value) {
  return typeof value === "string" &&
    value.length > 0 &&
    value.length <= MAX_ID_CHARS &&
    !HOSTILE_ID_CHARS.test(value)
    ? value
    : null;
}
export function parseTabMessage(raw) {
  let msg = raw;
  if (typeof raw === "string") {
    if (raw.length > MAX_TAB_MESSAGE_CHARS) return null; // parse se pehle cap
    try {
      msg = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  try {
    if (!msg || typeof msg !== "object" || Array.isArray(msg)) return null;
    if (msg.v !== 1 || !MESSAGE_TYPES.has(msg.type)) return null;
    const tabId = usableId(msg.tabId);
    if (!tabId) return null;
    return {
      type: msg.type,
      tabId,
      projectId: usableId(msg.projectId),
      at:
        typeof msg.at === "number" && Number.isFinite(msg.at) && msg.at >= 0
          ? msg.at
          : null,
    };
  } catch {
    return null; // hostile getter/proxy wala object
  }
}
export function isConflictingPeer(peer, { ownTabId, projectId, nowMs, staleMs }) {
  if (!peer || peer.tabId === ownTabId) return false;
  if (!projectId || peer.projectId !== projectId) return false;
  if (typeof peer.lastSeenAt !== "number" || !Number.isFinite(peer.lastSeenAt)) {
    return false;
  }
  const age = nowMs - peer.lastSeenAt;
  return age <= staleMs && age >= -staleMs;
}
function adaptStorage(storage) {
  const noop = { get: () => null, set: () => false, remove: () => {} };
  if (!storage || typeof storage !== "object") return noop;
  try {
    return adaptStorageInner(storage, noop);
  } catch {
    return noop; // getter/proxy wala storage object
  }
}
function adaptStorageInner(storage, noop) {
  const get =
    typeof storage.getItem === "function"
      ? (k) => storage.getItem(k)
      : typeof storage.get === "function"
        ? (k) => storage.get(k)
        : null;
  const set =
    typeof storage.setItem === "function"
      ? (k, v) => storage.setItem(k, v)
      : typeof storage.set === "function"
        ? (k, v) => storage.set(k, v)
        : null;
  const remove =
    typeof storage.removeItem === "function"
      ? (k) => storage.removeItem(k)
      : typeof storage.delete === "function"
        ? (k) => storage.delete(k)
        : typeof storage.remove === "function"
          ? (k) => storage.remove(k)
          : null;
  if (!get || !set || !remove) return noop;
  return {
    get(k) {
      try {
        return get(k) ?? null;
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        set(k, v);
        return true;
      } catch {
        return false; // quota / privacy mode: chetaavni band, editor chale
      }
    },
    remove(k) {
      try {
        remove(k);
      } catch {
        /* ignore */
      }
    },
  };
}
function defaultChannel() {
  try {
    if (typeof globalThis.BroadcastChannel === "function") {
      const channel = new globalThis.BroadcastChannel(TAB_CONFLICT_CHANNEL);
      channel.unref?.(); // Node mein process ko latkaaye nahi
      return channel;
    }
  } catch {
    /* purana browser / band: storage heartbeat hi chalega */
  }
  return null;
}
function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // file:// / privacy mode
  }
}
let tabCounter = 0;
function defaultTabId(nowMs) {
  tabCounter += 1;
  return `t-${nowMs.toString(36)}-${tabCounter.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}
export function createTabConflict(opts = {}) {
  const {
    channel,
    storage,
    storageEvents,
    now = () => Date.now(),
    tabId,
    projectId: initialProjectId = null,
    heartbeatMs = TAB_HEARTBEAT_MS,
    staleMs = TAB_STALE_MS,
    onConflictChange = () => {},
    setIntervalFn = (fn, ms) => setInterval(fn, ms),
    clearIntervalFn = (handle) => clearInterval(handle),
  } = opts && typeof opts === "object" ? opts : {};
  const nowMs = () => {
    try {
      const t = now();
      const ms = t instanceof Date ? t.getTime() : Number(t);
      return Number.isFinite(ms) ? ms : Date.now();
    } catch {
      return Date.now();
    }
  };
  const ownTabId = usableId(tabId) ?? defaultTabId(nowMs());
  const chan = channel === undefined ? defaultChannel() : channel;
  const store = adaptStorage(storage === undefined ? defaultStorage() : storage);
  const events =
    storageEvents === undefined
      ? typeof globalThis.addEventListener === "function"
        ? globalThis
        : null
      : storageEvents;
  // Clamps: vishaal stale / 1ms heartbeat khud flood hai.
  const stale =
    typeof staleMs === "number" && Number.isFinite(staleMs) && staleMs > 0
      ? Math.min(60_000, Math.max(100, staleMs))
      : TAB_STALE_MS;
  const heartbeat =
    typeof heartbeatMs === "number" && Number.isFinite(heartbeatMs) && heartbeatMs > 0
      ? Math.min(60_000, Math.max(250, heartbeatMs))
      : 0;
  let projectId = usableId(initialProjectId);
  let started = false;
  let timer = null;
  let conflict = false;
  let hereWindowStart = -Infinity;
  let hereCount = 0;
  const peers = new Map();
  function prunePeers() {
    const t = nowMs();
    for (const [id, peer] of peers) {
      if (t - peer.lastSeenAt > stale) peers.delete(id);
    }
  }
  // Cap par naya peer nahi; pehle stale saaf, asli tab ko jagah.
  function rememberPeer(peer) {
    if (!peers.has(peer.tabId) && peers.size >= MAX_TAB_PEERS) {
      prunePeers();
      if (peers.size >= MAX_TAB_PEERS) return false;
    }
    peers.set(peer.tabId, peer);
    return true;
  }
  function snapshot() {
    const t = nowMs();
    const clashing = [...peers.values()].filter((peer) =>
      isConflictingPeer(peer, { ownTabId, projectId, nowMs: t, staleMs: stale }),
    );
    return {
      conflict: clashing.length > 0,
      projectId,
      peerCount: clashing.length,
      peers: clashing.map((peer) => peer.tabId),
    };
  }
  function reevaluate() {
    const state = snapshot();
    if (state.conflict !== conflict) {
      conflict = state.conflict;
      try {
        onConflictChange(state);
      } catch {
        /* coordinator ka banner fail ho to bhi editor na ruke */
      }
    }
    return state;
  }
  function broadcast(type, forProjectId = projectId) {
    try {
      if (!chan || typeof chan.postMessage !== "function") return;
      chan.postMessage({
        v: 1,
        type,
        tabId: ownTabId,
        projectId: forProjectId,
        at: nowMs(),
      });
    } catch {
      /* channel band: storage heartbeat phir bhi hai */
    }
  }
  function writePresence() {
    if (!projectId) return; // unsaved game ka daava nahi, key na kuchlo
    store.set(
      TAB_PRESENCE_KEY,
      JSON.stringify({
        v: 1,
        type: "ping",
        tabId: ownTabId,
        projectId,
        at: nowMs(),
      }),
    );
  }
  function readPresence(raw) {
    const msg = parseTabMessage(raw ?? store.get(TAB_PRESENCE_KEY));
    if (!msg || msg.tabId === ownTabId || msg.at === null) return;
    const age = nowMs() - msg.at;
    if (age > stale || age < -stale) return; // purana nishan, tab gaya
    rememberPeer({
      tabId: msg.tabId,
      projectId: msg.projectId,
      lastSeenAt: msg.at,
    });
  }
  function onMessage(event) {
    let msg;
    try {
      msg = parseTabMessage(event?.data ?? event);
    } catch {
      return; // hostile event object
    }
    if (!msg || msg.tabId === ownTabId) return;
    if (msg.type === "bye" || msg.type === "leave") {
      peers.delete(msg.tabId);
      reevaluate();
      return;
    }
    rememberPeer({
      tabId: msg.tabId,
      projectId: msg.projectId,
      lastSeenAt: nowMs(), // apni ghadi: sender ki ghadi par bharosa nahi
    });
    if (msg.type === "hello" && projectId && msg.projectId === projectId) {
      // Throttle: 1s mein max 4 jawab; throttled tab heartbeat se pakdega.
      const t = nowMs();
      if (t - hereWindowStart >= HERE_WINDOW_MS) {
        hereWindowStart = t;
        hereCount = 0;
      }
      if (hereCount < 4) {
        hereCount += 1;
        broadcast("here");
        writePresence();
      }
    }
    reevaluate();
  }
  function onStorageEvent(event) {
    try {
      if (!event || (event.key !== TAB_PRESENCE_KEY && event.key !== null)) return;
      if (event.key === TAB_PRESENCE_KEY) readPresence(event.newValue);
      else readPresence(); // key null = clear(): key phir padho
    } catch {
      return; // hostile event object
    }
    reevaluate();
  }
  const tabs = {
    get tabId() {
      return ownTabId;
    },
    get projectId() {
      return projectId;
    },
    get conflict() {
      return snapshot().conflict;
    },
    state() {
      return snapshot();
    },
    start(opts = {}) {
      if (started) return tabs.state();
      if (opts && typeof opts === "object" && "projectId" in opts) {
        projectId = usableId(opts.projectId);
      }
      started = true;
      if (chan) {
        try {
          if (typeof chan.addEventListener === "function") {
            chan.addEventListener("message", onMessage);
          } else {
            chan.onmessage = onMessage;
          }
        } catch {
          /* sunna na mile to heartbeat-padhaai phir bhi hai */
        }
      }
      if (events && typeof events.addEventListener === "function") {
        try {
          events.addEventListener("storage", onStorageEvent);
        } catch {
          /* ignore */
        }
      }
      readPresence();
      if (projectId) {
        broadcast("hello");
        writePresence();
      }
      if (heartbeat > 0) {
        try {
          timer = setIntervalFn(() => tabs.heartbeat(), heartbeat);
          timer?.unref?.(); // Node tests ko latkaaye nahi
        } catch {
          timer = null; // timer na mile to manual ping phir bhi hai
        }
      }
      return reevaluate();
    },
    setProject(nextProjectId) {
      const next = usableId(nextProjectId);
      if (next === projectId) {
        if (started && projectId) tabs.ping();
        return tabs.state();
      }
      const previous = projectId;
      projectId = next;
      if (started) {
        if (previous) broadcast("leave", previous);
        readPresence();
        if (projectId) {
          broadcast("hello");
          writePresence();
        }
      }
      return reevaluate();
    },
    heartbeat() {
      if (!started) return tabs.state();
      readPresence();
      prunePeers();
      if (projectId) {
        broadcast("ping");
        writePresence();
      }
      return reevaluate();
    },
    ping() {
      return tabs.heartbeat();
    },
    stop() {
      if (!started) return tabs.state();
      started = false;
      if (timer !== null) {
        clearIntervalFn(timer);
        timer = null;
      }
      if (projectId) broadcast("bye");
      const stored = parseTabMessage(store.get(TAB_PRESENCE_KEY));
      if (stored && stored.tabId === ownTabId) store.remove(TAB_PRESENCE_KEY);
      if (chan) {
        try {
          if (typeof chan.removeEventListener === "function") {
            chan.removeEventListener("message", onMessage);
          } else if (chan.onmessage === onMessage) {
            chan.onmessage = null;
          }
        } catch {
          /* ignore */
        }
      }
      if (events && typeof events.removeEventListener === "function") {
        try {
          events.removeEventListener("storage", onStorageEvent);
        } catch {
          /* ignore */
        }
      }
      peers.clear();
      return reevaluate();
    },
  };
  return tabs;
}
export function applyTabConflictWarning(element, state, lang = "hi", gameName = null) {
  if (!element || typeof element !== "object") return null;
  try {
    const clashing = state === true || state?.conflict === true;
    const labels = tabConflictLabels(lang);
    element.hidden = !clashing;
    // textContent hi: gameName kabhi markup nahi banta.
    element.textContent = clashing ? tabConflictWarning(lang, gameName) : "";
    if (typeof element.setAttribute === "function") {
      element.setAttribute("role", "status");
      element.setAttribute("aria-live", "polite");
      element.setAttribute("aria-label", labels.aria);
    }
    return { conflict: clashing, text: element.textContent };
  } catch {
    return null; // hostile element/state: banner fail, editor chale
  }
}
