// Kheluma signboard text cards + dialogue-lite — Task 14.
// Pure logic and safe HTML strings. No DOM, no dependencies, Hindi-first.
// The sim emits { type: 'signboard', id } when the player reaches a board;
// the caller looks up the entity, builds a card, shows it, and resumes the
// game when the dialogue reports done.

export const MAX_SIGNBOARD_CHARS = 280;

const DISMISS_LABEL = { hi: 'ठीक है', en: 'OK' };
const DIALOG_LABEL = { hi: 'बोर्ड का संदेश', en: 'Signboard message' };

function normalizeLang(lang) {
  return lang === 'en' ? 'en' : 'hi';
}

/** Escape text for safe insertion into HTML content or attribute values. */
export function escapeHTML(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Strip control characters (keeping \n for multi-line boards), trim,
// and cap length. Tabs become a single space.
export function cleanSignboardText(value) {
  if (typeof value !== 'string') return '';
  const cleaned = value
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g, '')
    .trim();
  return cleaned.length > MAX_SIGNBOARD_CHARS
    ? cleaned.slice(0, MAX_SIGNBOARD_CHARS).trimEnd()
    : cleaned;
}

// Pick the best text for the requested language.
// Order: selected language first, then hi -> en -> generic text.
function pickText(entity, lang) {
  const props =
    entity && typeof entity === 'object' && entity.props && typeof entity.props === 'object'
      ? entity.props
      : {};
  const fields =
    lang === 'en'
      ? [['textEn', 'en'], ['textHi', 'hi'], ['text', lang]]
      : [['textHi', 'hi'], ['textEn', 'en'], ['text', lang]];
  for (const [field, fieldLang] of fields) {
    const text = cleanSignboardText(props[field]);
    if (text) return { text, lang: fieldLang };
  }
  return { text: '', lang };
}

/**
 * Text for a signboard entity in the selected language ('hi' default),
 * falling back hi -> en -> props.text -> ''. Capped and control-stripped.
 */
export function signboardText(entity, lang = 'hi') {
  return pickText(entity, normalizeLang(lang)).text;
}

/**
 * Build a display card { id, text, lang } for an entity, or null when the
 * board has no usable text. card.lang is the language the text is actually
 * in (after fallback), so callers can set the lang attribute correctly.
 */
export function createTextCard(entity, lang = 'hi') {
  const picked = pickText(entity, normalizeLang(lang));
  if (!picked.text) return null;
  const id =
    entity && typeof entity.id === 'string' && entity.id ? entity.id : null;
  return { id, text: picked.text, lang: picked.lang };
}

// --- Dialogue-lite state machine (pure: inputs are never mutated) ---

/**
 * Start a dialogue from an array of cards (null/empty cards are dropped).
 * Returns { cards, index, done }. An empty dialogue is done immediately.
 */
export function createDialogue(cards) {
  const usable = (Array.isArray(cards) ? cards : []).filter(
    (card) => card && typeof card.text === 'string' && card.text.trim(),
  );
  return { cards: usable, index: 0, done: usable.length === 0 };
}

/** The card currently on screen, or null when the dialogue is done. */
export function currentCard(dialogue) {
  if (!dialogue || dialogue.done) return null;
  return dialogue.cards[dialogue.index] ?? null;
}

export function isDialogueActive(dialogue) {
  return currentCard(dialogue) !== null;
}

/**
 * Dismiss/advance: move to the next card.
 * Returns { dialogue: nextState, done } — when done is true the caller
 * resumes the game. Advancing a finished dialogue stays done.
 */
export function advanceDialogue(dialogue) {
  if (!dialogue || dialogue.done || !Array.isArray(dialogue.cards)) {
    const empty = dialogue && Array.isArray(dialogue.cards)
      ? { cards: dialogue.cards, index: dialogue.cards.length, done: true }
      : createDialogue([]);
    return { dialogue: empty, done: true };
  }
  const index = dialogue.index + 1;
  const done = index >= dialogue.cards.length;
  return {
    dialogue: { cards: dialogue.cards, index: done ? dialogue.cards.length : index, done },
    done,
  };
}

// --- Safe HTML rendering ---

/**
 * HTML string for one card. All board text is escaped, so markup typed
 * into a signboard renders as inert text. Returns '' for an empty card.
 * lang ('hi' default) picks the dismiss label: 'ठीक है' / 'OK'.
 */
export function signboardCardHTML(card, lang) {
  if (!card || typeof card.text !== 'string' || !card.text.trim()) return '';
  const uiLang = normalizeLang(lang ?? card.lang);
  const textLang = normalizeLang(card.lang ?? uiLang);
  const body = escapeHTML(cleanSignboardText(card.text)).replace(/\n/g, '<br>');
  const idAttr = card.id ? ` data-signboard-id="${escapeHTML(card.id)}"` : '';
  return (
    `<div class="signboard-card" role="dialog" aria-label="${escapeHTML(DIALOG_LABEL[uiLang])}"${idAttr}>` +
    `<p class="signboard-text" lang="${textLang}">${body}</p>` +
    `<button type="button" class="signboard-dismiss" data-action="dismiss-signboard">${escapeHTML(DISMISS_LABEL[uiLang])}</button>` +
    `</div>`
  );
}

// ------------------------------------------ board text likhna (Wave 6, Task 76)
// Naye board par apna sandesh (NOVICE-AUDIT F5): board rakhte hi caller
// prompt(SIGNBOARD_LABELS[lang]) poochhkar setSignboardText() se likh de.
// Dhyaan: editor.placeEntity() entity ki deep COPY deta hai — set hamesha
// editor.game.entities wali asal (live) entity par karo, copy par nahi,
// warna text game mein save/share nahi hoga.

/** Naye board ke sandesh ki zyada-se-zyada lambai (display cap 280 alag hai). */
export const MAX_SIGNBOARD_TEXT_CHARS = 120;

/** prompt() ke liye sawaal, teeno bhashaon mein. */
export const SIGNBOARD_LABELS = Object.freeze({
  hi: 'बोर्ड पर क्या लिखना है?',
  en: 'What should the board say?',
  hinglish: 'Board par kya likhna hai?',
});

/**
 * Board text saaf karo: control character (newline/tab samet) aur < >
 * hatao, beech ke zyada space ek karo, trim karo, 120 akshar par kaato.
 * Non-string par '' milta hai. Markup board par kabhi HTML nahi banta —
 * render par escapeHTML bhi hai, ye pehli parat hai.
 */
export function sanitizeSignboardText(value) {
  if (typeof value !== 'string') return '';
  const cleaned = value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F-\u009F\uFEFF]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= MAX_SIGNBOARD_TEXT_CHARS) return cleaned;
  // Kaat-te waqt aadha surrogate pair na bache.
  return cleaned
    .slice(0, MAX_SIGNBOARD_TEXT_CHARS)
    .replace(/[\uD800-\uDBFF]$/, '')
    .trimEnd();
}

/**
 * Board text jaancho bina kuch badle.
 * Returns { ok, text, truncated, errors } — `text` saaf kiya hua roop hai
 * (jo setSignboardText likhega), `truncated` true jab 120 se zyada kaata
 * gaya, errors [{ code, messageHi, messageEn, messageHinglish }].
 * Khaali text ok nahi hai (board bina sandesh ke rahega); lamba text
 * error nahi hai kyunki wo surakshit kaat diya jaata hai.
 */
export function validateSignboardText(value) {
  if (typeof value !== 'string') {
    return {
      ok: false,
      text: '',
      truncated: false,
      errors: [
        {
          code: 'SIGNBOARD_NOT_TEXT',
          messageHi: 'बोर्ड का संदेश शब्दों में लिखो।',
          messageEn: 'Write the board message in words.',
          messageHinglish: 'Board ka sandesh shabdon mein likho.',
        },
      ],
    };
  }
  const text = sanitizeSignboardText(value);
  const truncated =
    value.replace(/[<>]/g, '').trim().length > MAX_SIGNBOARD_TEXT_CHARS &&
    text.length >= MAX_SIGNBOARD_TEXT_CHARS - 1;
  if (!text) {
    return {
      ok: false,
      text: '',
      truncated: false,
      errors: [
        {
          code: 'SIGNBOARD_EMPTY',
          messageHi: 'बोर्ड पर कुछ लिखा नहीं है — संदेश लिखो या खाली छोड़ दो।',
          messageEn: 'The board is blank — write a message or leave it empty.',
          messageHinglish: 'Board par kuch likha nahi hai — sandesh likho ya khaali chhod do.',
        },
      ],
    };
  }
  return { ok: true, text, truncated, errors: [] };
}

/**
 * Entity ke board par `text` likho (saaf karke, 120 akshar tak).
 * Ek hi canonical props.text likha jaata hai aur purane textHi/textEn
 * hata diye jaate hain, taaki khiladi ko har bhasha mein wahi dikhe jo
 * banane wale ne likha tha. Khaali string ('') sandesh mita deti hai.
 * prompt() cancel par null aata hai — null/non-string par kuch nahi
 * badalta (purana sandesh surakshit), sirf ok:false milta hai.
 * Returns { ok, text, errors }; kabhi throw nahi karta.
 * Entity asal (live) game entity honi chahiye, placeEntity ki copy nahi.
 */
export function setSignboardText(entity, text) {
  if (!entity || typeof entity !== 'object' || Array.isArray(entity)) {
    return {
      ok: false,
      text: '',
      errors: [
        {
          code: 'SIGNBOARD_BAD_ENTITY',
          messageHi: 'बोर्ड नहीं मिला — पहले बोर्ड रखो।',
          messageEn: 'No board found — place a signboard first.',
          messageHinglish: 'Board nahi mila — pehle board rakho.',
        },
      ],
    };
  }
  if (typeof text !== 'string') {
    return { ok: false, text: getSignboardText(entity), errors: validateSignboardText(text).errors };
  }
  const clean = sanitizeSignboardText(text);
  if (!entity.props || typeof entity.props !== 'object' || Array.isArray(entity.props)) {
    entity.props = {};
  }
  delete entity.props.textHi;
  delete entity.props.textEn;
  if (clean) entity.props.text = clean;
  else delete entity.props.text;
  return { ok: true, text: clean, errors: [] };
}

/**
 * Board ka maujooda sandesh ('hi' default; 'en' English, baaki Hindi
 * pehle). setSignboardText se likha text har bhasha mein waisa hi milta
 * hai; template/demo board ka purana textHi/textEn bhi yahin se milta
 * hai (display wali 280 cap ke saath, taaki purana sandesh na kate).
 */
export function getSignboardText(entity, lang = 'hi') {
  return signboardText(entity, lang === 'en' ? 'en' : 'hi');
}
