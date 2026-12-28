// Kheluma draft recovery — Task 134 (crash ke baad adhura kaam wapas).
//
// Dikkat: autosave IndexedDB mein jaata hai (storage.js), par page dobara
// khulne par editor demo game se shuru hota hai. Agar pichla session crash
// / phone band / tab kill se khatam hua, to maker ko pata hi nahi chalta
// ki uska adhura kaam kahin bacha hai ya nahi.
//
// Hal (sab local, koi network nahi):
//   - Har edit par game ki ek copy localStorage mein draft ke roop mein
//     turant (synchronous) likhi jaati hai — IndexedDB autosave se pehle,
//     taaki save ke beech crash ho to bhi aakhri edit bacha rahe.
//   - Session flag local mein rehta hai: session shuru = {state:"open",
//     heartbeatAt}, heartbeat har kuch second mein timestamp taaza karta
//     hai, aur saaf band hone par (pagehide, jab kuch unsaved na ho)
//     {state:"clean"} likha jaata hai.
//   - Agle open par: pichla flag "open" (saaf band nahi hua) + sahi draft
//     hai to Hindi banner — "wapas lao" ya "chhod do". Saaf exit par
//     banner kabhi nahi; purana draft usi waqt hata diya jaata hai taaki
//     baad ke kisi crash mein purana kaam galti se wapas na aaye.
//   - Band hote waqt kuch unsaved ho (autosave pending/failed/chal raha
//     ho) to saaf-exit wala nishan NAHI lagta — agle open par banner
//     aayega, kyunki woh kaam sach mein bachaana hai.
//
// Seema (sach, daava nahi): do tab ek saath khule hon to aakhri likhne
// wala tab flag/draft ka malik banta hai; doosra tab khulne par pehle tab
// ko crash samajh kar banner dikha sakta hai (chhod do dabane se sirf
// draft copy hategi, "मेरे गेम" wala save nahi). localStorage band/quota
// full ho to sab chup-chaap band ho jaata hai — editor chalta rehta hai,
// bas recovery nahi milti. Draft kabhi "मेरे गेम" ki jagah nahi leta;
// wapas laane par woh aam autosave se wahan save hota hai.
//
// Pure logic + injected storage adapter (onboarding.js jaisa contract):
//   { getItem(k), setItem(k, v), removeItem(k) }  (localStorage-shaped), ya
//   { get(k), set(k, v), delete(k)/remove(k) }    (Map-shaped).
// Adapter ki har galti nigal li jaati hai: recovery kabhi editor na roke.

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

/**
 * Banner dikhana hai ya nahi — shudh flag logic, koi storage nahi.
 *   flag "open"  + sahi draft -> banner (crash-draft)
 *   flag missing + sahi draft -> banner (unknown-exit-draft: flag kharab/
 *     hata hua ho sakta hai; kaam bachana banner dikhane se sasta hai,
 *     chhodna hamesha ek tap hai)
 *   flag "clean"              -> kabhi nahi (clean-exit), draft ho tab bhi
 *   draft nahi/kharab         -> kabhi nahi (no-draft)
 * `draft` parseDraft() ka result (ya null) hai.
 */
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

/**
 * Ek page-session ki recovery.
 *
 *   const recovery = createDraftRecovery({ storage: localStorage });
 *   const candidate = recovery.begin();   // pichla session jaancho,
 *                                         // is session ko "open" mark karo
 *   if (candidate.showBanner) { ...banner, candidate.draft.game... }
 *   recovery.noteDraft(editor.game, { projectId });  // har edit par
 *   recovery.markCleanExit({ hasUnsaved });          // pagehide par
 *   recovery.discardDraft();                         // "chhod do"
 *
 * Timers injectable hain (setIntervalFn/clearIntervalFn) tests ke liye.
 */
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

    /**
     * Pichla session jaancho, phir is session ko "open" mark karke
     * heartbeat shuru karo. Banner na dikhana ho to bacha hua purana/
     * kharab draft hata diya jaata hai (saaf exit ka draft baad ke crash
     * mein wapas nahi aana chahiye). Banner dikhana ho to draft tab tak
     * rehta hai jab tak maker wapas laaye ya chhode — beech mein phir
     * crash ho to agle open par banner phir aayega.
     */
    begin() {
      // Wave 26 Task 192: bfcache se wapas (pageshow persisted) par
      // begin() dobara chalta hai. Wahi session hai — pichla faisla
      // (banner candidate) waisa hi rakho, sirf heartbeat/flag taaza
      // karo. Dobara jaanchne se apna hi draft "crash draft" bankar
      // banner laata ya saaf-exit par draft ud jaata tha.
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
      // Wave 26 Task 192: banner ka faisla baaki ho (crash draft
      // surakshit hai) to naya edit use overwrite na kare — pehle
      // maker "wapas lao / chhod do" chune. Warna banner dikhte hue
      // ek paint crash wale kaam ko mita deta tha, aur phir
      // "chhod do" naye edit ka draft bhi uda deta tha. Naya kaam
      // is beech IndexedDB autosave se bachta hai; draft copy
      // faisle ke baad phir likhi jaati hai.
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
      // Unsaved ho to session "active" rehta hai: bfcache se wapas
      // aane par begin() wahi candidate lautayega, apne draft ko
      // crash draft nahi banayega. Saaf exit par active khatam —
      // agla begin() sach mein naya session jaanchega.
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
