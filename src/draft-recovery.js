// Kheluma draft recovery (crash ke baad adhura kaam wapas).
// Dikkat: autosave IndexedDB mein hai, par page dobara khulne par
// editor demo se shuru hota hai — crash/tab-kill ke baad maker ko
// pata nahi chalta adhura kaam bacha hai ya nahi.
// Hal (sab local, network nahi): har edit par game ki copy
// localStorage draft mein turant synchronous likhi jaati hai
// (IndexedDB autosave se pehle). Session flag {state:"open",
// heartbeatAt} heartbeat se taaza hota hai; saaf band (pagehide,
// kuch unsaved na ho) par {state:"clean"}. Agle open par flag
// "open" + sahi draft ho to Hindi banner ("wapas lao"/"chhod do");
// saaf exit par banner kabhi nahi aur purana draft hata diya jaata
// hai. Band hote waqt unsaved ho to clean nishan NAHI lagta.
// Seema (sach): do tab ek saath hon to aakhri likhne wala malik;
// doosra tab pehle ko crash samajh banner dikha sakta hai ("chhod
// do" sirf draft copy hatata hai, "मेरे गेम" save nahi).
// localStorage band/quota full ho to recovery chup-chaap band,
// editor chalta rehta hai. Draft "मेरे गेम" ki jagah kabhi nahi
// leta; wapas laane par aam autosave se save hota hai.
// Pure logic + injected storage adapter (localStorage ya Map
// shaped); adapter ki har galti nigal li jaati hai.

import { validateGame, MAX_JSON_BYTES } from "./schema.js";
import { triTable } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows
import { storageOps, MAX_PROJECT_ID_CHARS } from './storage.js'; // Task 171: shared adapter picker

export const DRAFT_STORAGE_KEY = "kheluma-draft-v1";
export const SESSION_FLAG_KEY = "kheluma-session-flag-v1";
/** Heartbeat kitni der mein flag ka timestamp taaza kare. */
export const HEARTBEAT_MS = 5000;

export const DRAFT_RECOVERY_LABELS = triTable({
  message: [(name) =>
      `पिछली बार खेलुमा अचानक बंद हो गया था। तुम्हारा अधूरा काम “${name}” बचा है — वापस लाओगे?`, (name) =>
      `Kheluma closed suddenly last time. Your unfinished work “${name}” is still here — bring it back?`, (name) =>
      `Pichhli baar Kheluma achanak band ho gaya tha. Tumhara adhoora kaam “${name}” bacha hai — wapas laoge?`],
  restore: ["हाँ, वापस लाओ", "Yes, bring it back", "Haan, wapas lao"],
  discard: ["नहीं, छोड़ दो", "No, leave it", "Nahi, chhod do"],
  restored: ["अधूरा काम वापस आ गया — जहाँ छोड़ा था, वहीं से बनाओ!", "Your unfinished work is back — carry on from where you left off!", "Adhoora kaam wapas aa gaya — jahan chhoda tha, wahin se banao!"],
  discarded: ["ठीक है, अधूरा काम छोड़ दिया।", "Okay, the unfinished work was left behind.", "Theek hai, adhoora kaam chhod diya."],
  aria: ["अधूरा काम वापस लाना है या छोड़ना है", "Bring back your unfinished work or leave it", "Adhoora kaam wapas laana hai ya chhodna hai"],
});

export function draftRecoveryLabels(lang = "hi") {
  return DRAFT_RECOVERY_LABELS[lang] ?? DRAFT_RECOVERY_LABELS.hi;
}

function saneMs(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : null;
}

function parseJSON(raw, maxChars = MAX_JSON_BYTES) {
  // Task 195: planted vishaal record parse se pehle reject.
  if (typeof raw !== "string" || raw.length === 0 || raw.length > maxChars) return null;
  try {
    const value = JSON.parse(raw);
    return value && typeof value === "object" && !Array.isArray(value)
      ? value
      : null;
  } catch {
    return null;
  }
}

/**
 * Stored session flag padho. Sahi flag:
 * { state:"open"|"clean", sessionId, startedAt, heartbeatAt, endedAt }.
 * Kharab/missing ho to null — kabhi throw nahi karta.
 */
export function parseSessionFlag(raw) {
  const flag = parseJSON(raw, 4096);
  if (!flag || (flag.state !== "open" && flag.state !== "clean")) return null;
  return {
    state: flag.state,
    sessionId: typeof flag.sessionId === "string" && flag.sessionId.length <= 256 ? flag.sessionId : null,
    startedAt: saneMs(flag.startedAt),
    heartbeatAt: saneMs(flag.heartbeatAt),
    endedAt: saneMs(flag.endedAt),
  };
}

/**
 * Stored draft padho: { game, savedAt, projectId } ya null.
 * Game schema se jaancha jaata hai — kharab draft banner mein kabhi
 * nahi aata aur editor mein kabhi nahi ghusta.
 */
export function parseDraft(raw) {
  const draft = parseJSON(raw);
  if (!draft || !validateGame(draft.game).ok) return null;
  return {
    game: draft.game,
    savedAt: saneMs(draft.savedAt),
    // Wave 26 Task 192: bahut lambi projectId wala draft restore par
    // BAD_ID se pending-forever ho jaata tha; aisi id chhodkar draft
    // naya project bankar save hota hai — kaam bachta hai.
    projectId:
      typeof draft.projectId === "string" &&
      draft.projectId.length > 0 &&
      draft.projectId.length <= MAX_PROJECT_ID_CHARS
        ? draft.projectId
        : null,
  };
}

/** Banner faisla (shudh flag logic): flag "open"/missing + sahi
 * draft -> banner; flag "clean" -> kabhi nahi; draft nahi/kharab
 * -> kabhi nahi. draft parseDraft() ka result (ya null) hai. */
export function decideRecovery({ flag = null, draft = null } = {}) {
  if (flag?.state === "clean") return { showBanner: false, reason: "clean-exit" };
  if (!draft) return { showBanner: false, reason: "no-draft" };
  if (flag?.state === "open") return { showBanner: true, reason: "crash-draft" };
  return { showBanner: true, reason: "unknown-exit-draft" };
}

function adaptStorage(storage) {
  const noop = { get: () => null, set: () => false, remove: () => {} };
  const ops = storageOps(storage);
  if (!ops || !ops.get || !ops.set || !ops.remove) return noop;
  const { get, set, remove } = ops;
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
        return false; // quota / privacy mode: recovery band, editor chale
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

let sessionCounter = 0;
function defaultSessionId(nowMs) {
  sessionCounter += 1;
  return `s-${nowMs.toString(36)}-${sessionCounter.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

/** Ek page-session ki recovery: begin() pichla session jaanchkar
 * is session ko "open" mark karta hai; noteDraft(game,{projectId})
 * har edit par; markCleanExit({hasUnsaved}) pagehide par;
 * discardDraft() "chhod do" par. Timers injectable (test). */
export function createDraftRecovery({
  storage,
  now = () => Date.now(),
  sessionId,
  heartbeatMs = HEARTBEAT_MS,
  setIntervalFn = (fn, ms) => setInterval(fn, ms),
  clearIntervalFn = (handle) => clearInterval(handle),
} = {}) {
  const store = adaptStorage(storage);
  const nowMs = () => {
    const t = now();
    const ms = t instanceof Date ? t.getTime() : Number(t);
    return Number.isFinite(ms) ? ms : Date.now();
  };
  const ownSessionId =
    typeof sessionId === "string" && sessionId ? sessionId : defaultSessionId(nowMs());
  let startedAt = null;
  let timer = null;
  let active = false; // begin() ho chuka, saaf exit nahi hua (bfcache resume)
  let candidate = { showBanner: false, reason: "not-started", draft: null };

  function writeFlag(state) {
    const t = nowMs();
    return store.set(
      SESSION_FLAG_KEY,
      JSON.stringify({
        state,
        sessionId: ownSessionId,
        startedAt,
        heartbeatAt: t,
        endedAt: state === "clean" ? t : null,
      }),
    );
  }

  function stopHeartbeat() {
    if (timer !== null) {
      clearIntervalFn(timer);
      timer = null;
    }
  }

  const recovery = {
    get sessionId() {
      return ownSessionId;
    },
    /** begin() ka faisla: { showBanner, reason, draft }. */
    get candidate() {
      return candidate;
    },

    /** Pichla session jaancho, is session "open" mark + heartbeat.
     * Banner na ho to purana/kharab draft hata do; banner ho to
     * draft maker ke faisle tak rehta hai (phir crash ho to banner
     * phir aayega). */
    begin() {
      // bfcache se wapas par begin() dobara: wahi session, pichla
      // faisla waisa hi rakho, sirf heartbeat/flag taaza karo —
      // dobara jaanch apne draft ko crash draft bana deti thi.
      if (active) {
        recovery.heartbeat();
        stopHeartbeat();
        if (heartbeatMs > 0) {
          timer = setIntervalFn(() => recovery.heartbeat(), heartbeatMs);
          timer?.unref?.();
        }
        return candidate;
      }
      active = true;
      const prevFlag = parseSessionFlag(store.get(SESSION_FLAG_KEY));
      const rawDraft = store.get(DRAFT_STORAGE_KEY);
      const draft = parseDraft(rawDraft);
      const decision = decideRecovery({ flag: prevFlag, draft });
      if (!decision.showBanner && rawDraft !== null) {
        store.remove(DRAFT_STORAGE_KEY);
      }
      candidate = {
        showBanner: decision.showBanner,
        reason: decision.reason,
        draft: decision.showBanner ? draft : null,
        previousHeartbeatAt: prevFlag?.heartbeatAt ?? null,
      };
      startedAt = nowMs();
      writeFlag("open");
      stopHeartbeat();
      if (heartbeatMs > 0) {
        timer = setIntervalFn(() => recovery.heartbeat(), heartbeatMs);
        timer?.unref?.(); // Node tests ko latkaaye nahi
      }
      return candidate;
    },

    /**
     * Heartbeat: flag ka timestamp taaza karo — par sirf tab jab flag
     * abhi bhi is session ka ho (doosre tab ne le liya ho to uske flag
     * par apna naam nahi likhte).
     */
    heartbeat() {
      const current = parseSessionFlag(store.get(SESSION_FLAG_KEY));
      if (current && current.sessionId !== ownSessionId) return false;
      if (current?.state === "clean") return false;
      return writeFlag("open");
    },

    /**
     * Har edit par draft ki synchronous local copy. Game schema-valid
     * aur size-cap ke andar ho tabhi likha jaata hai; likha gaya ya
     * nahi, woh boolean mein milta hai (quota par false).
     */
    noteDraft(game, { projectId = null } = {}) {
      // Banner faisla baaki ho to naya edit crash draft overwrite
      // na kare (pehle "wapas lao/chhod do" chune) — warna ek paint
      // crash wala kaam mita deta. Naya kaam is beech IndexedDB
      // autosave se bachta hai.
      if (candidate.showBanner) return false;
      if (!validateGame(game).ok) return false;
      let text;
      try {
        text = JSON.stringify({
          game,
          savedAt: nowMs(),
          projectId:
            typeof projectId === "string" && projectId ? projectId : null,
        });
      } catch {
        return false;
      }
      if (text.length > MAX_JSON_BYTES) { store.remove(DRAFT_STORAGE_KEY); return false; }
      const ok = store.set(DRAFT_STORAGE_KEY, text);
      // Wave 25 Task 187: quota full par purana stale draft banner
      // mein "adhura kaam" bankar aata tha — likhna fail to hatao.
      if (!ok) store.remove(DRAFT_STORAGE_KEY);
      return ok;
    },

    /** Abhi stored draft (sahi ho to), warna null. */
    readDraft() {
      return parseDraft(store.get(DRAFT_STORAGE_KEY));
    },

    /** "वापस लाओ" chuna gaya: banner-faisla khatam, draft ab is
     * session ka hai — noteDraft phir likh sakta hai. Draft copy
     * waisi hi rehti hai (restore ke baad autosave use taaza karega). */
    acceptDraft() {
      candidate = { showBanner: false, reason: "restored", draft: null };
    },

    /** "Chhod do": draft copy hatao. "मेरे गेम" wala save nahi chhuta. */
    discardDraft() {
      store.remove(DRAFT_STORAGE_KEY);
      candidate = { showBanner: false, reason: "discarded", draft: null };
    },

    /**
     * Saaf band hone ka nishan (pagehide). Kuch unsaved ho to nishan
     * NAHI lagta aur false milta hai — agle open par banner aayega.
     * Doosre tab ka flag ho to us par "clean" nahi likhte.
     */
    markCleanExit({ hasUnsaved = false } = {}) {
      stopHeartbeat();
      // Unsaved ho to session "active" rehta hai (bfcache wapas
      // par wahi candidate); saaf exit par active khatam.
      if (hasUnsaved) return false;
      const current = parseSessionFlag(store.get(SESSION_FLAG_KEY));
      if (current && current.sessionId !== ownSessionId && current.state === "open") {
        return false;
      }
      active = false;
      return writeFlag("clean");
    },

    /** Heartbeat roko (flag jaisa hai waisa rehta hai). */
    stop() {
      stopHeartbeat();
    },
  };

  return recovery;
}
