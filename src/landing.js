// Kheluma share-link landing — Wave 3 Task 45. Pure helpers for
// opening a shared link: decides WHAT to show, touches no
// storage/network, hash is data never code (decoded by share.js).
import {
  decodeShareHash,
  remixCopy,
  MAX_SHARE_PAYLOAD_CHARS,
} from './share.js';
import { triTable } from './strings.js'; // Task 171: compact [hi, en, hinglish] rows
import { cleanGameName } from './schema.js';

export const LANDING_MODES = Object.freeze(['play', 'edit', 'invalid']);
export const LANDING_LANGS = Object.freeze(['hi', 'en', 'hinglish']);

/**
 * Hard cap on the whole hash string, checked before decoding. The share
 * payload itself is capped at MAX_SHARE_PAYLOAD_CHARS by share.js; the
 * extra room here covers the '#g=' prefix plus small params such as
 * '&lang=hinglish&mode=play'. Anything longer is rejected outright
 * with SHARE_TOO_LARGE, reusing the share cap instead of inventing one.
 */
export const LANDING_MAX_HASH_CHARS = MAX_SHARE_PAYLOAD_CHARS + 1024;

export const LANDING_STRINGS = triTable({
  title: ["किसी ने तुम्हारे लिए गेम भेजा है!", "Someone shared a game with you!", "Kisi ne tumhare liye game bheja hai!"],
  subtitle: ["Kheluma: make 2D games in your browser", "Kheluma: make 2D games in your browser", "Kheluma: make 2D games in your browser"],
  play: ["▶ गेम खेलो", "▶ Play the game", "▶ Game khelo"],
  remix: ["♻️ अपना वर्शन बनाओ", "♻️ Make your own version", "♻️ Apna version banao"],
  playFirstNote: ["पहले खेलकर देखो — पसंद आए तो अपना वर्शन बनाओ।", "Play it first — if you like it, make your own version.", "Pehle khel kar dekho — pasand aaye to apna version banao."],
  editViaRemixNote: ["बदलाव करना है? रीमिक्स से अपनी कॉपी बनाओ, असली गेम वैसा का वैसा रहेगा।", "Want to change it? Remix it into your own copy; the original stays untouched.", "Badlaav karna hai? Remix se apni copy banao, asli game waisa ka waisa rahega."],
  invalidTitle: ["ये लिंक खुल नहीं पाया", "This link could not be opened", "Ye link khul nahi paaya"],
  invalidBody: ["लिंक अधूरा या खराब लगता है। भेजने वाले से पूरा लिंक फिर से माँगो।", "The link looks incomplete or damaged. Ask the sender for the full link again.", "Link adhoora ya kharab lagta hai. Bhejne wale se poora link phir se maango."],
  makeOwn: ["✏️ अपना गेम बनाओ", "✏️ Make your own game", "✏️ Apna game banao"],
});

/** Unknown/missing lang -> 'hi' (Hindi-first, never throws). */
export function normalizeLandingLang(lang) {
  return LANDING_LANGS.includes(lang) ? lang : 'hi';
}

/** Landing strings for `lang` (falls back to Hindi). */
export function landingStrings(lang) {
  return LANDING_STRINGS[normalizeLandingLang(lang)];
}

function landingError(code, message) {
  return { code, path: '', message };
}

function result({ mode, game = null, errors = [], warnings = [], lang, requestedMode = null }) {
  return {
    mode,
    ok: mode !== 'invalid',
    game,
    error: errors[0] ?? null,
    errors,
    warnings,
    lang,
    requestedMode,
    editRequiresRemix: mode === 'play',
  };
}

/**
 * Parse a location hash (also accepts a full URL containing one, a
 * bare 'g=g1....', or the bare 'g1....' payload — same forms as
 * decodeShareHash) into a landing mode.
 *
 * Returns { mode, ok, game, error, errors, warnings, lang,
 * requestedMode, editRequiresRemix } and never throws:
 *   mode 'play'    — valid share link; `game` is the sanitised game.
 *   mode 'edit'    — no share payload; normal editor landing, game null.
 *   mode 'invalid' — share-looking/hostile input; game null, error.code
 *                    is a named code (SHARE_* from share.js, or
 *                    LANDING_BAD_INPUT / LANDING_DUPLICATE_GAME here).
 *
 * Options: { lang } — the player's stored language wins when valid;
 * otherwise a `lang=` hash param is used; otherwise Hindi.
 * A `mode=play|edit` hash param is reported as requestedMode but never
 * overrides the play-first rule for a shared game.
 */
export function parseLandingHash(hash, options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const preferredLang = LANDING_LANGS.includes(opts.lang) ? opts.lang : null;

  if (hash === null || hash === undefined) {
    return result({ mode: 'edit', lang: preferredLang ?? 'hi' });
  }
  if (typeof hash !== 'string') {
    return result({
      mode: 'invalid',
      lang: preferredLang ?? 'hi',
      errors: [landingError('LANDING_BAD_INPUT', 'landing hash must be a string')],
    });
  }

  if (hash.length > LANDING_MAX_HASH_CHARS + 4096) {
    return result({
      mode: 'invalid',
      lang: preferredLang ?? 'hi',
      errors: [
        landingError(
          'SHARE_TOO_LARGE',
          `share link exceeds ${LANDING_MAX_HASH_CHARS} chars`
        ),
      ],
    });
  }

  const input = hash.trim();
  if (input === '' || input === '#') {
    return result({ mode: 'edit', lang: preferredLang ?? 'hi' });
  }

  if (input.length > LANDING_MAX_HASH_CHARS) {
    return result({
      mode: 'invalid',
      lang: preferredLang ?? 'hi',
      errors: [
        landingError(
          'SHARE_TOO_LARGE',
          `share link exceeds ${LANDING_MAX_HASH_CHARS} chars`
        ),
      ],
    });
  }

  if (/^(?:javascript|data|vbscript):/i.test(input)) {
    return result({
      mode: 'invalid',
      lang: preferredLang ?? 'hi',
      errors: [landingError('LANDING_BAD_INPUT', 'landing hash must not be a script URL')],
    });
  }

  let fragment = input;
  const hashIndex = input.indexOf('#');
  if (hashIndex >= 0) fragment = input.slice(hashIndex + 1);
  else if (/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) {
    return result({ mode: 'edit', lang: preferredLang ?? 'hi' });
  }
  if (fragment === '') {
    return result({ mode: 'edit', lang: preferredLang ?? 'hi' });
  }

  const params = new Map();
  let duplicateGame = false;
  for (const part of fragment.split('&')) {
    if (part === '') continue;
    const eq = part.indexOf('=');
    if (eq < 0) {
      if (part === 'play' || part === 'edit') {
        if (!params.has('mode')) params.set('mode', part);
      } else if (/^g\d+\./.test(part) || part === 'g1') {
        if (params.has('g')) duplicateGame = true;
        else params.set('g', part);
      }
      continue;
    }
    const key = part.slice(0, eq);
    const value = part.slice(eq + 1);
    if (!/^[a-z][a-z0-9_-]*$/i.test(key)) continue; // ignore junk keys
    if (key === 'g' && params.has('g')) duplicateGame = true;
    else if (!params.has(key)) params.set(key, value);
  }

  const hashLang = LANDING_LANGS.includes(params.get('lang'))
    ? params.get('lang')
    : null;
  const lang = preferredLang ?? hashLang ?? 'hi';
  const requestedMode =
    params.get('mode') === 'play' || params.get('mode') === 'edit'
      ? params.get('mode')
      : null;

  if (duplicateGame) {
    return result({
      mode: 'invalid',
      lang,
      requestedMode,
      errors: [
        landingError('LANDING_DUPLICATE_GAME', 'share link carries more than one game'),
      ],
    });
  }

  if (!params.has('g')) {
    return result({ mode: 'edit', lang, requestedMode });
  }

  const payload = params.get('g');
  if (payload === '') {
    return result({
      mode: 'invalid',
      lang,
      requestedMode,
      errors: [landingError('SHARE_EMPTY', 'share link carries no game payload')],
    });
  }

  const decoded = decodeShareHash(`#g=${payload}`);
  if (!decoded.ok) {
    return result({
      mode: 'invalid',
      lang,
      requestedMode,
      errors: decoded.errors,
      warnings: decoded.warnings,
    });
  }

  return result({
    mode: 'play',
    game: decoded.game,
    warnings: decoded.warnings,
    lang,
    requestedMode,
  });
}

function isParsedLanding(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    LANDING_MODES.includes(value.mode) &&
    'game' in value &&
    'errors' in value
  );
}

/**
 * Turn a hash (or a parseLandingHash result) into the UI decision:
 * which screen first, which buttons exist, and what the primary
 * action is. Pure data — the caller renders it.
 *
 *   play:    screen 'play', autoPlay true, actions ['play', 'remix'],
 *            remix button shown, NO direct edit button
 *            (canEditDirectly false, editVia 'remix').
 *   edit:    screen 'edit', actions ['edit'], canEditDirectly true.
 *   invalid: screen 'error', actions ['make-own'], no game to play or
 *            remix; error code + localised strings explain the link.
 *
 * `title` is the shared game's (sanitised) name in play mode, else the
 * localised landing title. Options: { lang } as in parseLandingHash;
 * when a parsed result is passed, options.lang still wins if valid.
 */
export function landingDecision(hashOrParsed, options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const parsed = isParsedLanding(hashOrParsed)
    ? hashOrParsed
    : parseLandingHash(hashOrParsed, opts);
  const lang = LANDING_LANGS.includes(opts.lang)
    ? opts.lang
    : normalizeLandingLang(parsed.lang);
  const strings = landingStrings(lang);
  const base = {
    mode: parsed.mode,
    lang,
    strings,
    game: parsed.mode === 'play' ? parsed.game : null,
    error: parsed.error ?? null,
    errors: parsed.errors ?? [],
    warnings: parsed.warnings ?? [],
    requestedMode: parsed.requestedMode ?? null,
  };

  if (parsed.mode === 'play') {
    return {
      ...base,
      screen: 'play',
      title: cleanGameName(parsed.game?.name) || strings.title,
      autoPlay: true,
      primaryAction: 'play',
      actions: ['play', 'remix'],
      showPlayButton: true,
      showRemixButton: true,
      showEditButton: false,
      canEditDirectly: false,
      editVia: 'remix',
    };
  }
  if (parsed.mode === 'edit') {
    return {
      ...base,
      screen: 'edit',
      title: strings.title,
      autoPlay: false,
      primaryAction: 'edit',
      actions: ['edit'],
      showPlayButton: false,
      showRemixButton: false,
      showEditButton: true,
      canEditDirectly: true,
      editVia: 'direct',
    };
  }
  return {
    ...base,
    screen: 'error',
    title: strings.invalidTitle,
    autoPlay: false,
    primaryAction: 'make-own',
    actions: ['make-own'],
    showPlayButton: false,
    showRemixButton: false,
    showEditButton: false,
    canEditDirectly: false,
    editVia: null,
  };
}

/**
 * The only edit path for a shared game: a remix copy the visitor owns.
 * Accepts a hash or parseLandingHash result. On success returns
 * { ok: true, mode: 'edit', game: remixCopy, errors: [] } — the copy
 * has a fresh id and remix name suffix (share.js remixCopy), and
 * mutating it never touches the shared original. For edit/invalid
 * landings there is no shared game to remix, so it returns ok:false
 * with LANDING_NO_SHARED_GAME instead of inventing one.
 * Options: { lang, idGen } forwarded to remixCopy.
 */
export function landingRemix(hashOrParsed, options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const parsed = isParsedLanding(hashOrParsed)
    ? hashOrParsed
    : parseLandingHash(hashOrParsed, opts);
  if (parsed.mode !== 'play' || !parsed.game) {
    return {
      ok: false,
      mode: parsed.mode,
      game: null,
      error: landingError(
        'LANDING_NO_SHARED_GAME',
        'only a valid shared game can be remixed'
      ),
      errors: parsed.errors?.length
        ? parsed.errors
        : [landingError('LANDING_NO_SHARED_GAME', 'only a valid shared game can be remixed')],
    };
  }
  const lang = LANDING_LANGS.includes(opts.lang)
    ? opts.lang
    : normalizeLandingLang(parsed.lang);
  return {
    ok: true,
    mode: 'edit',
    game: remixCopy(parsed.game, { lang, idGen: opts.idGen }),
    error: null,
    errors: [],
  };
}


export const FIRST_VISIT_ACTIONS = Object.freeze(['template', 'play', 'remix']);

const FIRST_VISIT_LABELS = Object.freeze({
  hi: Object.freeze([
    'तैयार गेम चुनो',
    '▶ खेलो',
    '♻️ रीमिक्स करके अपना बनाओ',
  ]),
  en: Object.freeze([
    'Pick a ready-made game',
    '▶ Play',
    '♻️ Remix it and make it yours',
  ]),
  hinglish: Object.freeze([
    'Taiyaar game chuno',
    '▶ Khelo',
    '♻️ Remix karke apna banao',
  ]),
});

/**
 * The 3 first-visit steps for `lang` (unknown lang -> Hindi).
 * Returns a fresh array of fresh objects on every call:
 *   [{ step: 1, action: 'template', label, text },
 *    { step: 2, action: 'play',     label, text },
 *    { step: 3, action: 'remix',    label, text }]
 * `text` mirrors `label` for callers that render plain text.
 */
export function firstVisitSteps(lang) {
  const language = normalizeLandingLang(lang);
  return FIRST_VISIT_LABELS[language].map((label, i) => ({
    step: i + 1,
    action: FIRST_VISIT_ACTIONS[i],
    label,
    text: label,
  }));
}

function clearChildren(el) {
  try {
    if (typeof el.replaceChildren === 'function') {
      el.replaceChildren();
      return;
    }
  } catch { /* fall through */ }
  try {
    while (el.firstChild && typeof el.removeChild === 'function') {
      el.removeChild(el.firstChild);
    }
    if (!el.firstChild) return;
  } catch { /* fall through */ }
  try {
    el.textContent = '';
  } catch { /* best-effort; appending still works */ }
}

/**
 * Render the 3-tap first-visit path into `el`, replacing whatever was
 * there. `doc` is optional: el.ownerDocument, then the global document,
 * are used when it is omitted (pass a fake document in tests).
 * Buttons carry data-action="template|play|remix" for coordinator
 * wiring; labels are set via textContent only.
 * Returns the created <ol>, or false when there is no usable element /
 * document — never throws.
 */
export function renderFirstVisit(el, lang, doc) {
  if (!el || typeof el !== 'object' || typeof el.appendChild !== 'function') {
    return false;
  }
  const owner =
    doc && typeof doc === 'object'
      ? doc
      : el.ownerDocument && typeof el.ownerDocument === 'object'
        ? el.ownerDocument
        : typeof document !== 'undefined'
          ? document
          : null;
  if (!owner || typeof owner.createElement !== 'function') return false;
  const language = normalizeLandingLang(lang);
  let ol;
  try {
    ol = owner.createElement('ol');
    ol.className = 'first-visit-steps';
    ol.setAttribute?.('lang', language === 'hinglish' ? 'hi-Latn' : language);
    ol.setAttribute?.('data-lang', language);
    for (const step of firstVisitSteps(language)) {
      const li = owner.createElement('li');
      li.className = 'first-visit-step';
      li.setAttribute?.('data-step', String(step.step));
      const button = owner.createElement('button');
      button.type = 'button';
      button.className = 'first-visit-action';
      button.setAttribute?.('data-action', step.action);
      if (button.dataset && typeof button.dataset === 'object') {
        try { button.dataset.action = step.action; } catch { /* attribute already set */ }
      }
      button.textContent = step.label;
      li.appendChild(button);
      ol.appendChild(li);
    }
  } catch {
    return false;
  }
  clearChildren(el);
  try {
    el.appendChild(ol);
  } catch {
    return false;
  }
  return ol;
}
