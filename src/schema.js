// Kheluma game schema v1 — validation, creation, serialization.
// Vanilla JS, no dependencies. Shared contract for all Wave 1 modules.
// Wave 5 Task 63 hardening: validateGame never throws (hostile getters /
// proxies included), error lists are capped, entity ids are length-capped,
// and error path/message strings are truncated so a hostile id/type/key
// cannot amplify into a megabyte-sized error report.
import { validateRules, MAX_RULES } from "./rules.js";

export const SCHEMA_VERSION = 1;
export const MAX_JSON_BYTES = 512 * 1024;
export const TILE_SIZE = 32;

export const ENTITY_TYPES = [
  "start",
  "coin",
  "key",
  "door",
  "checkpoint",
  "goal",
  "hazard",
  "enemy",
  "movingPlatform",
  "signboard",
  "switch",
];

// Wave 9 (pilot-serving depth): background themes + music loops are
// settings ids, validated here so share/export/import all agree.
export const THEME_IDS = ["gali", "haveli", "mela", "pahad"];
export const MUSIC_IDS = ["none", "gali-dhun", "mela-dhun", "pahad-dhun"];
export const ENEMY_VARIANTS = ["normal", "flyer", "guardian"];

export const TILE = {
  EMPTY: 0,
  SOLID: 1,
  ONE_WAY: 2,
};

const LAYER_NAMES = ["background", "solid", "foreground"];
const MIN_SIZE = 4;
const MAX_SIZE = 256;
const MAX_ENTITIES = 2000;
/** Naam cap code points mein (UTF-16 units nahi: 80 emoji = 80). */
export const MAX_NAME_CHARS = 80;

// Mana chhupe nishan (Task 194): control, bidi override/isolate,
// zero-width space, word joiner, BOM, tag/noncharacter aadi.
// ZWNJ/ZWJ NAHI: Hindi conjunct (क्‍ष) + family emoji inhi se bante
// hain — pehle ye space ban kar naam tod dete the.
// eslint-disable-next-line no-control-regex
const NAME_HIDDEN_CHARS = /[\u0000-\u001F\u007F-\u009F\u00AD\u034F\u061C\u180E\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFC\uFDD0-\uFDEF\uFFFE\uFFFF]|\u{E0001}|[\u{E0020}-\u{E007F}]/gu;

// Task 199 apvaad: England/Scotland/Wales ke subdivision jhande
// tag-sequence se bante hain (🏴 + tag akshar + cancel tag) — ye
// teen poori, sahi sequence dikhne wale jhande hain, chhupa spoof
// nahi. Sirf ye teen exact sequence bachein; akela/kata tag nishan
// ab bhi mana hai (upar wala regex).
const SUBDIVISION_FLAGS = [
  "\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}", // England
  "\u{1F3F4}\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}", // Scotland
  "\u{1F3F4}\u{E0067}\u{E0062}\u{E0077}\u{E006C}\u{E0073}\u{E007F}", // Wales
];
const SUBDIVISION_FLAG_RE =
  /(\u{1F3F4}(?:\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}|\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}|\u{E0067}\u{E0062}\u{E0077}\u{E006C}\u{E0073})\u{E007F})/gu;

let graphemeSegmenter = null;
function segmentGraphemes(text) {
  try {
    graphemeSegmenter ??= new Intl.Segmenter("hi", { granularity: "grapheme" });
    return [...graphemeSegmenter.segment(text)].map((s) => s.segment);
  } catch {
    return null; // purana engine: code-point fallback neeche hai
  }
}

/** Grapheme-safe kaat: क्ष/family/flag/skin-tone aadha kabhi nahi. */
export function truncateGameName(name, maxChars = MAX_NAME_CHARS) {
  if (typeof name !== "string") return "";
  const max = Number.isInteger(maxChars) && maxChars > 0 ? maxChars : MAX_NAME_CHARS;
  const points = [...name];
  if (points.length <= max) return name;
  const graphemes = segmentGraphemes(name);
  if (graphemes) {
    let out = "";
    let used = 0;
    for (const g of graphemes) {
      const len = [...g].length;
      if (used + len > max) break;
      out += g;
      used += len;
    }
    if (out) return out;
    // Pehli hi grapheme cap se badi hai: neeche wala fallback chalega.
  }
  let sliced = points
    .slice(0, max)
    .join("")
    // Latka hua joiner / combining nishan / emoji modifier hatao,
    // taaki aadha akshar ya aadha emoji na bache.
    .replace(/[\u200C\u200D\p{Mn}\p{Me}\u{1F3FB}-\u{1F3FF}]+$/u, "")
    // Aadha tag-jhanda (subdivision sequence kata ho) bhi hatao.
    .replace(/[\u{E0020}-\u{E007F}]+$/u, "");
  // Aadha desh-jhanda: aakhir mein akela regional indicator bache
  // to woh kata hua jhanda hai (dabbe wala akshar dikhta hai).
  const riRun = sliced.match(/[\u{1F1E6}-\u{1F1FF}]+$/u);
  if (riRun && [...riRun[0]].length % 2 === 1) sliced = sliced.slice(0, -2);
  return sliced;
}

/** Naam saaf karo: NFC, chhupe nishan hatein, space sameto, cap. */
export function cleanGameName(name, maxChars = MAX_NAME_CHARS) {
  if (typeof name !== "string") return "";
  const max = Number.isInteger(maxChars) && maxChars > 0 ? maxChars : MAX_NAME_CHARS;
  const head = name.length > 4096 ? name.slice(0, 4096) : name;
  // Subdivision jhande pehle alag rakho, warna tag nishan saaf hokar
  // jhanda kaala jhanda ban jaata tha (Task 199).
  const cleaned = head
    .normalize("NFC")
    .split(SUBDIVISION_FLAG_RE)
    .map((part) =>
      SUBDIVISION_FLAGS.includes(part)
        ? part
        : [...part.replace(NAME_HIDDEN_CHARS, " ")]
            .filter((ch) => {
              const cp = ch.codePointAt(0);
              // Akela surrogate + plane noncharacter (…FFFE/…FFFF) hatao.
              return (cp < 0xd800 || cp > 0xdfff) && (cp & 0xfffe) !== 0xfffe;
            })
            .join("")
    )
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[\u200C\u200D\p{M}]+/u, "")
    .replace(/[\u200C\u200D]+$/u, "")
    .trim();
  return truncateGameName(cleaned, max).trimEnd().replace(/[\u200C\u200D]+$/u, "");
}

/** null = sahi; warna "not-string"|"empty"|"too-long"|"hidden-chars".
 *  Kinare/do space galti nahi (purana save kharab na ho). */
export function gameNameProblem(name) {
  if (typeof name !== "string") return "not-string";
  if (name.length > MAX_NAME_CHARS * 2) return "too-long"; // bina gine
  if ([...name].length > MAX_NAME_CHARS) return "too-long";
  NAME_HIDDEN_CHARS.lastIndex = 0;
  // Sahi subdivision jhande chhupe nishan nahi hain (Task 199);
  // unhe hata kar baaki naam jaancho, kata tag ab bhi pakda jaayega.
  if (NAME_HIDDEN_CHARS.test(name.replace(SUBDIVISION_FLAG_RE, ""))) {
    return "hidden-chars";
  }
  for (const ch of name) {
    const cp = ch.codePointAt(0);
    if ((cp >= 0xd800 && cp <= 0xdfff) || (cp & 0xfffe) === 0xfffe) {
      return "hidden-chars";
    }
  }
  if (!cleanGameName(name)) return "empty";
  return null;
}
/** Entity ids are `<type>-N` in the editor; 128 is generous headroom. */
export const MAX_ENTITY_ID_CHARS = 128;
/**
 * Cap on reported validation errors. No truncation-marker code yet:
 * a new code needs hi/en/hinglish entries in validator.js
 * VALIDATOR_MESSAGES first (coordinator follow-up), otherwise the
 * Hindi validator would show a code with no beginner message.
 */
export const MAX_VALIDATION_ERRORS = 100;
const MAX_ERROR_TEXT_CHARS = 256;

function err(code, path, message) {
  // Truncate: path/message may interpolate hostile strings (entity id,
  // type, rule key) — never echo them back at full length.
  return {
    code,
    path: String(path ?? "").slice(0, MAX_ERROR_TEXT_CHARS),
    message: String(message ?? "").slice(0, MAX_ERROR_TEXT_CHARS),
  };
}

function isPlainObject(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Validate a game object against schema v1.
 * Returns { ok, errors: [{ code, path, message }] } — never throws,
 * even for hostile objects (throwing getters, proxies, circular refs).
 * At most MAX_VALIDATION_ERRORS errors are reported.
 */
export function validateGame(game) {
  try {
    return validateGameInner(game);
  } catch {
    return {
      ok: false,
      errors: [err("BAD_GAME", "", "game could not be read safely")],
    };
  }
}

function validateGameInner(game) {
  const errors = [];
  const pushErr = (e) => {
    if (errors.length < MAX_VALIDATION_ERRORS) errors.push(e);
  };

  if (!isPlainObject(game)) {
    return { ok: false, errors: [err("BAD_GAME", "", "game must be an object")] };
  }

  // version
  if (game.version !== SCHEMA_VERSION) {
    pushErr(err("BAD_VERSION", "version", `version must be ${SCHEMA_VERSION}`));
  }

  // name (Task 194: khaali/sirf-space, chhupe nishan aur code-point
  // cap — Devanagari/Hinglish/emoji/mixed script sab sahi)
  const nameProblem = gameNameProblem(game.name);
  if (nameProblem === "too-long") {
    pushErr(err("BAD_NAME", "name", `name must be at most ${MAX_NAME_CHARS} chars`));
  } else if (nameProblem === "hidden-chars") {
    pushErr(err("BAD_NAME", "name", "name must not contain control or hidden characters"));
  } else if (nameProblem) {
    pushErr(err("BAD_NAME", "name", "name must be a non-empty string"));
  }

  // tileSize (contract fixes it at 32; tolerate absence? No — contract says tileSize:32)
  if (game.tileSize !== TILE_SIZE) {
    pushErr(err("BAD_TILE_SIZE", "tileSize", `tileSize must be ${TILE_SIZE}`));
  }

  // width / height
  const sizeOk = (v) => Number.isInteger(v) && v >= MIN_SIZE && v <= MAX_SIZE;
  const widthOk = sizeOk(game.width);
  const heightOk = sizeOk(game.height);
  if (!widthOk) {
    pushErr(err("BAD_SIZE", "width", `width must be an integer ${MIN_SIZE}..${MAX_SIZE}`));
  }
  if (!heightOk) {
    pushErr(err("BAD_SIZE", "height", `height must be an integer ${MIN_SIZE}..${MAX_SIZE}`));
  }

  // layers
  if (!isPlainObject(game.layers)) {
    pushErr(err("BAD_LAYERS", "layers", "layers must be an object"));
  } else {
    for (const layerName of LAYER_NAMES) {
      const layer = game.layers[layerName];
      const path = `layers.${layerName}`;
      if (!Array.isArray(layer)) {
        pushErr(err("LAYER_LENGTH", path, `${path} must be an array`));
        continue;
      }
      if (widthOk && heightOk && layer.length !== game.width * game.height) {
        pushErr(
          err("LAYER_LENGTH", path, `${path} length must be width*height (${game.width * game.height}), got ${layer.length}`)
        );
        continue;
      }
      if (layer.length > MAX_SIZE * MAX_SIZE) {
        // No legal map is bigger than this; don't tile-scan a hostile
        // mega-array just because width/height were also invalid.
        pushErr(err("LAYER_LENGTH", path, `${path} length exceeds ${MAX_SIZE * MAX_SIZE}`));
        continue;
      }
      for (let i = 0; i < layer.length; i++) {
        const t = layer[i];
        if (!Number.isInteger(t) || t < 0 || t > 99) {
          pushErr(err("BAD_TILE", `${path}[${i}]`, "tile id must be an integer 0..99"));
          break; // one error per layer is enough signal
        }
      }
    }
  }

  // entities
  if (!Array.isArray(game.entities)) {
    pushErr(err("BAD_ENTITIES", "entities", "entities must be an array"));
  } else {
    if (game.entities.length > MAX_ENTITIES) {
      pushErr(err("TOO_MANY_ENTITIES", "entities", `entities max ${MAX_ENTITIES}`));
    }
    const seenIds = new Set();
    let startCount = 0;
    // Over-cap entity lists are already invalid; only the first
    // MAX_ENTITIES get per-entity checks so hostile counts stay cheap.
    const entitiesToCheck =
      game.entities.length > MAX_ENTITIES
        ? game.entities.slice(0, MAX_ENTITIES)
        : game.entities;
    entitiesToCheck.forEach((e, i) => {
      const path = `entities[${i}]`;
      if (!isPlainObject(e)) {
        pushErr(err("BAD_ENTITY", path, "entity must be an object"));
        return;
      }
      if (
        typeof e.id !== "string" ||
        e.id.length === 0 ||
        e.id.length > MAX_ENTITY_ID_CHARS
      ) {
        pushErr(err("BAD_ENTITY_ID", `${path}.id`,
          `entity id must be a non-empty string of at most ${MAX_ENTITY_ID_CHARS} chars`));
      } else if (seenIds.has(e.id)) {
        pushErr(err("DUPLICATE_ID", `${path}.id`, `duplicate entity id "${e.id}"`));
      } else {
        seenIds.add(e.id);
      }
      if (!ENTITY_TYPES.includes(e.type)) {
        pushErr(err("BAD_ENTITY_TYPE", `${path}.type`, `unknown entity type "${e.type}"`));
      }
      if (e.type === "start") startCount++;
      const xOk = typeof e.x === "number" && Number.isFinite(e.x);
      const yOk = typeof e.y === "number" && Number.isFinite(e.y);
      if (!xOk || !yOk) {
        pushErr(err("BAD_ENTITY_POS", path, "entity x,y must be finite numbers (tile coordinates)"));
      } else if (widthOk && heightOk && (e.x < 0 || e.x >= game.width || e.y < 0 || e.y >= game.height)) {
        pushErr(err("ENTITY_OUT_OF_BOUNDS", path, "entity x,y must be within map bounds"));
      }
      if (e.props !== undefined && !isPlainObject(e.props)) {
        pushErr(err("BAD_ENTITY_PROPS", `${path}.props`, "props must be an object when present"));
      }
      if (e.type === "enemy" && isPlainObject(e.props) && e.props.variant !== undefined &&
          !ENEMY_VARIANTS.includes(e.props.variant)) {
        pushErr(err("BAD_ENTITY_PROPS", `${path}.props.variant`,
          `enemy variant must be one of ${ENEMY_VARIANTS.join("/")}`));
      }
    });
    if (startCount !== 1) {
      pushErr(err("START_COUNT", "entities", `exactly one start entity required, got ${startCount}`));
    }
  }

  // settings (optional object; lives/timeLimitSec typed when present)
  if (game.settings !== undefined && !isPlainObject(game.settings)) {
    pushErr(err("BAD_SETTINGS", "settings", "settings must be an object when present"));
  } else if (isPlainObject(game.settings)) {
    const { lives, timeLimitSec, theme, music, musicVolume, hud, endText } = game.settings;
    if (theme !== undefined && !THEME_IDS.includes(theme)) {
      pushErr(err("BAD_SETTINGS", "settings.theme", `theme must be one of ${THEME_IDS.join("/")}`));
    }
    // Legacy boolean music flag (pre-Wave-9 arbitrary settings) tolerated
    // and ignored; string ids must be known loops.
    if (music !== undefined && typeof music !== "boolean" && !MUSIC_IDS.includes(music)) {
      pushErr(err("BAD_SETTINGS", "settings.music", `music must be one of ${MUSIC_IDS.join("/")}`));
    }
    if (musicVolume !== undefined &&
        (typeof musicVolume !== "number" || !Number.isFinite(musicVolume) ||
         musicVolume < 0 || musicVolume > 1)) {
      pushErr(err("BAD_SETTINGS", "settings.musicVolume", "musicVolume must be 0..1"));
    }
    if (hud !== undefined) {
      if (!isPlainObject(hud)) {
        pushErr(err("BAD_SETTINGS", "settings.hud", "hud must be an object when present"));
      } else {
        for (const k of ["scoreLabel", "livesLabel", "timerLabel"]) {
          if (hud[k] !== undefined && (typeof hud[k] !== "string" || hud[k].length > 24)) {
            pushErr(err("BAD_SETTINGS", `settings.hud.${k}`, `${k} must be a string of at most 24 chars`));
          }
        }
        for (const k of ["showScore", "showLives", "showTimer"]) {
          if (hud[k] !== undefined && typeof hud[k] !== "boolean") {
            pushErr(err("BAD_SETTINGS", `settings.hud.${k}`, `${k} must be true or false`));
          }
        }
      }
    }
    if (endText !== undefined) {
      if (!isPlainObject(endText)) {
        pushErr(err("BAD_SETTINGS", "settings.endText", "endText must be an object when present"));
      } else {
        for (const k of ["win", "lose"]) {
          if (endText[k] !== undefined && (typeof endText[k] !== "string" || endText[k].length > 120)) {
            pushErr(err("BAD_SETTINGS", `settings.endText.${k}`, `${k} must be a string of at most 120 chars`));
          }
        }
      }
    }
    if (lives !== undefined && (!Number.isInteger(lives) || lives < 1 || lives > 99)) {
      pushErr(err("BAD_SETTINGS", "settings.lives", "lives must be an integer 1..99"));
    }
    if (timeLimitSec !== undefined &&
        (typeof timeLimitSec !== "number" || !Number.isFinite(timeLimitSec) ||
         timeLimitSec < 0 || timeLimitSec > 3600)) {
      pushErr(err("BAD_SETTINGS", "settings.timeLimitSec", "timeLimitSec must be 0..3600 (0 = no timer)"));
    }
  }

  // rules (optional Jab/Agar/Toh cards; whitelist-validated, no eval)
  if (game.rules !== undefined) {
    // Over-cap rule lists are already invalid; validate only the first
    // MAX_RULES in detail so a hostile list cannot amplify errors/work.
    let rulesToCheck = game.rules;
    if (Array.isArray(game.rules) && game.rules.length > MAX_RULES) {
      pushErr(err("TOO_MANY_RULES", "rules", `at most ${MAX_RULES} rules are allowed`));
      rulesToCheck = game.rules.slice(0, MAX_RULES);
    }
    const rv = validateRules(rulesToCheck);
    for (const e of rv.errors) pushErr(err(e.code, e.path, e.message));
  }

  // Serialized size cap (Task 195): already-invalid game par poora
  // JSON.stringify nahi — vishaal naam/props planted record se CPU/
  // memory amplification hota tha. Props/settings ke string kul
  // lambai pehle gin lo (early bail); tabhi stringify, woh bounded hai.
  if (errors.length === 0) {
    let textChars = 0;
    const stack = [game.settings, ...(Array.isArray(game.entities) ? game.entities.map((e) => e?.props) : [])];
    const seen = new Set();
    while (stack.length && textChars <= MAX_JSON_BYTES) {
      const v = stack.pop();
      if (typeof v === "string") textChars += v.length;
      else if (v && typeof v === "object" && !seen.has(v)) {
        seen.add(v);
        for (const k of Object.keys(v)) { textChars += k.length; stack.push(v[k]); }
      }
    }
    if (textChars > MAX_JSON_BYTES) {
      pushErr(err("TOO_LARGE", "", `serialized game exceeds ${MAX_JSON_BYTES} bytes`));
    } else {
      try {
        const bytes = new TextEncoder().encode(JSON.stringify(game)).length;
        if (bytes > MAX_JSON_BYTES) {
          pushErr(err("TOO_LARGE", "", `serialized game exceeds ${MAX_JSON_BYTES} bytes`));
        }
      } catch {
        pushErr(err("TOO_LARGE", "", "game is not JSON-serializable"));
      }
    }
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Create a minimal valid game: solid floor row, one start, one goal.
 */
export function createEmptyGame(options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  let name, width, height;
  try {
    ({ name = "मेरा गेम", width = 20, height = 12 } = opts);
  } catch {
    name = "मेरा गेम"; width = 20; height = 12; // hostile getter
  }
  const w = Number.isInteger(width) ? Math.min(MAX_SIZE, Math.max(MIN_SIZE, width)) : 20;
  const h = Number.isInteger(height) ? Math.min(MAX_SIZE, Math.max(MIN_SIZE, height)) : 12;
  const size = w * h;
  const solid = new Array(size).fill(TILE.EMPTY);
  const floorRow = h - 1;
  for (let x = 0; x < w; x++) solid[floorRow * w + x] = TILE.SOLID;
  return {
    version: SCHEMA_VERSION,
    // Naam saaf + grapheme-safe cap; khaali/galat naam par Hindi
    // default (pehle String(null)="null" aur aadha emoji banta tha).
    name: cleanGameName(name) || "मेरा गेम",
    tileSize: TILE_SIZE,
    width: w,
    height: h,
    layers: {
      background: new Array(size).fill(TILE.EMPTY),
      solid,
      foreground: new Array(size).fill(TILE.EMPTY),
    },
    entities: [
      { id: "start-1", type: "start", x: 1, y: floorRow - 1 },
      { id: "goal-1", type: "goal", x: w - 2, y: floorRow - 1 },
    ],
    settings: {},
  };
}

export function serializeGame(game) {
  return JSON.stringify(game);
}

/**
 * Parse game JSON text. Enforces the size cap BEFORE parsing.
 * Returns { ok, game, errors }.
 */
export function parseGame(text) {
  if (typeof text !== "string") {
    return { ok: false, game: null, errors: [err("BAD_JSON", "", "input must be a string")] };
  }
  // UTF-8 bytes >= code units, so an over-cap length is over-cap bytes:
  // reject before encoding (encoding a hostile mega-string allocates it).
  if (text.length > MAX_JSON_BYTES) {
    return {
      ok: false,
      game: null,
      errors: [err("TOO_LARGE", "", `input exceeds ${MAX_JSON_BYTES} bytes`)],
    };
  }
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > MAX_JSON_BYTES) {
    return {
      ok: false,
      game: null,
      errors: [err("TOO_LARGE", "", `input exceeds ${MAX_JSON_BYTES} bytes`)],
    };
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return { ok: false, game: null, errors: [err("BAD_JSON", "", `invalid JSON: ${e.message}`)] };
  }
  const { ok, errors } = validateGame(parsed);
  return { ok, game: ok ? parsed : null, errors };
}
