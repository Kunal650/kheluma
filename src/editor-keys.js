// Kheluma keyboard-only editor path (Wave 3 Task 49) — pure logic, no DOM.
//
// The canvas editor is tap/mouse first; this module is the complete
// keyboard route over the same editor core (src/editor.js): a cursor on
// the tile grid, arrows/WASD to move (clamped), Enter/Space to paint,
// E erase, F fill, 1-3 layer switch, [ ] brush cycle, { } (Shift+[ ])
// entity cycle, Shift+Enter place entity, Shift+E remove entity,
// Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z / Ctrl/Cmd+Y redo, ? for help.
// Every key returns an INTENT object for the caller to apply through
// editor.js (paintTile / eraseTile / fillTiles / placeEntity /
// removeEntityAt / undo / redo) — this module never mutates a game,
// never touches the DOM, and is fully testable in Node.
//
// Announcements are trilingual (hi default, en, hinglish — the three
// languages src/strings.js carries) so the caller can drop the right
// one into an aria-live region, and cursorLabel() gives the
// focus-visible cursor a spoken name (position + layer + brush).

import { LAYERS, ENTITY_PALETTE } from './editor.js';

export { LAYERS };

// Brushes are tile values editor.js accepts (0 empty, 1 solid,
// 2 one-way, 3-9 variants): the three a beginner paints with.
export const BRUSHES = Object.freeze([
  Object.freeze({ tile: 1, labelHi: 'ईंट', labelEn: 'Brick', labelHinglish: 'Eent' }),
  Object.freeze({ tile: 2, labelHi: 'प्लेटफ़ॉर्म', labelEn: 'Platform', labelHinglish: 'Platform' }),
  Object.freeze({ tile: 3, labelHi: 'सजावट', labelEn: 'Decoration', labelHinglish: 'Sajawat' }),
]);

// Layer names match src/strings.js (background/solid/foreground).
export const LAYER_LABELS = Object.freeze({
  background: Object.freeze({ hi: 'पीछे', en: 'Background', hinglish: 'Peeche' }),
  solid: Object.freeze({ hi: 'ज़मीन', en: 'Ground', hinglish: 'Zameen' }),
  foreground: Object.freeze({ hi: 'आगे', en: 'Foreground', hinglish: 'Aage' }),
});

// Roman-Hindi names for the entity palette (editor.js carries hi/en).
const ENTITY_HINGLISH = Object.freeze({
  start: 'Shuruaat', coin: 'Sikka', key: 'Chaabi', door: 'Darwaza',
  checkpoint: 'Checkpoint', goal: 'Manzil', hazard: 'Khatra',
  enemy: 'Dushman', flyer: 'Udne wala', guardian: 'Bada rakshak', movingPlatform: 'Chalta platform',
  signboard: 'Board', switch: 'Button',
});

export const ENTITY_CHOICES = Object.freeze(
  ENTITY_PALETTE.map((e) => Object.freeze({
    type: e.type,
    labelHi: e.labelHi,
    labelEn: e.labelEn,
    labelHinglish: ENTITY_HINGLISH[e.props?.variant] ?? ENTITY_HINGLISH[e.type] ?? e.labelEn,
  })),
);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const wrap = (i, n) => ((i % n) + n) % n;
const intOr = (v, fallback) => (Number.isInteger(v) ? v : fallback);

/**
 * Fresh keyboard-editor state. Defaults: cursor at (0,0) on the solid
 * layer, first brush (brick), first entity (start). Out-of-range
 * inputs are clamped/wrapped, never thrown — a keyboard path must not
 * crash mid-edit.
 */
export function createEditorKeysState(opts = {}) {
  if (!opts || typeof opts !== 'object') opts = {};
  const width = clamp(intOr(opts.width, 20), 1, 256);
  const height = clamp(intOr(opts.height, 12), 1, 256);
  const layer = LAYERS.includes(opts.layer) ? opts.layer : 'solid';
  return {
    width,
    height,
    x: clamp(intOr(opts.x, 0), 0, width - 1),
    y: clamp(intOr(opts.y, 0), 0, height - 1),
    layer,
    brushIndex: wrap(intOr(opts.brushIndex, 0), BRUSHES.length),
    entityIndex: wrap(intOr(opts.entityIndex, 0), ENTITY_CHOICES.length),
  };
}

// Defensive normalisation so handleEditorKey also accepts a hand-built
// or stale state (e.g. after the level was resized under the cursor).
function normalize(state) {
  return createEditorKeysState(state && typeof state === 'object' ? state : {});
}

export const currentBrush = (state) => BRUSHES[normalize(state).brushIndex];
export const currentEntity = (state) => ENTITY_CHOICES[normalize(state).entityIndex];

const layerLabel = (layer, lang) =>
  (LAYER_LABELS[layer] ?? LAYER_LABELS.solid)[lang] ?? LAYER_LABELS.solid.hi;
const brushLabel = (brush, lang) =>
  lang === 'en' ? brush.labelEn : lang === 'hinglish' ? brush.labelHinglish : brush.labelHi;
const entityLabel = (entity, lang) =>
  lang === 'en' ? entity.labelEn : lang === 'hinglish' ? entity.labelHinglish : entity.labelHi;

/**
 * Spoken name for the focus-visible cursor: 1-based column/row (how a
 * person counts), layer, brush and selected entity, per language.
 * Use as the cursor element's aria-label.
 */
export function cursorLabel(state) {
  const s = normalize(state);
  const brush = BRUSHES[s.brushIndex];
  const entity = ENTITY_CHOICES[s.entityIndex];
  return {
    hi: `कर्सर: कॉलम ${s.x + 1}, पंक्ति ${s.y + 1}, परत ${layerLabel(s.layer, 'hi')}, ब्रश ${brushLabel(brush, 'hi')}, चीज़ ${entityLabel(entity, 'hi')}`,
    en: `Cursor: column ${s.x + 1}, row ${s.y + 1}, layer ${layerLabel(s.layer, 'en')}, brush ${brushLabel(brush, 'en')}, thing ${entityLabel(entity, 'en')}`,
    hinglish: `Cursor: column ${s.x + 1}, pankti ${s.y + 1}, parat ${layerLabel(s.layer, 'hinglish')}, brush ${brushLabel(brush, 'hinglish')}, cheez ${entityLabel(entity, 'hinglish')}`,
  };
}

/**
 * aria-live announcement for an intent (or, with no intent, for the
 * cursor itself). Returns { hi, en, hinglish, ariaLive: 'polite' } —
 * the caller writes the active language into its live region.
 */
export function announcementFor(state, intent = null) {
  const s = normalize(state);
  const brush = BRUSHES[s.brushIndex];
  const entity = ENTITY_CHOICES[s.entityIndex];
  const pos = {
    hi: `कॉलम ${s.x + 1}, पंक्ति ${s.y + 1}`,
    en: `column ${s.x + 1}, row ${s.y + 1}`,
    hinglish: `column ${s.x + 1}, pankti ${s.y + 1}`,
  };
  let text;
  switch (intent?.type) {
    case 'move':
      text = intent.moved
        ? pos
        : {
            hi: `किनारा आ गया, ${pos.hi} से आगे नहीं जा सकते`,
            en: `Edge reached, cannot go further from ${pos.en}`,
            hinglish: `Kinaara aa gaya, ${pos.hinglish} se aage nahi ja sakte`,
          };
      break;
    case 'paint':
      text = {
        hi: `${brushLabel(brush, 'hi')} रखा, ${pos.hi}`,
        en: `Painted ${brushLabel(brush, 'en')} at ${pos.en}`,
        hinglish: `${brushLabel(brush, 'hinglish')} rakha, ${pos.hinglish}`,
      };
      break;
    case 'erase':
      text = {
        hi: `मिटाया, ${pos.hi}`,
        en: `Erased at ${pos.en}`,
        hinglish: `Mitaaya, ${pos.hinglish}`,
      };
      break;
    case 'fill':
      text = {
        hi: `${brushLabel(brush, 'hi')} से भरा, ${pos.hi} से शुरू`,
        en: `Filled with ${brushLabel(brush, 'en')} from ${pos.en}`,
        hinglish: `${brushLabel(brush, 'hinglish')} se bhara, ${pos.hinglish} se shuru`,
      };
      break;
    case 'placeEntity':
      text = {
        hi: `${entityLabel(entity, 'hi')} रखा, ${pos.hi}`,
        en: `Placed ${entityLabel(entity, 'en')} at ${pos.en}`,
        hinglish: `${entityLabel(entity, 'hinglish')} rakha, ${pos.hinglish}`,
      };
      break;
    case 'removeEntity':
      text = {
        hi: `चीज़ हटाई, ${pos.hi}`,
        en: `Removed the thing at ${pos.en}`,
        hinglish: `Cheez hataai, ${pos.hinglish}`,
      };
      break;
    case 'layer':
      text = {
        hi: `परत: ${layerLabel(s.layer, 'hi')}`,
        en: `Layer: ${layerLabel(s.layer, 'en')}`,
        hinglish: `Parat: ${layerLabel(s.layer, 'hinglish')}`,
      };
      break;
    case 'brush':
      text = {
        hi: `ब्रश: ${brushLabel(brush, 'hi')}`,
        en: `Brush: ${brushLabel(brush, 'en')}`,
        hinglish: `Brush: ${brushLabel(brush, 'hinglish')}`,
      };
      break;
    case 'entity':
      text = {
        hi: `चीज़: ${entityLabel(entity, 'hi')} (Shift+Enter से रखो)`,
        en: `Thing: ${entityLabel(entity, 'en')} (Shift+Enter to place)`,
        hinglish: `Cheez: ${entityLabel(entity, 'hinglish')} (Shift+Enter se rakho)`,
      };
      break;
    case 'undo':
      text = { hi: 'वापस किया', en: 'Undone', hinglish: 'Wapas kiya' };
      break;
    case 'redo':
      text = { hi: 'फिर से किया', en: 'Redone', hinglish: 'Phir se kiya' };
      break;
    case 'help':
      text = {
        hi: 'कीबोर्ड मदद खुली है',
        en: 'Keyboard help is open',
        hinglish: 'Keyboard madad khuli hai',
      };
      break;
    default:
      text = cursorLabel(s);
  }
  return { ...text, ariaLive: 'polite' };
}

/** The ? help listing: one row per key group, all three languages. */
export const EDITOR_KEY_HELP = Object.freeze([
  Object.freeze({ keys: '← ↑ ↓ → / W A S D', hi: 'कर्सर चलाओ', en: 'Move the cursor', hinglish: 'Cursor chalao' }),
  Object.freeze({ keys: 'Enter / Space', hi: 'टाइल रखो (रंगो)', en: 'Paint a tile', hinglish: 'Tile rakho (rango)' }),
  Object.freeze({ keys: 'Shift+Enter', hi: 'चुनी हुई चीज़ रखो', en: 'Place the chosen thing', hinglish: 'Chuni hui cheez rakho' }),
  Object.freeze({ keys: 'E', hi: 'टाइल मिटाओ', en: 'Erase a tile', hinglish: 'Tile mitao' }),
  Object.freeze({ keys: 'Shift+E', hi: 'चीज़ हटाओ', en: 'Remove a thing', hinglish: 'Cheez hatao' }),
  Object.freeze({ keys: 'F', hi: 'एक जैसा हिस्सा भरो', en: 'Fill a matching area', hinglish: 'Ek jaisa hissa bharo' }),
  Object.freeze({ keys: '1 / 2 / 3', hi: 'परत बदलो: पीछे, ज़मीन, आगे', en: 'Switch layer: background, ground, foreground', hinglish: 'Parat badlo: peeche, zameen, aage' }),
  Object.freeze({ keys: '[ ]', hi: 'ब्रश बदलो: ईंट, प्लेटफ़ॉर्म, सजावट', en: 'Change brush: brick, platform, decoration', hinglish: 'Brush badlo: eent, platform, sajawat' }),
  Object.freeze({ keys: '{ } (Shift+[ ])', hi: 'चीज़ बदलो', en: 'Change the thing to place', hinglish: 'Cheez badlo' }),
  Object.freeze({ keys: 'Home / End', hi: 'पंक्ति की शुरुआत / अंत पर जाओ', en: 'Go to the start / end of the row', hinglish: 'Pankti ki shuruaat / ant par jao' }),
  Object.freeze({ keys: 'Ctrl+Z', hi: 'वापस करो', en: 'Undo', hinglish: 'Wapas karo' }),
  Object.freeze({ keys: 'Ctrl+Shift+Z / Ctrl+Y', hi: 'फिर से करो', en: 'Redo', hinglish: 'Phir se karo' }),
  Object.freeze({ keys: '?', hi: 'यह मदद देखो', en: 'Show this help', hinglish: 'Ye madad dekho' }),
]);

/** Help as plain lines in one language ('hi' default, 'en', 'hinglish'). */
export function helpText(lang = 'hi') {
  const l = lang === 'en' || lang === 'hinglish' ? lang : 'hi';
  return EDITOR_KEY_HELP.map((row) => `${row.keys} — ${row[l]}`);
}

// Normalise a key press: a bare string ('ArrowLeft', 'e', '?') or a
// KeyboardEvent-like { key, code, ctrlKey, metaKey, shiftKey, altKey }.
// `code` is the fallback so WASD/[]/digits work on any layout, the
// same convention src/input.js uses for game keys.
function normalizeKey(input) {
  if (typeof input === 'string') return { key: input, code: '', ctrl: false, shift: false, alt: false };
  if (!input || typeof input !== 'object') return null;
  return {
    key: typeof input.key === 'string' ? input.key : '',
    code: typeof input.code === 'string' ? input.code : '',
    ctrl: !!(input.ctrlKey || input.metaKey),
    shift: !!input.shiftKey,
    alt: !!input.altKey,
  };
}

const MOVE_KEYS = Object.freeze({
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
});
const MOVE_CODES = Object.freeze({
  KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1],
});

/**
 * Handle one key press. Pure: the input state is never mutated.
 * Returns { state, intent, announcement, preventDefault } where
 * intent is one of:
 *   { type:'move', x, y, dx, dy, moved }
 *   { type:'paint'|'erase'|'fill', layer, x, y, tile? }
 *   { type:'placeEntity', entityType, x, y } / { type:'removeEntity', x, y }
 *   { type:'layer', layer, layerIndex }
 *   { type:'brush', brushIndex, tile } / { type:'entity', entityIndex, entityType }
 *   { type:'undo' } / { type:'redo' } / { type:'help', help }
 *   { type:'none', reason } — unknown key, preventDefault false so
 *   browser shortcuts (Alt+…, F-keys, typing) are never hijacked.
 */
export function handleEditorKey(state, input) {
  const s = normalize(state);
  const k = normalizeKey(input);
  const none = (reason) => ({
    state: s,
    intent: { type: 'none', reason },
    announcement: announcementFor(s, null),
    preventDefault: false,
  });
  if (!k || (!k.key && !k.code)) return none('no-key');
  if (k.alt) return none('alt-combo');

  const done = (next, intent) => ({
    state: next,
    intent,
    announcement: announcementFor(next, intent),
    preventDefault: true,
  });
  const lower = k.key.length === 1 ? k.key.toLowerCase() : k.key;

  // Undo / redo first: Ctrl/Cmd combos must not fall into letter keys.
  if (k.ctrl) {
    if (lower === 'z' || k.code === 'KeyZ') {
      return done(s, { type: k.shift ? 'redo' : 'undo' });
    }
    if (lower === 'y' || k.code === 'KeyY') return done(s, { type: 'redo' });
    return none('ctrl-combo');
  }

  // Cursor movement, clamped to the grid (edge = moved:false).
  const delta = MOVE_KEYS[lower] ?? MOVE_KEYS[k.key] ?? MOVE_CODES[k.code];
  if (delta) {
    const x = clamp(s.x + delta[0], 0, s.width - 1);
    const y = clamp(s.y + delta[1], 0, s.height - 1);
    const next = { ...s, x, y };
    return done(next, {
      type: 'move', x, y, dx: x - s.x, dy: y - s.y, moved: x !== s.x || y !== s.y,
    });
  }
  if (k.key === 'Home' || k.key === 'End') {
    const x = k.key === 'Home' ? 0 : s.width - 1;
    const next = { ...s, x };
    return done(next, {
      type: 'move', x, y: s.y, dx: x - s.x, dy: 0, moved: x !== s.x,
    });
  }

  // Paint / place, erase / remove, fill.
  if (k.key === 'Enter' || k.key === ' ' || k.key === 'Spacebar' || k.code === 'Space') {
    if (k.shift) {
      return done(s, {
        type: 'placeEntity',
        entityType: ENTITY_CHOICES[s.entityIndex].type,
        x: s.x, y: s.y,
      });
    }
    return done(s, {
      type: 'paint', layer: s.layer, x: s.x, y: s.y,
      tile: BRUSHES[s.brushIndex].tile,
    });
  }
  if (lower === 'e' || k.code === 'KeyE') {
    if (k.shift) return done(s, { type: 'removeEntity', x: s.x, y: s.y });
    return done(s, { type: 'erase', layer: s.layer, x: s.x, y: s.y, tile: 0 });
  }
  if (lower === 'f' || k.code === 'KeyF') {
    return done(s, {
      type: 'fill', layer: s.layer, x: s.x, y: s.y,
      tile: BRUSHES[s.brushIndex].tile,
    });
  }

  // Layer switch 1-3 (key or Digit code).
  const digit = /^[123]$/.test(k.key) ? Number(k.key)
    : /^Digit[123]$/.test(k.code) ? Number(k.code.slice(5)) : 0;
  if (digit) {
    const layer = LAYERS[digit - 1];
    return done({ ...s, layer }, { type: 'layer', layer, layerIndex: digit - 1 });
  }

  // Brush cycle [ ]; entity cycle { } (Shift+[ ] — the shifted key
  // value, or the bracket code with shift held).
  const bracket = k.code === 'BracketLeft' ? (k.shift ? '{' : '[')
    : k.code === 'BracketRight' ? (k.shift ? '}' : ']')
    : k.key === '[' || k.key === ']' || k.key === '{' || k.key === '}'
      ? k.key : '';
  if (bracket === '[' || bracket === ']') {
    const brushIndex = wrap(s.brushIndex + (bracket === ']' ? 1 : -1), BRUSHES.length);
    return done({ ...s, brushIndex }, {
      type: 'brush', brushIndex, tile: BRUSHES[brushIndex].tile,
    });
  }
  if (bracket === '{' || bracket === '}') {
    const entityIndex = wrap(
      s.entityIndex + (bracket === '}' ? 1 : -1), ENTITY_CHOICES.length);
    return done({ ...s, entityIndex }, {
      type: 'entity', entityIndex, entityType: ENTITY_CHOICES[entityIndex].type,
    });
  }

  // Help: '?' itself, or Shift+/ on layouts that report it that way.
  if (k.key === '?' || (k.shift && (k.key === '/' || k.code === 'Slash'))) {
    return done(s, { type: 'help', help: EDITOR_KEY_HELP });
  }

  return none('unknown-key');
}
