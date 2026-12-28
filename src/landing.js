// Kheluma share-link landing — Wave 3 Task 45 (pilot-support hardening).
//
// Pure helpers for the moment a player opens a shared link. This module
// decides WHAT the app should show; it touches no storage or network,
// and never treats hash content as code — a hash is data, decoded only
// by share.js. The one DOM-touching part is renderFirstVisit() (Wave 6
// Task 74), which builds nodes only inside a caller-passed element via
// createElement/textContent — no markup strings are ever parsed.
//
// Landing rule (play first, edit only via remix):
//   - A valid share hash lands in PLAY mode: the game starts first and
//     the remix button ("Apna version banao") is shown. There is no
//     direct-edit path into someone else's shared game — editing starts
//     from a remix copy (landingRemix()), so the original is never
//     mutated by a visitor. A hash asking for edit mode (`&mode=edit`)
//     alongside a game is therefore honoured only as far as "play
//     first, remix to edit"; it never opens the shared game in the
//     editor.
//   - No share payload (empty hash, plain anchor, `#edit`) is the
//     normal editor landing: mode 'edit', no game attached.
//   - A share-looking but broken/hostile hash is mode 'invalid' with a
//     named error code — never a silent fall-through to the demo game,
//     which would make a damaged link look like it worked.
//
// Hostile-input policy reuses share.js caps: the total hash length is
// capped (LANDING_MAX_HASH_CHARS, derived from MAX_SHARE_PAYLOAD_CHARS)
// before any decoding, and decodeShareHash() then enforces its own
// pre-decode payload cap, frame-header size cap, CRC, strict base64url
// alphabet, and the same sanitisation as JSON file import. Duplicate
// `g=` params are rejected as ambiguous instead of guessing which game
// the sender meant.
//
// Coordinator wiring (app.js, later): replace the isShareHash /
// decodeShareHash block with parseLandingHash(location.hash, { lang })
// + landingDecision(parsed); on 'play' enter play mode and unhide the
// remix button, on 'invalid' show decision.strings.invalidTitle/Body
// plus the error code, and wire the remix button to landingRemix().
//
// Vanilla JS, no dependencies beyond share.js, browser + Node.
import {
  decodeShareHash,
  remixCopy,
  MAX_SHARE_PAYLOAD_CHARS,
} from './share.js';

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

// Landing copy. Hindi-first; hinglish is Hindi in Latin script for
// players who read that faster. Every language carries the same keys
// (asserted in test/landing.test.js) so the UI never shows a blank.
// Brand descriptor stays verbatim English everywhere, per lock pack:
// "Kheluma: make 2D games in your browser" — maker tool, never
// play-and-earn positioning.
export const LANDING_STRINGS = Object.freeze({
  hi: Object.freeze({
    title: 'किसी ने तुम्हारे लिए गेम भेजा है!',
    subtitle: 'Kheluma: make 2D games in your browser',
    play: '▶ खेल खेलो',
    remix: '♻️ अपना वर्शन बनाओ',
    playFirstNote: 'पहले खेलकर देखो — पसंद आए तो अपना वर्शन बनाओ।',
    editViaRemixNote: 'बदलाव करना है? रीमिक्स से अपनी कॉपी बनाओ, असली गेम वैसा का वैसा रहेगा।',
    invalidTitle: 'ये लिंक खुल नहीं पाया',
    invalidBody: 'लिंक अधूरा या खराब लगता है। भेजने वाले से पूरा लिंक फिर से माँगो।',
    makeOwn: '✏️ अपना गेम बनाओ',
  }),
  en: Object.freeze({
    title: 'Someone shared a game with you!',
    subtitle: 'Kheluma: make 2D games in your browser',
    play: '▶ Play the game',
    remix: '♻️ Make your own version',
    playFirstNote: 'Play it first — if you like it, make your own version.',
    editViaRemixNote: 'Want to change it? Remix it into your own copy; the original stays untouched.',
    invalidTitle: 'This link could not be opened',
    invalidBody: 'The link looks incomplete or damaged. Ask the sender for the full link again.',
    makeOwn: '✏️ Make your own game',
  }),
  hinglish: Object.freeze({
    title: 'Kisi ne tumhare liye game bheja hai!',
    subtitle: 'Kheluma: make 2D games in your browser',
    play: '▶ Khel khelo',
    remix: '♻️ Apna version banao',
    playFirstNote: 'Pehle khel kar dekho — pasand aaye to apna version banao.',
    editViaRemixNote: 'Badlaav karna hai? Remix se apni copy banao, asli game waisa ka waisa rahega.',
    invalidTitle: 'Ye link khul nahi paaya',
    invalidBody: 'Link adhoora ya kharab lagta hai. Bhejne wale se poora link phir se maango.',
    makeOwn: '✏️ Apna game banao',
  }),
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
    // First error duplicated as `error` for callers that only need the
    // code; `errors` keeps the full share/schema list.
    error: errors[0] ?? null,
    errors,
    warnings,
    lang,
    requestedMode,
    // True only for a shared game: editing it requires a remix copy.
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

  // No hash at all is the plain editor landing, not an error.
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

  // Raw-length cap before trim() copies a hostile mega-string; the
  // trimmed cap below still applies exactly as before.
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

  // Length cap before any parsing/decoding work on hostile input.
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

  // Script-bearing schemes are never a landing; reject, don't interpret.
  if (/^(?:javascript|data|vbscript):/i.test(input)) {
    return result({
      mode: 'invalid',
      lang: preferredLang ?? 'hi',
      errors: [landingError('LANDING_BAD_INPUT', 'landing hash must not be a script URL')],
    });
  }

  // Reduce a full URL to its fragment; a URL without one is just the
  // editor landing. Bare payloads ('g1....', 'g=g1....') pass through.
  let fragment = input;
  const hashIndex = input.indexOf('#');
  if (hashIndex >= 0) fragment = input.slice(hashIndex + 1);
  else if (/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) {
    return result({ mode: 'edit', lang: preferredLang ?? 'hi' });
  }
  if (fragment === '') {
    return result({ mode: 'edit', lang: preferredLang ?? 'hi' });
  }

  // Manual param parse: no percent-decoding (a share payload is
  // base64url and needs none; '%' in it is invalid and share.js will
  // say so), no prototype tricks (Map, not a plain object).
  const params = new Map();
  let duplicateGame = false;
  for (const part of fragment.split('&')) {
    if (part === '') continue;
    const eq = part.indexOf('=');
    if (eq < 0) {
      // Bare token: 'play'/'edit' are mode requests, 'g1....' is a bare
      // share payload, anything else is a plain in-page anchor.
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
    // Anchor / mode-only / lang-only hash: editor landing. A play
    // request without a game has nothing to play, so it lands in edit
    // too (requestedMode still reports what was asked).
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

  // Reuse the share boundary wholesale: payload cap, strict base64url,
  // frame caps, CRC, sanitisation, schema validation.
  // payload already carries its 'g1.' version tag, so only the '#g='
  // param name is re-attached for the share decoder.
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

  // Play first — even when the hash asked for edit. Editing this game
  // is only possible through landingRemix().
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
      // Title is rendered as text by callers; only ever hand them a
      // real string, even if a caller forged the parsed object.
      title:
        typeof parsed.game?.name === 'string' && parsed.game.name
          ? parsed.game.name
          : strings.title,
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

// --- Wave 6 Task 74: first-visit 3-tap path (audit F7) ---------------------
//
// A first-time visitor should not have to choose between two similar
// template buttons or read the whole tour to start. The whole path is
// three taps, Hindi-first:
//   1 तैयार गेम चुनो   2 ▶ खेलो   3 ♻️ रीमिक्स करके अपना बनाओ
// firstVisitSteps() is the pure copy; renderFirstVisit() builds it as
// <ol class="first-visit-steps"><li data-step="1"><button
// data-action="template">…</button></li>…</ol> inside a caller element.
// Coordinator wiring: one delegated click listener on the container,
// reading button[data-action] ∈ template|play|remix — e.g. template →
// scroll to / focus #template-list (first button on a card), play →
// enter play mode, remix → remix the current/template game into an
// editable copy. Re-call renderFirstVisit on language change; it
// replaces its previous list instead of appending a second one.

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
