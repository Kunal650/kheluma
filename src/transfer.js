// Kheluma JSON export/import — Wave 1 Task 20.
// Sanitised round-trip: export -> import -> identical canonical hash for
// any clean game (see gameHash in editor.js).
//
// Import is the hostile-input boundary. Policy: STRIP + WARN, never merge.
//   - Size cap (MAX_JSON_BYTES) is checked on the raw text BEFORE parsing.
//   - The sanitised game is rebuilt from scratch into fresh objects, copying
//     only whitelisted keys. Unknown top-level / entity / layer keys are
//     dropped with a STRIPPED_KEY warning.
//   - Dangerous keys (__proto__, constructor, prototype) are dropped
//     wherever they appear, with a HOSTILE_KEY warning. Because nothing is
//     ever assigned through a dangerous key and no object merging happens,
//     prototype pollution is impossible by construction (tested).
//   - Entity props: primitives, arrays of primitives, or one level of
//     nested plain object. Functions/undefined/symbols/bigints, non-finite
//     numbers, deeper nesting and over-long strings are dropped/truncated
//     with warnings. Script-looking strings (e.g. "<script>...") are inert
//     data here: they are kept as plain strings, never evaluated; renderers
//     must escape them as text (they already must for any signboard text).
//   - rules (optional Jab/Agar/Toh cards): array capped at 100, each rule
//     must pass the Task 16 whitelist (validateRules) or it is dropped with
//     an INVALID_RULE_DROPPED warning; dangerous keys dropped first.
//   - settings: recursively sanitised plain object to a bounded depth.
//   - name cleaned (hidden/control chars out, grapheme-safe 80
//     code-point cap), truncated/cleaned with a warning; a name with
//     nothing usable left gets the Hindi default, game still imports.
//   - The sanitised result must then pass validateGame; if it does not,
//     import fails with the schema error codes and game: null.
//
// Export validates first, then exports the sanitised form (with warnings),
// so an exported file always re-imports cleanly. For a clean game the
// sanitiser strips nothing and the round-trip hash is identical.
//
// Vanilla JS, no dependencies, browser + Node compatible.
import { validateGame, MAX_JSON_BYTES, MAX_NAME_CHARS, cleanGameName } from './schema.js';
import { validateRules } from './rules.js';

export const MAX_RULES = 100;
/** Cap on sanitiser warnings (plus one WARNINGS_TRUNCATED marker). */
export const MAX_SANITIZE_WARNINGS = 100;
const MAX_STRING_CHARS = 1000;
const MAX_ARRAY_ITEMS = 100;
const MAX_OBJECT_KEYS = 100;
const PROPS_DEPTH = 1; // one level of nested plain object inside props
const DEEP_DEPTH = 4; // bounded recursion for rules / settings
const TOP_LEVEL_KEYS = [
  'version',
  'name',
  'tileSize',
  'width',
  'height',
  'layers',
  'entities',
  'settings',
  'rules',
];
const ENTITY_KEYS = ['id', 'type', 'x', 'y', 'props'];
const LAYER_KEYS = ['background', 'solid', 'foreground'];
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isPlainObject(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function warn(warnings, code, path, message) {
  // Bounded report: a hostile file with tens of thousands of junk keys
  // must not amplify into tens of thousands of warning objects. Path /
  // message are truncated for the same reason (hostile key names).
  if (warnings.length < MAX_SANITIZE_WARNINGS) {
    warnings.push({
      code,
      path: String(path ?? '').slice(0, 256),
      message: String(message ?? '').slice(0, 256),
    });
  } else if (warnings.length === MAX_SANITIZE_WARNINGS) {
    warnings.push({
      code: 'WARNINGS_TRUNCATED',
      path: '',
      message: `more than ${MAX_SANITIZE_WARNINGS} warnings; list truncated`,
    });
  }
}

function byteLength(text) {
  return new TextEncoder().encode(text).length;
}

/**
 * Sanitise one data value. Returns { keep, value } — keep:false means the
 * value is not inert plain data and must be dropped by the caller.
 * `depth` is how many more levels of plain-object/array nesting are allowed
 * below this value.
 */
function sanitizeValue(value, depth, path, warnings) {
  if (value === null || typeof value === 'boolean') return { keep: true, value };
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      warn(warnings, 'DROPPED_VALUE', path, 'non-finite number dropped');
      return { keep: false };
    }
    return { keep: true, value };
  }
  if (typeof value === 'string') {
    if (value.length > MAX_STRING_CHARS) {
      warn(warnings, 'TRUNCATED', path, `string truncated to ${MAX_STRING_CHARS} chars`);
      return { keep: true, value: value.slice(0, MAX_STRING_CHARS) };
    }
    return { keep: true, value };
  }
  if (Array.isArray(value)) {
    if (depth < 0) {
      warn(warnings, 'DROPPED_VALUE', path, 'nesting too deep, array dropped');
      return { keep: false };
    }
    let items = value;
    if (items.length > MAX_ARRAY_ITEMS) {
      warn(warnings, 'TRUNCATED', path, `array truncated to ${MAX_ARRAY_ITEMS} items`);
      items = items.slice(0, MAX_ARRAY_ITEMS);
    }
    const out = [];
    items.forEach((item, i) => {
      const r = sanitizeValue(item, depth - 1, `${path}[${i}]`, warnings);
      if (r.keep) out.push(r.value);
    });
    return { keep: true, value: out };
  }
  if (isPlainObject(value)) {
    if (depth < 0) {
      warn(warnings, 'DROPPED_VALUE', path, 'nesting too deep, object dropped');
      return { keep: false };
    }
    return { keep: true, value: sanitizeObject(value, depth, path, warnings) };
  }
  // function, undefined, symbol, bigint, class instance handled above as
  // plain only if object — anything else is not inert data.
  warn(warnings, 'DROPPED_VALUE', path, `${typeof value} value dropped`);
  return { keep: false };
}

/** Rebuild a plain object copying only safe keys with sanitised values. */
function sanitizeObject(obj, depth, path, warnings) {
  const out = {};
  let keys = Object.keys(obj);
  if (keys.length > MAX_OBJECT_KEYS) {
    warn(warnings, 'TRUNCATED', path, `object truncated to ${MAX_OBJECT_KEYS} keys`);
    keys = keys.slice(0, MAX_OBJECT_KEYS);
  }
  for (const key of keys) {
    const keyPath = path ? `${path}.${key}` : key;
    if (DANGEROUS_KEYS.has(key)) {
      warn(warnings, 'HOSTILE_KEY', keyPath, `dangerous key "${key}" dropped`);
      continue;
    }
    const r = sanitizeValue(obj[key], depth - 1, keyPath, warnings);
    if (r.keep) out[key] = r.value;
  }
  return out;
}

function sanitizeEntity(entity, index, warnings) {
  const path = `entities[${index}]`;
  if (!isPlainObject(entity)) return entity; // validateGame reports BAD_ENTITY
  const out = {};
  for (const key of Object.keys(entity)) {
    if (DANGEROUS_KEYS.has(key)) {
      warn(warnings, 'HOSTILE_KEY', `${path}.${key}`, `dangerous key "${key}" dropped`);
    } else if (!ENTITY_KEYS.includes(key)) {
      warn(warnings, 'STRIPPED_KEY', `${path}.${key}`, `unknown entity key "${key}" stripped`);
    }
  }
  for (const key of ENTITY_KEYS) {
    if (!(key in entity)) continue;
    if (key === 'props') {
      // Non-object props are passed through so validateGame rejects them
      // with BAD_ENTITY_PROPS instead of silently fixing hostile input.
      out.props = isPlainObject(entity.props)
        ? sanitizeObject(entity.props, PROPS_DEPTH, `${path}.props`, warnings)
        : entity.props;
    } else {
      out[key] = entity[key];
    }
  }
  return out;
}

function sanitizeRules(rules, warnings) {
  if (!Array.isArray(rules)) {
    warn(warnings, 'DROPPED_VALUE', 'rules', 'rules must be an array; dropped');
    return undefined;
  }
  let items = rules;
  if (items.length > MAX_RULES) {
    warn(warnings, 'TRUNCATED', 'rules', `rules truncated to ${MAX_RULES}`);
    items = items.slice(0, MAX_RULES);
  }
  const out = [];
  items.forEach((rule, i) => {
    if (!isPlainObject(rule)) {
      warn(warnings, 'DROPPED_VALUE', `rules[${i}]`, 'rule must be a plain object; dropped');
      return;
    }
    const clean = sanitizeObject(rule, DEEP_DEPTH, `rules[${i}]`, warnings);
    // Whitelist gate (Task 16): a rule that is not a valid Jab/Agar/Toh
    // card never survives import/export.
    if (!validateRules([clean]).ok) {
      warn(warnings, 'INVALID_RULE_DROPPED', `rules[${i}]`, 'rule failed whitelist validation; dropped');
      return;
    }
    out.push(clean);
  });
  return out;
}

/**
 * Rebuild `game` from whitelisted keys only, sanitising props/rules/
 * settings. Absent optional keys (settings, rules, entity props) stay
 * absent, so a clean game sanitises to an identical game (same hash).
 * Returns { game, warnings }. Non-object input returns { game: input } so
 * validateGame can report the real error.
 */
export function sanitizeGame(game) {
  const warnings = [];
  if (!isPlainObject(game)) return { game, warnings };

  for (const key of Object.keys(game)) {
    if (DANGEROUS_KEYS.has(key)) {
      warn(warnings, 'HOSTILE_KEY', key, `dangerous key "${key}" dropped`);
    } else if (!TOP_LEVEL_KEYS.includes(key)) {
      warn(warnings, 'STRIPPED_KEY', key, `unknown top-level key "${key}" stripped`);
    }
  }

  const out = {};
  // Scalar contract fields pass through raw; validateGame judges them.
  for (const key of ['version', 'tileSize', 'width', 'height']) {
    if (key in game) out[key] = game[key];
  }
  if ('name' in game) {
    if (typeof game.name === 'string') {
      // Naam saaf karo (Task 194): control/bidi/tag nishan hatein,
      // khaali jagah sameti jaye, grapheme-safe cap lage (aadha
      // emoji/akshar kabhi nahi). Sirf khaali/chhupe nishan wala
      // naam Hindi default paata hai — naam ki wajah se poora game
      // import par nahi rukta. Markup wala naam ("<script>…") saaf
      // text hi rehta hai; render par escapeHTML/textContent hai.
      const cleaned = cleanGameName(game.name, MAX_NAME_CHARS);
      out.name = cleaned || 'मेरा गेम';
      if (out.name !== game.name) {
        if ([...game.name].length > MAX_NAME_CHARS) {
          warn(warnings, 'TRUNCATED', 'name', `name truncated to ${MAX_NAME_CHARS} chars`);
        } else {
          warn(warnings, 'NAME_CLEANED', 'name', 'name cleaned (hidden characters or extra spaces removed)');
        }
      }
    } else {
      out.name = game.name; // validateGame BAD_NAME dega
    }
  }
  if ('layers' in game) {
    if (isPlainObject(game.layers)) {
      const layers = {};
      for (const key of Object.keys(game.layers)) {
        if (DANGEROUS_KEYS.has(key)) {
          warn(warnings, 'HOSTILE_KEY', `layers.${key}`, `dangerous key "${key}" dropped`);
        } else if (!LAYER_KEYS.includes(key)) {
          warn(warnings, 'STRIPPED_KEY', `layers.${key}`, `unknown layer "${key}" stripped`);
        }
      }
      for (const key of LAYER_KEYS) {
        if (key in game.layers) {
          const layer = game.layers[key];
          layers[key] = Array.isArray(layer) ? layer.slice() : layer;
        }
      }
      out.layers = layers;
    } else {
      out.layers = game.layers; // validateGame reports BAD_LAYERS
    }
  }
  if ('entities' in game) {
    out.entities = Array.isArray(game.entities)
      ? game.entities.map((e, i) => sanitizeEntity(e, i, warnings))
      : game.entities; // validateGame reports BAD_ENTITIES
  }
  if ('settings' in game) {
    out.settings = isPlainObject(game.settings)
      ? sanitizeObject(game.settings, DEEP_DEPTH, 'settings', warnings)
      : game.settings; // validateGame reports BAD_SETTINGS
  }
  if ('rules' in game) {
    const rules = sanitizeRules(game.rules, warnings);
    if (rules !== undefined) out.rules = rules;
  }
  return { game: out, warnings };
}

/**
 * Safe download filename from a game name: lowercase ASCII letters, digits
 * and hyphens. A Hindi-only (or otherwise non-ASCII) name leaves nothing
 * safe, so it falls back to "kheluma-game.json" rather than producing an
 * empty or mangled filename. The game's real Hindi name stays inside the
 * file; only the filename is ASCII.
 */
export function gameFilename(name) {
  // Only a real string, and only its head: a hostile name object with a
  // throwing toString (or a mega-string) must not break/hang export.
  const slug = (typeof name === 'string' ? name.slice(0, 200) : '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return slug ? `${slug}.json` : 'kheluma-game.json';
}

/**
 * Export a game as pretty JSON.
 * Returns { ok, text, filename, errors, warnings } — text is null when
 * ok is false. Invalid games and oversize output are rejected with named
 * error codes (schema codes / TOO_LARGE).
 */
export function exportGameJSON(game) {
  const filename = gameFilename(isPlainObject(game) ? game.name : undefined);
  const { ok, errors } = validateGame(game);
  if (!ok) return { ok: false, text: null, filename, errors, warnings: [] };

  const { game: clean, warnings } = sanitizeGame(game);
  const text = JSON.stringify(clean, null, 2);
  if (byteLength(text) > MAX_JSON_BYTES) {
    return {
      ok: false,
      text: null,
      filename,
      errors: [
        { code: 'TOO_LARGE', path: '', message: `export exceeds ${MAX_JSON_BYTES} bytes` },
      ],
      warnings,
    };
  }
  return { ok: true, text, filename, errors: [], warnings };
}

/**
 * Import game JSON text (untrusted). Size cap is enforced BEFORE parsing.
 * Returns { ok, game, errors, warnings } — game is null when ok is false.
 * Error codes: TOO_LARGE, BAD_JSON, or validateGame schema codes.
 * Warnings report everything the sanitiser stripped/dropped/truncated,
 * including HOSTILE_KEY for __proto__/constructor/prototype attempts.
 */
export function importGameJSON(text) {
  if (typeof text !== 'string') {
    return {
      ok: false,
      game: null,
      errors: [{ code: 'BAD_JSON', path: '', message: 'input must be a string' }],
      warnings: [],
    };
  }
  // UTF-8 bytes >= code units: reject over-cap length before encoding
  // (encoding a hostile mega-string would allocate a copy of it first).
  if (text.length > MAX_JSON_BYTES || byteLength(text) > MAX_JSON_BYTES) {
    return {
      ok: false,
      game: null,
      errors: [
        { code: 'TOO_LARGE', path: '', message: `input exceeds ${MAX_JSON_BYTES} bytes` },
      ],
      warnings: [],
    };
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return {
      ok: false,
      game: null,
      errors: [{ code: 'BAD_JSON', path: '', message: `invalid JSON: ${e.message}` }],
      warnings: [],
    };
  }
  const { game: clean, warnings } = sanitizeGame(parsed);
  const { ok, errors } = validateGame(clean);
  return { ok, game: ok ? clean : null, errors, warnings };
}
