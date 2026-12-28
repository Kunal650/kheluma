// Kheluma share-link notice — Wave 16 Task 145.
//
// Sach ye hai: share link ke andar hi poora game hota hai (share.js —
export const SHARE_NOTICE_LANGS = Object.freeze(['hi', 'en', 'hinglish']);
export const SHARE_NOTICE_CONTEXTS = Object.freeze(['creator', 'player']);
/** Unknown/missing lang -> 'hi' (Hindi-first, never throws). */
export function normalizeShareNoticeLang(lang) {
  return SHARE_NOTICE_LANGS.includes(lang) ? lang : 'hi';
}
/** Unknown/missing context -> 'creator' (share UI is the default home). */
export function normalizeShareNoticeContext(context) {
  return SHARE_NOTICE_CONTEXTS.includes(context) ? context : 'creator';
}
export const SHARE_NOTICES = Object.freeze({
  hi: Object.freeze({
    creator:
      '🔗 इस लिंक की कोई expiry (समय-सीमा) नहीं है — पूरा गेम लिंक के अंदर ही है। जिसके पास ये लिंक होगा, वो गेम खेल सकेगा, और एक बार भेजा गया लिंक वापस या बंद नहीं किया जा सकता। इसलिए लिंक उन्हीं को भेजो जिन्हें तुम ये गेम खिलाना चाहते हो।',
    player:
      '🔗 ये गेम लिंक के अंदर ही आया है और इस लिंक की कोई expiry (समय-सीमा) नहीं है। जिसके पास ये लिंक होगा, वो गेम खेल सकेगा — तुम इसे आगे भेजोगे तो वो भी खेल सकेगा, और भेजने वाला इसे वापस या बंद नहीं कर सकता।',
    short:
      '🔗 इस लिंक की expiry नहीं है — जिसके पास लिंक होगा वो खेल सकेगा, और भेजा लिंक वापस नहीं लिया जा सकता।',
  }),
  en: Object.freeze({
    creator:
      '🔗 This link does not expire — the whole game is inside the link itself. Anyone who has the link can play the game, and once you send it, the link cannot be taken back or switched off. So send it to the people you want to play your game.',
    player:
      '🔗 This game arrived inside the link itself, and the link does not expire. Anyone who has the link can play — if you pass it on, they can play too, and the sender cannot take it back or switch it off.',
    short:
      '🔗 This link does not expire — anyone with it can play, and a sent link cannot be taken back.',
  }),
  hinglish: Object.freeze({
    creator:
      '🔗 Is link ki koi expiry (samay-seema) nahi hai — poora game link ke andar hi hai. Jiske paas ye link hoga, wo game khel sakega, aur ek baar bheja gaya link wapas ya band nahi kiya ja sakta. Isliye link unhi ko bhejo jinhe tum ye game khilana chahte ho.',
    player:
      '🔗 Ye game link ke andar hi aaya hai aur is link ki koi expiry (samay-seema) nahi hai. Jiske paas ye link hoga, wo game khel sakega — tum ise aage bhejoge to wo bhi khel sakega, aur bhejne wala ise wapas ya band nahi kar sakta.',
    short:
      '🔗 Is link ki expiry nahi hai — jiske paas link hoga wo khel sakega, aur bheja link wapas nahi liya ja sakta.',
  }),
});
/**
 * Notice for `lang` + `context` ('creator' default, or 'player').
 * Returns a fresh { lang, context, text, short } — lang/context are
 * the normalised values actually used, so callers can set attributes
 * from them. Unknown lang -> Hindi, unknown context -> creator.
 */
export function shareNotice(lang, context = 'creator') {
  const language = normalizeShareNoticeLang(lang);
  const ctx = normalizeShareNoticeContext(context);
  const entry = SHARE_NOTICES[language];
  return { lang: language, context: ctx, text: entry[ctx], short: entry.short };
}
/** Full notice text for `lang` + `context` (creator default). */
export function shareNoticeText(lang, context = 'creator') {
  return shareNotice(lang, context).text;
}
/** One-line notice for `lang` (status line / caption; same 3 facts). */
export function shareNoticeShortText(lang) {
  return SHARE_NOTICES[normalizeShareNoticeLang(lang)].short;
}
function clearChildren(el) {
  try {
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
      return;
    }
  } catch { /* fall through */ }
  try {
    // Cap: removeChild kuch na hataye to loop na ghume.
    let guard = 0;
    while (el.firstChild && typeof el.removeChild === 'function' && guard < 10000) {
      el.removeChild(el.firstChild);
      guard += 1;
    }
    if (!el.firstChild) return;
  } catch { /* fall through */ }
  try {
    el.textContent = '';
  } catch { /* best-effort; appending still works */ }
}
/**
 * Render the notice into host element `el` as
 * <p class="share-notice" data-context="creator|player" lang="…">,
 * replacing whatever was there (re-call on language change; it never
 * appends a second notice). `doc` is optional: el.ownerDocument, then
 * the global document, are used when it is omitted (pass a fake
 * document in tests). As a convenience, a document passed in the
 * `context` position is treated as `doc` with the creator context.
 * The host's own hidden state is the caller's: unhide it when the
 * notice should show. Returns the created <p>, or false when there
 * is no usable element/document — never throws.
 */
export function renderShareNotice(el, lang, context = 'creator', doc) {
  let owner;
  try {
    if (!el || typeof el !== 'object' || typeof el.appendChild !== 'function') {
      return false;
    }
    if (context && typeof context === 'object' && doc === undefined) {
      doc = context;
      context = 'creator';
    }
    owner =
      doc && typeof doc === 'object'
        ? doc
        : el.ownerDocument && typeof el.ownerDocument === 'object'
          ? el.ownerDocument
          : typeof document !== 'undefined'
            ? document
            : null;
    if (!owner || typeof owner.createElement !== 'function') return false;
  } catch {
    return false; // hostile getter/proxy wala element/document
  }
  const notice = shareNotice(lang, context);
  let p;
  try {
    p = owner.createElement('p');
    p.className = 'share-notice';
    p.setAttribute?.('lang', notice.lang === 'hinglish' ? 'hi-Latn' : notice.lang);
    p.setAttribute?.('data-lang', notice.lang);
    p.setAttribute?.('data-context', notice.context);
    if (p.dataset && typeof p.dataset === 'object') {
      try {
        p.dataset.lang = notice.lang;
        p.dataset.context = notice.context;
      } catch { /* attributes already set */ }
    }
    p.textContent = notice.text;
  } catch {
    return false;
  }
  clearChildren(el);
  try {
    el.appendChild(p);
  } catch {
    return false;
  }
  return p;
}
