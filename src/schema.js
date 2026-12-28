// Kheluma game schema v1 — validation, creation, serialization.
// Vanilla JS, no dependencies. Shared contract for all Wave 1 modules.
import { validateRules } from "./rules.js";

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

export const TILE = {
  EMPTY: 0,
  SOLID: 1,
  ONE_WAY: 2,
};

const LAYER_NAMES = ["background", "solid", "foreground"];
const MIN_SIZE = 4;
const MAX_SIZE = 256;
const MAX_ENTITIES = 2000;
const MAX_NAME_CHARS = 80;

function err(code, path, message) {
  return { code, path, message };
}

function isPlainObject(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/**
 * Validate a game object against schema v1.
 * Returns { ok, errors: [{ code, path, message }] } — never throws.
 */
export function validateGame(game) {
  const errors = [];

  if (!isPlainObject(game)) {
    return { ok: false, errors: [err("BAD_GAME", "", "game must be an object")] };
  }

  // version
  if (game.version !== SCHEMA_VERSION) {
    errors.push(err("BAD_VERSION", "version", `version must be ${SCHEMA_VERSION}`));
  }

  // name
  if (typeof game.name !== "string" || game.name.length === 0) {
    errors.push(err("BAD_NAME", "name", "name must be a non-empty string"));
  } else if (game.name.length > MAX_NAME_CHARS) {
    errors.push(err("BAD_NAME", "name", `name must be at most ${MAX_NAME_CHARS} chars`));
  }

  // tileSize (contract fixes it at 32; tolerate absence? No — contract says tileSize:32)
  if (game.tileSize !== TILE_SIZE) {
    errors.push(err("BAD_TILE_SIZE", "tileSize", `tileSize must be ${TILE_SIZE}`));
  }

  // width / height
  const sizeOk = (v) => Number.isInteger(v) && v >= MIN_SIZE && v <= MAX_SIZE;
  const widthOk = sizeOk(game.width);
  const heightOk = sizeOk(game.height);
  if (!widthOk) {
    errors.push(err("BAD_SIZE", "width", `width must be an integer ${MIN_SIZE}..${MAX_SIZE}`));
  }
  if (!heightOk) {
    errors.push(err("BAD_SIZE", "height", `height must be an integer ${MIN_SIZE}..${MAX_SIZE}`));
  }

  // layers
  if (!isPlainObject(game.layers)) {
    errors.push(err("BAD_LAYERS", "layers", "layers must be an object"));
  } else {
    for (const layerName of LAYER_NAMES) {
      const layer = game.layers[layerName];
      const path = `layers.${layerName}`;
      if (!Array.isArray(layer)) {
        errors.push(err("LAYER_LENGTH", path, `${path} must be an array`));
        continue;
      }
      if (widthOk && heightOk && layer.length !== game.width * game.height) {
        errors.push(
          err("LAYER_LENGTH", path, `${path} length must be width*height (${game.width * game.height}), got ${layer.length}`)
        );
        continue;
      }
      for (let i = 0; i < layer.length; i++) {
        const t = layer[i];
        if (!Number.isInteger(t) || t < 0 || t > 99) {
          errors.push(err("BAD_TILE", `${path}[${i}]`, "tile id must be an integer 0..99"));
          break; // one error per layer is enough signal
        }
      }
    }
  }

  // entities
  if (!Array.isArray(game.entities)) {
    errors.push(err("BAD_ENTITIES", "entities", "entities must be an array"));
  } else {
    if (game.entities.length > MAX_ENTITIES) {
      errors.push(err("TOO_MANY_ENTITIES", "entities", `entities max ${MAX_ENTITIES}`));
    }
    const seenIds = new Set();
    let startCount = 0;
    game.entities.forEach((e, i) => {
      const path = `entities[${i}]`;
      if (!isPlainObject(e)) {
        errors.push(err("BAD_ENTITY", path, "entity must be an object"));
        return;
      }
      if (typeof e.id !== "string" || e.id.length === 0) {
        errors.push(err("BAD_ENTITY_ID", `${path}.id`, "entity id must be a non-empty string"));
      } else if (seenIds.has(e.id)) {
        errors.push(err("DUPLICATE_ID", `${path}.id`, `duplicate entity id "${e.id}"`));
      } else {
        seenIds.add(e.id);
      }
      if (!ENTITY_TYPES.includes(e.type)) {
        errors.push(err("BAD_ENTITY_TYPE", `${path}.type`, `unknown entity type "${e.type}"`));
      }
      if (e.type === "start") startCount++;
      const xOk = typeof e.x === "number" && Number.isFinite(e.x);
      const yOk = typeof e.y === "number" && Number.isFinite(e.y);
      if (!xOk || !yOk) {
        errors.push(err("BAD_ENTITY_POS", path, "entity x,y must be finite numbers (tile coordinates)"));
      } else if (widthOk && heightOk && (e.x < 0 || e.x >= game.width || e.y < 0 || e.y >= game.height)) {
        errors.push(err("ENTITY_OUT_OF_BOUNDS", path, "entity x,y must be within map bounds"));
      }
      if (e.props !== undefined && !isPlainObject(e.props)) {
        errors.push(err("BAD_ENTITY_PROPS", `${path}.props`, "props must be an object when present"));
      }
    });
    if (startCount !== 1) {
      errors.push(err("START_COUNT", "entities", `exactly one start entity required, got ${startCount}`));
    }
  }

  // settings (optional object; lives/timeLimitSec typed when present)
  if (game.settings !== undefined && !isPlainObject(game.settings)) {
    errors.push(err("BAD_SETTINGS", "settings", "settings must be an object when present"));
  } else if (isPlainObject(game.settings)) {
    const { lives, timeLimitSec } = game.settings;
    if (lives !== undefined && (!Number.isInteger(lives) || lives < 1 || lives > 99)) {
      errors.push(err("BAD_SETTINGS", "settings.lives", "lives must be an integer 1..99"));
    }
    if (timeLimitSec !== undefined &&
        (typeof timeLimitSec !== "number" || !Number.isFinite(timeLimitSec) ||
         timeLimitSec < 0 || timeLimitSec > 3600)) {
      errors.push(err("BAD_SETTINGS", "settings.timeLimitSec", "timeLimitSec must be 0..3600 (0 = no timer)"));
    }
  }

  // rules (optional Jab/Agar/Toh cards; whitelist-validated, no eval)
  if (game.rules !== undefined) {
    const rv = validateRules(game.rules);
    for (const e of rv.errors) errors.push(err(e.code, e.path, e.message));
  }

  // serialized size cap
  try {
    const bytes = new TextEncoder().encode(JSON.stringify(game)).length;
    if (bytes > MAX_JSON_BYTES) {
      errors.push(err("TOO_LARGE", "", `serialized game exceeds ${MAX_JSON_BYTES} bytes`));
    }
  } catch {
    errors.push(err("TOO_LARGE", "", "game is not JSON-serializable"));
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Create a minimal valid game: solid floor row, one start, one goal.
 */
export function createEmptyGame({ name = "मेरा गेम", width = 20, height = 12 } = {}) {
  const w = Number.isInteger(width) ? Math.min(MAX_SIZE, Math.max(MIN_SIZE, width)) : 20;
  const h = Number.isInteger(height) ? Math.min(MAX_SIZE, Math.max(MIN_SIZE, height)) : 12;
  const size = w * h;
  const solid = new Array(size).fill(TILE.EMPTY);
  const floorRow = h - 1;
  for (let x = 0; x < w; x++) solid[floorRow * w + x] = TILE.SOLID;
  return {
    version: SCHEMA_VERSION,
    name: String(name).slice(0, MAX_NAME_CHARS) || "मेरा गेम",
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
