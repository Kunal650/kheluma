// Kheluma signboard text cards + dialogue-lite: pure logic, safe
// HTML strings, no DOM/deps, Hindi-first. Sim {type:'signboard',

import { tri, triTable } from './strings.js';

export const MAX_SIGNBOARD_CHARS = 280;

const DL = { hi: 'ठीक है', en: 'OK', hinglish: 'Theek hai' };
const AL = { hi: 'बोर्ड का संदेश', en: 'Signboard message', hinglish: 'Board ka sandesh' };

function normalizeLang(lang) {
  return lang === 'en' ? 'en' : 'hi';
}

// Task 252: generic text ka lang script se pehchano.
function scriptLang(t, u) {
  const c = (r) => (t.match(r) || []).length, d = c(/[\u0900-\u097F]/g), l = c(/[A-Za-z]/g);
  return d > l ? 'hi' : l > d || u !== 'hi' ? (u === 'en' ? 'en' : 'hi-Latn') : 'hi';
}

/** Escape text for safe insertion into HTML content or attribute values. */
export function escapeHTML(v) {
  const m = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(v ?? '').replace(/[&<>"']/g, (c) => m[c]);
}

let graphemeSegmenter = null;

// Task 286: UTF-16 budget mein grapheme-safe kaat — poora
// grapheme fit ho tabhi bache (ZWJ/flag/skin-tone/conjunct/
// combining aadha nahi), rules.js truncateGraphemes jaisa.
// Wahan se import circular hota (rules escapeHTML yahin se
// leta hai). Segmenter na ho to code-point fallback.
function clampGraphemes(text, maxLength) {
  if (text.length <= maxLength) return text;
  let segments = null;
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      graphemeSegmenter ??= new Intl.Segmenter('hi', { granularity: 'grapheme' });
      segments = graphemeSegmenter.segment(text);
    }
  } catch { segments = null; }
  let out = '';
  for (const part of segments ?? text) {
    const s = segments ? part.segment : part;
    if (out.length + s.length > maxLength) break;
    out += s;
  }
  // Pehle se latka high surrogate kinare par na bache.
  return out.replace(/[\uD800-\uDBFF]$/, '');
}

// Strip control characters (keeping \n for multi-line boards), trim,
// and cap length grapheme-safe. Tabs become a single space.
export function cleanSignboardText(value) {
  if (typeof value !== 'string') return '';
  const c = value.replace(/\r\n?/g, '\n').replace(/\t/g, ' ')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g, '').trim();
  return c.length > MAX_SIGNBOARD_CHARS
    ? clampGraphemes(c, MAX_SIGNBOARD_CHARS).trimEnd() : c;
}

// Pick the best text for the requested language.
// Order: selected language first, then hi -> en -> generic text.
function pickText(e, raw) {
  const lang = normalizeLang(raw);
  const p = e && typeof e === 'object' && e.props && typeof e.props === 'object' ? e.props : {};
  for (const k of lang === 'en' ? ['textEn', 'textHi', 'text'] : ['textHi', 'textEn', 'text']) {
    const text = cleanSignboardText(p[k]);
    if (text) return { text, lang: k === 'text' ? scriptLang(text, raw) : k === 'textEn' ? 'en' : 'hi' };
  }
  return { text: '', lang };
}

/**
 * Text for a signboard entity in the selected language ('hi' default),
 * falling back hi -> en -> props.text -> ''. Capped and control-stripped.
 */
export function signboardText(entity, lang = 'hi') {
  return pickText(entity, lang).text;
}

/**
 * Build a display card { id, text, lang } for an entity, or null when the
 * board has no usable text. card.lang is the language the text is actually
 * in (after fallback), so callers can set the lang attribute correctly.
 */
export function createTextCard(entity, lang = 'hi') {
  const picked = pickText(entity, lang);
  if (!picked.text) return null;
  const id = entity && typeof entity.id === 'string' && entity.id ? entity.id : null;
  return { id, text: picked.text, lang: picked.lang };
}

// Dialogue-lite state machine (pure).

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

/** Card HTML: text escaped; hinglish label Roman (Task 267). */
export function signboardCardHTML(card, lang) {
  if (!card || typeof card.text !== 'string' || !card.text.trim()) return '';
  const raw = lang ?? card.lang;
  const u = raw === 'hinglish' || raw === 'hi-Latn' ? 'hinglish'
    : normalizeLang(raw), cl = card.lang;
  // Task 252: hi-Latn bacha rahe, hinglish bhi hi-Latn bane.
  // Wave 42 Task 272: card.lang na ho ya anjaan ho to UI
  // bhasha andaza nahi — board text ki script hi sach hai
  // (Devanagari board Hinglish UI mein hi-Latn na bane).
  const tl = ['hi', 'en', 'hi-Latn'].includes(cl) ? cl
    : cl === 'hinglish' ? 'hi-Latn' : scriptLang(card.text, u);
  const body = escapeHTML(cleanSignboardText(card.text)).replace(/\n/g, '<br>');
  const id = card.id ? ` data-signboard-id="${escapeHTML(card.id)}"` : '';
  return `<div class="signboard-card" role="dialog" aria-label="${AL[u]}"${id}><p class="signboard-text" lang="${tl}">${body}</p><button type="button" class="signboard-dismiss" data-action="dismiss-signboard">${DL[u]}</button></div>`;
}

// Board text likhna: naya board rakhte hi caller prompt karke
// setSignboardText() se likhe. Dhyaan: placeEntity() deep COPY

/** Naye board ke sandesh ki zyada-se-zyada lambai (display cap 280 alag hai). */
export const MAX_SIGNBOARD_TEXT_CHARS = 120;

/** prompt() ke liye sawaal, teeno bhashaon mein. */
export const SIGNBOARD_LABELS = tri('बोर्ड पर क्या लिखना है?', 'What should the board say?', 'Board par kya likhna hai?');

/** Board text saaf karo: control chars aur < > hatao, zyada
 * space ek, trim, 120 akshar cap. Non-string par ''. Markup
 * kabhi HTML nahi banta (render par escapeHTML doosri parat). */
// Likhne wala saaf roop, cap se pehle — validateSignboardText
// ka truncated isi lambai se sach bolta hai.
function writeCleaned(value) {
  return value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F-\u009F\uFEFF]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function clampWriteText(cleaned) {
  if (cleaned.length <= MAX_SIGNBOARD_TEXT_CHARS) return cleaned;
  // Task 286: kaat grapheme-safe — aadha grapheme na bache.
  return clampGraphemes(cleaned, MAX_SIGNBOARD_TEXT_CHARS).trimEnd();
}

export function sanitizeSignboardText(value) {
  if (typeof value !== 'string') return '';
  return clampWriteText(writeCleaned(value));
}

/** Board text bina badle jaancho: {ok,text,truncated,errors} —
 * text saaf roop, truncated jab 120 se zyada kata, errors
 * [{code,messageHi/En/Hinglish}]. Khaali text ok nahi; lamba
 * error nahi (surakshit kat jaata hai). */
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
          messageHinglish: 'Board ka sandesh shabdon me likho.',
        },
      ],
    };
  }
  const cleaned = writeCleaned(value);
  const text = clampWriteText(cleaned);
  // Task 286: bada grapheme poora girne par text 119 se chhota
  // reh sakta hai, phir bhi kata to hai — truncated sach bole.
  const truncated = cleaned.length > MAX_SIGNBOARD_TEXT_CHARS;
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

/* Entity ke board par `text` likho (saaf karke, 120 akshar tak). (Wave 25 comment shrink; poori jaankari docs/ mein) */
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

/** Board ka maujooda sandesh: setSignboardText wala har bhasha
 * mein waisa hi; purana textHi/textEn bhi yahin se (280 display
 * cap ke saath, purana sandesh na kate). */
export function getSignboardText(entity, lang = 'hi') {
  return signboardText(entity, lang === 'en' ? 'en' : 'hi');
}

// Rakhe board ka sandesh badalna: findSignboardAt() se board
// dhoondho, SIGNBOARD_EDIT_LABELS prompt purane sandesh ke saath,

/** Board badalne ke label teeno bhasha mein: prompt(puranaText)
 * sawaal banata hai (caller purana text prompt default mein bhi
 * de), button/hint, done/cleared, notFound. */
export const SIGNBOARD_EDIT_LABELS = triTable({
  prompt: [(oldText) => {
      const old = cleanSignboardText(oldText);
      return old
        ? `बोर्ड का संदेश बदलो\nअभी लिखा है: “${old}”\nनया संदेश लिखो (खाली छोड़ोगे तो संदेश मिट जाएगा):`
        : 'बोर्ड का संदेश बदलो\nअभी बोर्ड खाली है। संदेश लिखो:';
    }, (oldText) => {
      const old = cleanSignboardText(oldText);
      return old
        ? `Change the board message\nIt says now: “${old}”\nWrite the new message (leave empty to erase it):`
        : 'Change the board message\nThe board is empty right now. Write a message:';
    }, (oldText) => {
      const old = cleanSignboardText(oldText);
      return old
        ? `Board ka sandesh badlo\nAbhi likha hai: “${old}”\nNaya sandesh likho (khaali chhodoge to sandesh mit jayega):`
        : 'Board ka sandesh badlo\nAbhi board khaali hai. Sandesh likho:';
    }],
  button: ["बोर्ड का संदेश बदलो", "Change the board message", "Board ka sandesh badlo"],
  hint: ["बोर्ड चुनकर रखे हुए बोर्ड पर टैप करो — उसका संदेश बदल जाएगा", "Pick the signboard, then tap a placed board to change its message", "Board chuno, phir rakhe hue board par tap karo — uska sandesh badal jayega"],
  done: ["✅ हो गया — बोर्ड का संदेश बदल गया!", "✅ Done — the board message has changed!", "✅ Ho gaya — board ka sandesh badal gaya!"],
  cleared: ["✅ हो गया — बोर्ड का संदेश मिट गया।", "✅ Done — the board message is erased.", "✅ Ho gaya — board ka sandesh mit gaya."],
  notFound: ["यहाँ कोई बोर्ड नहीं है — पहले बोर्ड रखो, फिर संदेश बदलो।", "There is no board here — place a signboard first, then change its message.", "Yahan koi board nahi hai — pehle board rakho, phir sandesh badlo."],
});

/** Tile (tx,ty) par rakha board: sirf type 'signboard', kai hon
 * to sabse upar wala. Returns live entity — COPY NAHI. Board na
 * mile/galat coords/kharab game par null, throw kabhi nahi. */
export function findSignboardAt(game, tx, ty) {
  if (!game || typeof game !== 'object' || !Array.isArray(game.entities)) return null;
  if (!Number.isInteger(tx) || !Number.isInteger(ty) || tx < 0 || ty < 0) return null;
  for (let i = game.entities.length - 1; i >= 0; i -= 1) {
    const entity = game.entities[i];
    if (
      entity &&
      typeof entity === 'object' &&
      entity.type === 'signboard' &&
      entity.x === tx &&
      entity.y === ty
    ) {
      return entity;
    }
  }
  return null;
}

/* Tile (tx, ty) wale board ka sandesh badlo. Board mile to live entity (Wave 25 comment shrink; poori jaankari docs/ mein) */
export function editSignboardText(game, tx, ty, text) {
  const board = findSignboardAt(game, tx, ty);
  if (!board) {
    return {
      ok: false,
      text: '',
      errors: [
        {
          code: 'SIGNBOARD_NOT_FOUND',
          messageHi: SIGNBOARD_EDIT_LABELS.hi.notFound,
          messageEn: SIGNBOARD_EDIT_LABELS.en.notFound,
          messageHinglish: SIGNBOARD_EDIT_LABELS.hinglish.notFound,
        },
      ],
    };
  }
  // Live entity par hi likho — findSignboardAt copy nahi deta.
  return setSignboardText(board, text);
}
