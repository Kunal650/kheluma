// Kheluma win share prompt — Wave 25 Task 189. Jeet par EK baar
// Hindi-first prompt, [दोस्तों को भेजो] [बाद में]. Pure state +
// render helper (share-notice.js pattern); asli share existing
// shareFlow() (share.js) karta hai. Koi prize/cash claim nahi.
// Ek page-session mein zyada se zyada ek baar (state memory mein;
// coordinator boot par EK state rakhe). Wiring: docs/WIN-SHARE-PROMPT.md.
import { triTable } from './strings.js'; // [hi, en, hinglish] rows
import { cleanGameName } from './schema.js';

export const WIN_SHARE_LABELS = triTable({
  title: ["🎉 तुम जीत गए! ये गेम दोस्तों को भेजो?", "🎉 You won! Send this game to your friends?", "🎉 Tum jeet gaye! Ye game doston ko bhejo?"],
  share: ["🔗 दोस्तों को भेजो", "🔗 Send to friends", "🔗 Doston ko bhejo"],
  later: ["बाद में", "Later", "Baad me"],
  aria: ["जीत पर शेयर", "Share after winning", "Jeet par share"],
});

/** Unknown lang -> 'hi' (Hindi-first, never throws). */
export const normalizeWinShareLang = (lang) =>
  lang === 'en' || lang === 'hinglish' ? lang : 'hi';
export const winShareLabels = (lang) => WIN_SHARE_LABELS[normalizeWinShareLang(lang)];

/** shareFlow() ka `text` — jeet ki khabar, inaam ka vaada nahi.
 *  gameName ho to naam ke saath (Task 194: control/bidi/tag saaf,
 *  grapheme-safe 80 code-point cap — aadha emoji nahi katega). */
export function winShareText(lang, gameName) {
  const name = cleanGameName(gameName);
  return (name ? {
    hi: `🎉 मैंने “${name}” जीत लिया! तुम भी खेलो`,
    en: `🎉 I just beat “${name}”! Play it too`,
    hinglish: `🎉 Maine “${name}” jeet liya! Tum bhi khelo`,
  } : {
    hi: '🎉 मैंने ये गेम जीत लिया! तुम भी खेलो',
    en: '🎉 I just beat this game! Play it too',
    hinglish: '🎉 Maine ye game jeet liya! Tum bhi khelo',
  })[normalizeWinShareLang(lang)];
}

/** Fresh session state — boot par ek baar, page-life bhar wahi. */
export const createWinSharePrompt = () => ({ shown: false, dismissed: false, shared: false });
const isState = (s) => !!s && typeof s === 'object' && !Array.isArray(s);

/** Frame loop se har frame bulao: dikhana ho to { lang, title, share,
 *  later, aria } + state.shown usi pal true (dobara nahi milega);
 *  warna null. Sirf sim.won === true aur dead nahi. Jeet nahi /
 *  sim null / dikh chuka / dismiss-share ho chuka — null, no throw. */
export function offerWinSharePrompt(state, sim, lang) {
  try {
    if (!isState(state) || state.shown || state.dismissed || state.shared) return null;
    if (!sim || typeof sim !== 'object' || sim.won !== true || sim.dead === true) return null;
    state.shown = true;
    const language = normalizeWinShareLang(lang);
    return { lang: language, ...WIN_SHARE_LABELS[language] };
  } catch { return null; } // frozen/hostile state — nag se behtar chup
}

/** "बाद में" / share dab gaya: is session mein phir kabhi nahi. */
export function dismissWinSharePrompt(state) {
  try { if (!isState(state)) return false; state.dismissed = true; return true; }
  catch { return false; }
}
export function noteWinShareShared(state) {
  try { if (!isState(state)) return false; state.shared = true; return true; }
  catch { return false; }
}

/** Host `el` mein render (purana content badal kar). Button pehle
 *  host chhupata hai, phir onShare/onLater usi click mein sync —
 *  shareFlow() ka user-gesture bana rahe. hidden=false caller ka.
 *  Root <div class="win-share-prompt"> ya false; kabhi throw nahi. */
export function renderWinSharePrompt(el, { lang, onShare, onLater } = {}, doc) {
  try {
    if (!el || typeof el !== 'object' || typeof el.appendChild !== 'function') return false;
    const owner = doc && typeof doc === 'object' ? doc
      : el.ownerDocument && typeof el.ownerDocument === 'object' ? el.ownerDocument
      : typeof document !== 'undefined' ? document : null;
    if (!owner || typeof owner.createElement !== 'function') return false;
    const language = normalizeWinShareLang(lang);
    const L = WIN_SHARE_LABELS[language];
    const root = owner.createElement('div');
    root.className = 'win-share-prompt';
    root.setAttribute?.('role', 'group');
    root.setAttribute?.('aria-label', L.aria);
    root.setAttribute?.('lang', language === 'hinglish' ? 'hi-Latn' : language);
    const title = owner.createElement('p');
    title.className = 'win-share-title';
    title.textContent = L.title;
    root.appendChild(title);
    const hide = () => { try { el.hidden = true; el.textContent = ''; } catch { /* best-effort */ } };
    for (const [action, label, handler] of [
      ['win-share', L.share, onShare], ['win-share-later', L.later, onLater],
    ]) {
      const b = owner.createElement('button');
      b.type = 'button';
      b.className = `win-share-btn ${action}`;
      b.setAttribute?.('data-action', action);
      b.textContent = label;
      b.addEventListener?.('click', () => { hide(); handler?.(); });
      root.appendChild(b);
    }
    el.textContent = '';
    el.appendChild(root);
    return root;
  } catch { return false; }
}
