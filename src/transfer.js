// Kheluma JSON export/import. Sanitised round-trip: export ->
// import -> clean game ka canonical hash identical (editor.js).
// Import hostile-input boundary hai. Policy: STRIP + WARN, merge
// kabhi nahi.
// - Size cap (MAX_JSON_BYTES) parse se PEHLE raw text par.
// - Game scratch se fresh objects mein banta hai, sirf whitelisted
//   keys; unknown keys STRIPPED_KEY warning ke saath drop.
// - Dangerous keys (__proto__/constructor/prototype) har jagah
//   HOSTILE_KEY warning ke saath drop; merging hota hi nahi, isliye
//   prototype pollution construction se impossible (tested).
// - Entity props: primitives, unke arrays, ek level nested plain
//   object. Function/undefined/symbol/bigint, non-finite, gehri
//   nesting, lambe strings drop/truncate + warning. Script-jaisi
//   strings inert data hain, evaluate kabhi nahi; renderer escape
//   kare (signboard text ke liye pehle se zaroori hai).
// - rules: pehle MAX_RULES (100) sahi unique rules bachte hain;
//   kharab/duplicate/non-object/non-array INVALID_RULE_DROPPED,
//   usse zyada sahi hon to TRUNCATED warning; dangerous keys
//   pehle drop. Rule-loss warning warnings-cap ki baadh mein bhi
//   record hota hai taaki import notice kabhi chup na rahe.
// - settings bounded depth tak recursively sanitised; name saaf
//   (hidden/control out, grapheme-safe 80 code-point cap), kuch
//   usable na bache to Hindi default, game phir bhi import hota hai.
// - Sanitised result validateGame pass kare warna import fail,
//   schema codes ke saath, game:null.
// Export pehle validate karke sanitised form deta hai, isliye
// exported file hamesha saaf re-import hoti hai.
import { validateGame, MAX_JSON_BYTES, MAX_NAME_CHARS, cleanGameName } from './schema.js';
import { validateRules } from './rules.js';

export const MAX_RULES = 100;
/** Cap on sanitiser warnings (plus one WARNINGS_TRUNCATED marker,
 * plus pehla rule-loss warning har kind ka — Task 231, warn() dekho). */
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
  // Bounded report: hostile file ke hazaaron junk keys hazaaron
  // warning objects na banayein; path/message bhi truncated.
  // Task 231: rule-loss warning (INVALID_RULE_DROPPED, ya rules
  // TRUNCATED) cap bharne ke baad bhi pehli baar zaroor record
  // hota hai — warna junk keys ki baadh import notice ko daba
  // deti thi aur rule chup-chaap chhoot jaata tha. Extra zyada
  // se zyada 2 (ek har kind ka), report phir bhi bounded hai.
  const entry = {
    code,
    path: String(path ?? '').slice(0, 256),
    message: String(message ?? '').slice(0, 256),
  };
  if (warnings.length < MAX_SANITIZE_WARNINGS) {
    warnings.push(entry);
    return;
  }
  const ruleLoss = code === 'INVALID_RULE_DROPPED' ||
    (code === 'TRUNCATED' && entry.path === 'rules');
  if (ruleLoss && !warnings.some((w) => w.code === code &&
      (code !== 'TRUNCATED' || w.path === 'rules'))) {
    warnings.push(entry);
    return;
  }
  if (!warnings.some((w) => w.code === 'WARNINGS_TRUNCATED')) {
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
    // Task 231: INVALID_RULE_DROPPED hi do, DROPPED_VALUE nahi —
    // import notice sirf rule-loss codes par aata hai, warna
    // rules:"junk" wali file ke saare rule chup-chaap gayab the.
    warn(warnings, 'INVALID_RULE_DROPPED', 'rules', 'rules must be an array; dropped');
    return undefined;
  }
  // Wave 33 Task 229: pehle kharab/duplicate chhoote hain, phir
  // pehle MAX_RULES sahi unique bachte hain. Pehle ulta tha —
  // 100 par kaatne ke baad invalid hataane se sahi 101st bhi
  // jaata tha (99 bachte), aur duplicate id akela validate hokar
  // nikal jaata tha phir poora import DUPLICATE_ID se girta tha.
  const out = [];
  const seenIds = new Set();
  for (let i = 0; i < rules.length; i++) {
    if (out.length >= MAX_RULES) {
      warn(warnings, 'TRUNCATED', 'rules', `rules truncated to ${MAX_RULES}`);
      break;
    }
    const rule = rules[i];
    if (!isPlainObject(rule)) {
      // Task 231: upar wala hi kaaran — null/string/array rule
      // chhootne par bhi notice aana chahiye.
      warn(warnings, 'INVALID_RULE_DROPPED', `rules[${i}]`, 'rule must be a plain object; dropped');
      continue;
    }
    const clean = sanitizeObject(rule, DEEP_DEPTH, `rules[${i}]`, warnings);
    // Whitelist gate (Task 16): a rule that is not a valid Jab/Agar/Toh
    // card never survives import/export.
    if (!validateRules([clean]).ok) {
      warn(warnings, 'INVALID_RULE_DROPPED', `rules[${i}]`, 'rule failed whitelist validation; dropped');
      continue;
    }
    if (seenIds.has(clean.id)) {
      warn(warnings, 'INVALID_RULE_DROPPED', `rules[${i}]`, 'duplicate rule id; dropped');
      continue;
    }
    seenIds.add(clean.id);
    out.push(clean);
  }
  return out;
}

/** Game whitelisted keys se dobara banao (props/rules/settings
 * sanitised). Absent optional keys absent rehte hain, clean game
 * identical banta hai (same hash). {game,warnings}; non-object
 * input waisa hi wapas taaki validateGame asal error bole. */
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
      // Naam saaf: control/bidi/tag nishan hatein, grapheme-safe
      // cap (aadha emoji kabhi nahi), sirf chhupe nishan wala naam
      // Hindi default paata hai — naam se poora import nahi rukta.
      // Markup naam saaf text rehta hai, render escape karta hai.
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

/** Game naam se safe download filename (lowercase ASCII, digits,
 * hyphens). Hindi-only naam par "kheluma-game.json" fallback;
 * asal Hindi naam file ke andar rehta hai. */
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

/** Game JSON text import karo (untrusted; size cap parse se
 * pehle). {ok,game,errors,warnings}, ok false par game null.
 * Codes: TOO_LARGE, BAD_JSON, schema codes. Warnings mein
 * HOSTILE_KEY samet sab strip/drop/truncate report hota hai. */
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
