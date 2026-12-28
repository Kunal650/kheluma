// Kheluma first-run onboarding tour — Wave 3 Task 43 (pilot support).
// Pure, DOM-free core: steps + state machine + seen-flag persistence via
// an injected storage adapter + an HTML-string renderer (escaped), so
// app.js only has to mount the string and forward button clicks
// (data-action="next|back|skip|finish"). Testable in Node as-is.
//
// Honesty: the tour explains the real UI (targets are ids that exist in
// index.html — a test checks this). It promises nothing about users or
// revenue; the honest board (Users 0, ₹0) stays where it is.
//
// Storage adapter contract (injected, all optional):
//   { getItem(k), setItem(k, v), removeItem(k) }  (localStorage-shaped), or
//   { get(k), set(k, v), delete(k)/remove(k) }    (Map-shaped).
// With no adapter the seen flag lives in memory only (per tour instance)
// and will NOT survive reload — pass localStorage in the browser.
// Adapter errors (privacy mode, quota) are swallowed: a broken store
// must never block a first-time maker from the editor.
//
// Reduced motion: pass reducedMotion:true (or detect it with
// prefersReducedMotion(matchMedia)) and the rendered overlay carries
// data-reduced-motion="true" + class "onboarding--reduced-motion" so CSS
// can kill transitions; the core itself never animates anything.
//
// Wave 6 Task 73 (audit F2): highlightTourTarget()/clearTourHighlight()
// below are the one DOM-touching part — they take an injected document,
// mark the current step's target with .tour-highlight (CSS owned by the
// coordinator) and scroll it into view, so "ye button" is actually
// visible instead of described from a card below the canvas.

export const ONBOARDING_SEEN_KEY = "kheluma-onboarding-seen-v1";
export const ONBOARDING_LANGS = ["hi", "en", "hinglish"];

// Targets are element ids in index.html (verified by test). Order follows
// the pilot flow: welcome -> pick a template -> play/edit -> canvas ->
// check the level -> share the link.
export const ONBOARDING_STEPS = Object.freeze([
  Object.freeze({
    id: "welcome",
    target: "#landing-title",
    title: {
      hi: "खेलुमा में स्वागत है!",
      en: "Welcome to Kheluma!",
      hinglish: "Kheluma me swagat hai!",
    },
    body: {
      hi: "यहाँ तुम बिना कोडिंग के अपना 2D गेम बना सकते हो — फ़ोन पर ही, मुफ़्त, बिना खाता बनाए। ये जानकारी वाला कार्ड गेम के नीचे है; आगे दबाते जाओ, या छोड़ो दबाकर सीधे बनाना शुरू करो।",
      en: "Here you can make your own 2D game without coding — right on your phone, free, no account needed. This guide card sits below the game canvas; keep pressing Next, or press Skip to start building right away.",
      hinglish: "Yahan tum bina coding ke apna 2D game bana sakte ho — phone par hi, muft, bina khata banaye. Ye jaankari wala card game ki jagah ke neeche hai; Aage dabate jao, ya Chhodo dabakar seedha banana shuru karo.",
    },
  }),
  Object.freeze({
    id: "templates",
    target: "#template-list",
    title: {
      hi: "तैयार गेम से शुरू करो",
      en: "Start from a ready-made game",
      hinglish: "Taiyaar game se shuru karo",
    },
    body: {
      hi: "पहली बार खाली जगह से शुरू करना मुश्किल होता है। एक तैयार गेम चुनो और उसे बदलकर अपना बनाओ — यही सबसे आसान शुरुआत है। हर कार्ड का पहला बटन (📖 तैयार गेम गाइड के साथ शुरू करो) दबाओ; दूसरा बटन (♻️ रीमिक्स) बिना गाइड अपनी कॉपी बनाता है, पहली बार के लिए पहला ही काफ़ी है।",
      en: "Starting from an empty spot is hard the first time. Pick a ready-made game and change it into yours — that is the easiest start. Press the first button on a card (📖 Use this template — start with the guide); the second button (♻️ Remix) makes your own copy without the guide, but the first is enough for your first game.",
      hinglish: "Pehli baar khaali jagah se shuru karna mushkil hota hai. Ek taiyaar game chuno aur use badal kar apna banao — yahi sabse aasan shuruaat hai. Har card ka pehla button (📖 Ye taiyaar game — guide ke saath shuru karo) dabao; doosra button (♻️ Remix) bina guide apni copy banata hai, pehli baar ke liye pehla hi kaafi hai.",
    },
  }),
  Object.freeze({
    id: "play-edit",
    target: "#mode",
    title: {
      hi: "खेलो या बनाओ",
      en: "Play or Edit",
      hinglish: "Khelo ya Banao",
    },
    body: {
      hi: "यह बटन खेलने और बनाने के बीच बदलता है। बनाओ मोड में टाइल रखो, फिर खेलो दबाकर खुद परखो। फ़ोन पर चलने-कूदने के बटन पेज के सबसे नीचे हैं — खेलो दबाने के बाद वहाँ तक स्क्रॉल करो।",
      en: "This button switches between playing and editing. Place tiles in Edit mode, then press Play to try it yourself. On a phone, the move/jump buttons are at the very bottom of the page — scroll down to them after pressing Play.",
      hinglish: "Ye button khelne aur banane ke beech badalta hai. Banao mode me tile rakho, phir Khelo dabakar khud parkho. Phone par chalne-koodne ke button page ke sabse neeche hain — Khelo dabane ke baad wahan tak scroll karo.",
    },
  }),
  Object.freeze({
    id: "canvas",
    target: "#game",
    title: {
      hi: "यहीं गेम बनता है",
      en: "Your game is built here",
      hinglish: "Yahin game banta hai",
    },
    body: {
      hi: "बनाओ मोड में पहले ऊपर से औज़ार चुनो (रंगो / मिटाओ / चीज़ रखो), फिर इस जगह पर टैप या खींचकर ईंट, प्लेटफ़ॉर्म और सिक्के जैसी चीज़ें रखो। खेलो मोड में तीर वाले बटन या फ़ोन के बटन से चलो और कूदो।",
      en: "In Edit mode, first pick a tool above (Paint / Erase / Place entity), then tap or drag here to place bricks, platforms and things like coins. In Play mode, move and jump with the arrow keys or the phone buttons.",
      hinglish: "Banao mode me pehle upar se auzaar chuno (Rango / Mitao / Cheez rakho), phir is jagah par tap ya kheench kar eent, platform aur sikke jaisi cheezein rakho. Khelo mode me teer wale button ya phone ke button se chalo aur koodo.",
    },
  }),
  Object.freeze({
    id: "validate",
    target: "#validate",
    title: {
      hi: "जाँचो — गेम पूरा हो सकता है?",
      en: "Check — can the level be finished?",
      hinglish: "Jaancho — game poora ho sakta hai?",
    },
    body: {
      hi: "गेम भेजने से पहले जाँचो दबाओ। यह बताएगा कि मंज़िल तक रास्ता है या कोई सिक्का ऐसी जगह है जहाँ पहुँच ही नहीं सकते।",
      en: "Before sending your game, press Check. It tells you whether the goal can be reached, or a coin sits somewhere unreachable.",
      hinglish: "Game bhejne se pehle Jaancho dabao. Ye batayega ki manzil tak rasta hai ya koi sikka aisi jagah hai jahan pahunch hi nahi sakte.",
    },
  }),
  Object.freeze({
    id: "share",
    target: "#share",
    title: {
      hi: "लिंक भेजो, सबको खिलाओ",
      en: "Send the link, let everyone play",
      hinglish: "Link bhejo, sabko khilao",
    },
    body: {
      hi: "शेयर करो दबाने से तुम्हारे गेम का लिंक बनकर कॉपी हो जाता है और QR कोड भी दिखता है। लिंक को WhatsApp आदि में पेस्ट करके भेजो, या दोस्त से QR स्कैन करवाओ। दोस्त लिंक खोलकर सीधे खेल सकता है और रीमिक्स करके अपनी कॉपी भी बना सकता है।",
      en: "Press Share and a link to your game is created and copied, and a QR code appears too. Paste the link into WhatsApp or wherever you like, or let a friend scan the QR. A friend can open the link and play right away, and remix it into their own copy.",
      hinglish: "Share karo dabane se tumhare game ka link bankar copy ho jata hai aur QR code bhi dikhta hai. Link ko WhatsApp aadi me paste karke bhejo, ya dost se QR scan karwao. Dost link khol kar seedha khel sakta hai aur remix karke apni copy bhi bana sakta hai.",
    },
  }),
]);

export const ONBOARDING_LABELS = Object.freeze({
  hi: Object.freeze({
    dialog: "पहली बार की जानकारी — खेलुमा गाइड",
    next: "आगे",
    back: "पीछे",
    skip: "छोड़ो, सीधे बनाओ",
    finish: "हो गया, अब बनाओ!",
    stepOf: (n, total) => `कदम ${n} / ${total}`,
  }),
  en: Object.freeze({
    dialog: "First-run guide — Kheluma guide",
    next: "Next",
    back: "Back",
    skip: "Skip, start building",
    finish: "Done, now build!",
    stepOf: (n, total) => `Step ${n} of ${total}`,
  }),
  hinglish: Object.freeze({
    dialog: "Pehli baar ki jaankari — Kheluma guide",
    next: "Aage",
    back: "Peeche",
    skip: "Chhodo, seedha banao",
    finish: "Ho gaya, ab banao!",
    stepOf: (n, total) => `Kadam ${n} / ${total}`,
  }),
});

/** Unknown/missing language falls back to Hindi (Hindi-first). */
export function normalizeOnboardingLang(lang) {
  return ONBOARDING_LANGS.includes(lang) ? lang : "hi";
}

/** Escape text for safe interpolation into HTML (text or attribute). */
export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Detect prefers-reduced-motion through an injected matchMedia-shaped
 * function (window.matchMedia in the browser). No function / errors /
 * non-matching query all mean false — never throws.
 */
export function prefersReducedMotion(matchMediaFn) {
  try {
    if (typeof matchMediaFn !== "function") return false;
    const result = matchMediaFn("(prefers-reduced-motion: reduce)");
    return Boolean(result && result.matches);
  } catch {
    return false;
  }
}

// --- storage adapter normalisation -----------------------------------------

function adaptStorage(storage) {
  if (!storage || typeof storage !== "object") return null;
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
  if (!get && !set) return null;
  return { get, set, remove };
}

/**
 * Create a first-run tour.
 *
 * Options: { storage, lang = 'hi', reducedMotion = false,
 *            steps = ONBOARDING_STEPS, seenKey = ONBOARDING_SEEN_KEY }
 *
 * State machine: status 'idle' -> start() -> 'active' -> finish() ->
 * 'done' | skip() -> 'skipped'. next() on the last step finishes;
 * back() on the first step stays. finish()/skip() persist the seen
 * flag ('finished' / 'skipped') so shouldShow() is false next visit;
 * start({ force: true }) replays anyway (e.g. a "tour again" button).
 */
export function createOnboarding({
  storage,
  lang = "hi",
  reducedMotion = false,
  steps = ONBOARDING_STEPS,
  seenKey = ONBOARDING_SEEN_KEY,
} = {}) {
  if (!Array.isArray(steps) || steps.length === 0) {
    throw new TypeError("createOnboarding: steps must be a non-empty array");
  }
  const language = normalizeOnboardingLang(lang);
  const labels = ONBOARDING_LABELS[language];
  const store = adaptStorage(storage);
  let memorySeen = null; // fallback when no adapter / adapter fails
  let status = "idle"; // idle | active | done | skipped
  let index = 0;

  const readSeen = () => {
    try {
      const value = store?.get ? store.get(seenKey) : null;
      if (value !== null && value !== undefined && value !== "") return String(value);
    } catch {
      /* fall through to memory */
    }
    return memorySeen;
  };
  const writeSeen = (outcome) => {
    memorySeen = outcome;
    try {
      store?.set?.(seenKey, outcome);
    } catch {
      /* memory fallback already recorded */
    }
  };

  const localized = (field) =>
    field?.[language] ?? field?.hi ?? field?.en ?? "";

  const tour = {
    get status() {
      return status;
    },
    get index() {
      return index;
    },
    get total() {
      return steps.length;
    },
    get lang() {
      return language;
    },
    get reducedMotion() {
      return Boolean(reducedMotion);
    },
    get isActive() {
      return status === "active";
    },

    /** Seen-flag value ('finished' | 'skipped' | other truthy) or null. */
    seenOutcome() {
      const value = readSeen();
      return value && value !== "0" && value !== "false" ? value : null;
    },
    hasSeen() {
      return tour.seenOutcome() !== null;
    },
    /** True when the tour should auto-show: never seen, not running. */
    shouldShow() {
      return status === "idle" && !tour.hasSeen();
    },

    /**
     * Begin (or restart) the tour. Returns false without changing state
     * when already seen and not forced. Returns true when active.
     */
    start({ force = false } = {}) {
      if (!force && tour.hasSeen()) return false;
      status = "active";
      index = 0;
      return true;
    },

    /** Localised view model for the current step, or null when inactive. */
    current() {
      if (status !== "active") return null;
      const step = steps[index];
      const isFirst = index === 0;
      const isLast = index === steps.length - 1;
      return {
        stepId: step.id,
        target: step.target,
        index,
        total: steps.length,
        isFirst,
        isLast,
        title: localized(step.title),
        body: localized(step.body),
        progressText: labels.stepOf(index + 1, steps.length),
        progress: (index + 1) / steps.length,
        reducedMotion: Boolean(reducedMotion),
        aria: {
          dialog: labels.dialog,
          next: labels.next,
          back: labels.back,
          skip: labels.skip,
          finish: labels.finish,
        },
        labels: { ...labels },
      };
    },

    /** Advance; on the last step this finishes. No-op when inactive. */
    next() {
      if (status !== "active") return tour.current();
      if (index >= steps.length - 1) {
        tour.finish();
        return null; // tour over; check tour.status === 'done'
      }
      index += 1;
      return tour.current();
    },

    /** Go back one step; clamps at the first. No-op when inactive. */
    back() {
      if (status !== "active") return tour.current();
      index = Math.max(0, index - 1);
      return tour.current();
    },

    /** End early and remember it was seen. Returns the final status. */
    skip() {
      if (status === "active" || status === "idle") {
        status = "skipped";
        writeSeen("skipped");
      }
      return status;
    },

    /** Complete the tour and remember it was seen. Returns final status. */
    finish() {
      if (status === "active" || status === "idle") {
        status = "done";
        writeSeen("finished");
      }
      return status;
    },

    /** Clear the seen flag and return to idle (tour shows next time). */
    reset() {
      memorySeen = null;
      try {
        store?.remove?.(seenKey);
      } catch {
        /* ignore */
      }
      status = "idle";
      index = 0;
      return tour;
    },

    /** Overlay HTML for the current step, or '' when inactive. */
    renderHTML() {
      const view = tour.current();
      return view ? renderOnboardingHTML(view, language) : "";
    },
  };
  return tour;
}

/**
 * Render one step view model (from tour.current()) to an overlay HTML
 * string. All interpolated text is escaped. Buttons carry data-action
 * attributes for the host page to wire; aria-labels come from the
 * view's localised labels. Reduced motion is exposed as a data
 * attribute + class so CSS can disable transitions.
 */
export function renderOnboardingHTML(view, lang = "hi") {
  if (!view || typeof view !== "object") return "";
  const language = normalizeOnboardingLang(lang);
  const labels = view.labels ?? ONBOARDING_LABELS[language];
  const aria = view.aria ?? labels;
  const reduced = view.reducedMotion ? "true" : "false";
  const backDisabled = view.isFirst ? " disabled" : "";
  const primaryAction = view.isLast ? "finish" : "next";
  const primaryLabel = view.isLast ? labels.finish : labels.next;
  const primaryAria = view.isLast ? aria.finish : aria.next;
  return [
    `<div class="onboarding${view.reducedMotion ? " onboarding--reduced-motion" : ""}"`,
    ` role="dialog" aria-modal="false"`,
    ` aria-label="${escapeHtml(aria.dialog)}"`,
    ` aria-describedby="onboarding-body"`,
    ` data-step="${escapeHtml(view.stepId)}"`,
    ` data-target="${escapeHtml(view.target)}"`,
    ` data-reduced-motion="${reduced}" lang="${language}">`,
    `<p class="onboarding-progress" aria-live="polite">${escapeHtml(view.progressText)}</p>`,
    `<h2 class="onboarding-title">${escapeHtml(view.title)}</h2>`,
    `<p class="onboarding-body" id="onboarding-body">${escapeHtml(view.body)}</p>`,
    `<div class="onboarding-actions">`,
    `<button type="button" data-action="skip" aria-label="${escapeHtml(aria.skip)}">${escapeHtml(labels.skip)}</button>`,
    `<button type="button" data-action="back" aria-label="${escapeHtml(aria.back)}"${backDisabled}>${escapeHtml(labels.back)}</button>`,
    `<button type="button" data-action="${primaryAction}" aria-label="${escapeHtml(primaryAria)}">${escapeHtml(primaryLabel)}</button>`,
    `</div></div>`,
  ].join("");
}

// --- Wave 6 Task 73: tour target highlight (audit F2) -----------------------
//
// Coordinator wiring: after rendering each tour step, call
//   highlightTourTarget(document, tour.current())
// and on skip/finish/hide call clearTourHighlight(document).
// The visual style is the coordinator's `.tour-highlight` CSS class;
// this code only adds/removes that class and scrolls.
//
// Fake-DOM friendly: only querySelectorAll/querySelector/getElementById,
// classList (or className) and scrollIntoView are touched, each guarded,
// so a missing document/target/method never throws.

export const TOUR_HIGHLIGHT_CLASS = "tour-highlight";

function addClass(el, name) {
  try {
    if (el.classList && typeof el.classList.add === "function") {
      el.classList.add(name);
      return;
    }
  } catch { /* fall through to className */ }
  try {
    const parts = String(el.className ?? "").split(/\s+/).filter(Boolean);
    if (!parts.includes(name)) parts.push(name);
    el.className = parts.join(" ");
  } catch { /* element is not classable; highlight is best-effort */ }
}

function removeClass(el, name) {
  try {
    if (el.classList && typeof el.classList.remove === "function") {
      el.classList.remove(name);
      return;
    }
  } catch { /* fall through to className */ }
  try {
    el.className = String(el.className ?? "")
      .split(/\s+/)
      .filter((part) => part && part !== name)
      .join(" ");
  } catch { /* ignore */ }
}

/**
 * Remove `.tour-highlight` from every element that carries it.
 * Returns how many elements were cleared (0 when there is no usable
 * document). Never throws.
 */
export function clearTourHighlight(doc) {
  if (!doc || typeof doc !== "object") return 0;
  let found = [];
  try {
    if (typeof doc.querySelectorAll === "function") {
      found = doc.querySelectorAll(`.${TOUR_HIGHLIGHT_CLASS}`) ?? [];
    } else if (typeof doc.querySelector === "function") {
      const one = doc.querySelector(`.${TOUR_HIGHLIGHT_CLASS}`);
      found = one ? [one] : [];
    }
  } catch {
    return 0;
  }
  let cleared = 0;
  // Array.from copes with NodeList / array-like / plain array fakes.
  for (const el of Array.from(found)) {
    if (el && typeof el === "object") {
      removeClass(el, TOUR_HIGHLIGHT_CLASS);
      cleared += 1;
    }
  }
  return cleared;
}

/**
 * Resolve a step to its target selector string. Accepts the shapes the
 * tour already produces — a step from ONBOARDING_STEPS or the view model
 * from tour.current(), both `{ target: "#template-list" }` (the same
 * value renderOnboardingHTML emits as data-target) — plus a bare
 * selector/id string, or an object carrying selector/targetId/elementId.
 * Note step.id ("templates") is the step's own name, NOT an element id,
 * so it is deliberately never used as a target.
 */
function tourTargetSelector(step) {
  if (typeof step === "string") return step.trim() || null;
  if (!step || typeof step !== "object") return null;
  for (const key of ["target", "dataTarget", "data-target", "selector", "targetId", "elementId"]) {
    const value = step[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

function findTourTarget(doc, step) {
  // An element passed directly (has classList/className) is its own target.
  if (
    step && typeof step === "object" &&
    (step.classList || typeof step.className === "string") &&
    !tourTargetSelector(step)
  ) {
    return step;
  }
  const selector = tourTargetSelector(step);
  if (!selector) return null;
  const byId = (id) => {
    try {
      return typeof doc.getElementById === "function" ? doc.getElementById(id) : null;
    } catch {
      return null;
    }
  };
  const bySelector = (sel) => {
    try {
      return typeof doc.querySelector === "function" ? doc.querySelector(sel) : null;
    } catch {
      return null; // invalid selector in a real DOM: not a crash
    }
  };
  if (selector.startsWith("#")) {
    return byId(selector.slice(1)) ?? bySelector(selector);
  }
  // Bare word = element id first ("template-list"), then as a selector.
  if (/^[A-Za-z][\w-]*$/.test(selector)) {
    return byId(selector) ?? bySelector(selector) ?? bySelector(`#${selector}`);
  }
  return bySelector(selector);
}

/**
 * Highlight the current tour step's target: clear any previous
 * `.tour-highlight`, add it to the step's target element, and scroll
 * that element to the centre of the screen. Scroll behaviour is
 * reduced-motion aware: 'auto' (instant) when the user prefers reduced
 * motion, 'smooth' otherwise. Detection order: options.reducedMotion
 * (boolean), options.matchMedia, then doc.defaultView.matchMedia.
 * Pass options.scroll === false to highlight without scrolling.
 *
 * Returns true when the target element was found (and highlighted),
 * false when the document/step/target is missing — never throws, and
 * the previous highlight is cleared either way so a stale ring never
 * points at the wrong control.
 */
export function highlightTourTarget(doc, step, options = {}) {
  if (!doc || typeof doc !== "object") return false;
  const opts = options && typeof options === "object" ? options : {};
  clearTourHighlight(doc);
  const el = findTourTarget(doc, step);
  if (!el || typeof el !== "object") return false;
  addClass(el, TOUR_HIGHLIGHT_CLASS);
  if (opts.scroll !== false && typeof el.scrollIntoView === "function") {
    const reduced =
      typeof opts.reducedMotion === "boolean"
        ? opts.reducedMotion
        : prefersReducedMotion(
            typeof opts.matchMedia === "function"
              ? opts.matchMedia
              : doc.defaultView?.matchMedia?.bind(doc.defaultView),
          );
    const scrollOptions = { block: "center", behavior: reduced ? "auto" : "smooth" };
    try {
      el.scrollIntoView(scrollOptions);
    } catch {
      try {
        el.scrollIntoView(); // very old engines reject the options object
      } catch { /* highlighted is enough; scrolling is best-effort */ }
    }
  }
  return true;
}
