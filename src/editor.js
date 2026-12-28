// Kheluma editor core — Wave 1 Tasks 7-9
// Paint / erase / flood-fill on 3 layers, entity palette, undo/redo.
// Vanilla JS, no dependencies, browser + Node compatible.
//
// Game JSON v1 contract:
//   { version:1, name, tileSize:32, width, height,
//     layers:{ background, solid, foreground },  // flat row-major int arrays
//     entities:[{ id, type, x, y, props? }] }     // x,y are tile coords
// Tiles: 0 empty, 1 solid, 2 one-way, 3-9 variants.
//
// ENTITY_TYPES single source of truth is src/schema.js; re-exported here
// for editor consumers.
import { ENTITY_TYPES, THEME_IDS, MUSIC_IDS } from './schema.js';

export { ENTITY_TYPES };

export const LAYERS = ['background', 'solid', 'foreground'];

// Hindi-first palette (labelHi is what the UI shows by default).
export const ENTITY_PALETTE = [
  { type: 'start', labelHi: 'शुरुआत', labelEn: 'Start' },
  { type: 'coin', labelHi: 'सिक्का', labelEn: 'Coin' },
  { type: 'key', labelHi: 'चाबी', labelEn: 'Key' },
  { type: 'door', labelHi: 'दरवाज़ा', labelEn: 'Door' },
  { type: 'checkpoint', labelHi: 'चेकपॉइंट', labelEn: 'Checkpoint' },
  { type: 'goal', labelHi: 'मंज़िल', labelEn: 'Goal' },
  { type: 'hazard', labelHi: 'ख़तरा', labelEn: 'Hazard' },
  { type: 'enemy', labelHi: 'दुश्मन', labelEn: 'Enemy' },
  { type: 'enemy', labelHi: 'उड़ने वाला', labelEn: 'Flyer', props: { variant: 'flyer' } },
  { type: 'enemy', labelHi: 'बड़ा रक्षक', labelEn: 'Guardian', props: { variant: 'guardian' } },
  { type: 'movingPlatform', labelHi: 'चलता प्लेटफ़ॉर्म', labelEn: 'Moving Platform' },
  { type: 'signboard', labelHi: 'बोर्ड', labelEn: 'Signboard' },
  { type: 'switch', labelHi: 'बटन', labelEn: 'Switch' },
];

const MAX_UNDO = 1000;

function deepCopy(value) {
  if (value === undefined) return undefined;
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

/**
 * Create an editor around a deep copy of `game`.
 * The caller's game object is never mutated.
 * Missing layers/entities structures are filled in so editing never crashes;
 * a valid v1 game is preserved exactly.
 */
export function createEditor(game) {
  if (!isPlainObject(game)) throw new TypeError('createEditor: game must be an object');
  const copy = deepCopy(game);
  if (!isPlainObject(copy.layers)) copy.layers = {};
  const size = Number.isInteger(copy.width) && Number.isInteger(copy.height)
    ? copy.width * copy.height
    : 0;
  for (const layer of LAYERS) {
    if (!Array.isArray(copy.layers[layer])) copy.layers[layer] = new Array(size).fill(0);
  }
  if (!Array.isArray(copy.entities)) copy.entities = [];
  return { game: copy, undoStack: [], redoStack: [] };
}

function inBounds(game, x, y) {
  return (
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    x >= 0 &&
    y >= 0 &&
    x < game.width &&
    y < game.height
  );
}

function validLayer(layer) {
  return LAYERS.includes(layer);
}

function validTile(tile) {
  return Number.isInteger(tile) && tile >= 0 && tile <= 9;
}

// Snapshot-based undo: push the pre-mutation game, clear redo.
// Only called when a mutation is certain to happen, so no-ops never
// pollute the stacks.
function recordUndo(editor) {
  editor.undoStack.push(deepCopy(editor.game));
  if (editor.undoStack.length > MAX_UNDO) editor.undoStack.shift();
  editor.redoStack.length = 0;
}

/** Tile at (layer, x, y), or null when out of bounds / bad layer. */
export function getTile(editor, layer, x, y) {
  if (!validLayer(layer) || !inBounds(editor.game, x, y)) return null;
  return editor.game.layers[layer][y * editor.game.width + x];
}

/**
 * Paint one tile. Returns true if changed, false for a no-op
 * (out of bounds, bad layer/tile, or already that tile).
 */
export function paintTile(editor, layer, x, y, tile) {
  const { game } = editor;
  if (!validLayer(layer) || !validTile(tile) || !inBounds(game, x, y)) return false;
  const idx = y * game.width + x;
  if (game.layers[layer][idx] === tile) return false;
  recordUndo(editor);
  game.layers[layer][idx] = tile;
  return true;
}

/** Erase one tile (set to 0). Returns true if changed, false for a no-op. */
export function eraseTile(editor, layer, x, y) {
  return paintTile(editor, layer, x, y, 0);
}

/**
 * Flood fill the 4-connected region of same-valued tiles containing (x, y)
 * with `tile`. Bounded: never leaves the map, never crosses a different
 * tile value, visits each cell at most once. Returns the changed count
 * (0 for out-of-bounds / bad layer/tile / region already that tile).
 */
export function fillTiles(editor, layer, x, y, tile) {
  const { game } = editor;
  if (!validLayer(layer) || !validTile(tile) || !inBounds(game, x, y)) return 0;
  const { width, height } = game;
  const cells = game.layers[layer];
  const target = cells[y * width + x];
  if (target === tile) return 0;

  // Collect the region first (iterative, visited bitmap) so the undo
  // snapshot is taken before any cell changes.
  const visited = new Uint8Array(width * height);
  const region = [];
  const stack = [y * width + x];
  visited[stack[0]] = 1;
  while (stack.length > 0) {
    const idx = stack.pop();
    if (cells[idx] !== target) continue;
    region.push(idx);
    const cx = idx % width;
    const cy = (idx / width) | 0;
    if (cx > 0 && !visited[idx - 1]) { visited[idx - 1] = 1; stack.push(idx - 1); }
    if (cx < width - 1 && !visited[idx + 1]) { visited[idx + 1] = 1; stack.push(idx + 1); }
    if (cy > 0 && !visited[idx - width]) { visited[idx - width] = 1; stack.push(idx - width); }
    if (cy < height - 1 && !visited[idx + width]) { visited[idx + width] = 1; stack.push(idx + width); }
  }
  if (region.length === 0) return 0;

  recordUndo(editor);
  for (const idx of region) cells[idx] = tile;
  return region.length;
}

// Deterministic, collision-free id: `<type>-N`, N = max existing N for that
// type + 1, bumped until unused by any entity.
function nextEntityId(game, type) {
  const used = new Set(game.entities.map((e) => e.id));
  let n = 1;
  for (const e of game.entities) {
    if (typeof e.id === 'string' && e.id.startsWith(`${type}-`)) {
      const suffix = Number(e.id.slice(type.length + 1));
      if (Number.isInteger(suffix) && suffix >= n) n = suffix + 1;
    }
  }
  while (used.has(`${type}-${n}`)) n += 1;
  return `${type}-${n}`;
}

/**
 * Place an entity at tile (x, y). Returns a copy of the placed entity,
 * or null for a no-op (unknown type, out of bounds, bad props).
 * `start` is unique: placing a new start removes every previous start,
 * so exactly one start exists afterwards.
 * Other types may stack on a tile (e.g. a coin over a checkpoint).
 */
export function placeEntity(editor, type, x, y, props) {
  const { game } = editor;
  if (!ENTITY_TYPES.includes(type) || !inBounds(game, x, y)) return null;
  if (props !== undefined && !isPlainObject(props)) return null;

  recordUndo(editor);
  if (type === 'start') {
    game.entities = game.entities.filter((e) => e.type !== 'start');
  }
  const entity = { id: nextEntityId(game, type), type, x, y };
  if (props !== undefined) entity.props = deepCopy(props);
  game.entities.push(entity);
  return deepCopy(entity);
}

/** Topmost (most recently placed) entity at tile (x, y), as a copy, or null. */
export function entityAt(editor, x, y) {
  const { entities } = editor.game;
  for (let i = entities.length - 1; i >= 0; i -= 1) {
    if (entities[i].x === x && entities[i].y === y) return deepCopy(entities[i]);
  }
  return null;
}

/** Remove an entity by id. Returns true if one was removed. */
export function removeEntity(editor, id) {
  const { game } = editor;
  const idx = game.entities.findIndex((e) => e.id === id);
  if (idx === -1) return false;
  recordUndo(editor);
  game.entities.splice(idx, 1);
  return true;
}

/** Remove the topmost entity at tile (x, y). Returns true if one was removed. */
export function removeEntityAt(editor, x, y) {
  const { game } = editor;
  for (let i = game.entities.length - 1; i >= 0; i -= 1) {
    if (game.entities[i].x === x && game.entities[i].y === y) {
      recordUndo(editor);
      game.entities.splice(i, 1);
      return true;
    }
  }
  return false;
}

/** Undo the last recorded action. Returns false when there is nothing to undo. */
export function undo(editor) {
  if (editor.undoStack.length === 0) return false;
  editor.redoStack.push(deepCopy(editor.game));
  editor.game = editor.undoStack.pop();
  return true;
}

/** Redo the last undone action. Returns false when there is nothing to redo. */
export function redo(editor) {
  if (editor.redoStack.length === 0) return false;
  editor.undoStack.push(deepCopy(editor.game));
  editor.game = editor.redoStack.pop();
  return true;
}

/**
 * Canonical JSON string: object keys sorted recursively, array order kept.
 * Two games with equal content stringify identically regardless of the
 * key order they were built with.
 */
export function canonicalStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalStringify).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(value[k])}`).join(',')}}`;
}

/**
 * Stable content hash of a game (an editor may also be passed; its game is
 * hashed). FNV-1a + djb2 over the canonical string, plus its length.
 * Same content -> same hash, across runs and key orderings.
 */
export function gameHash(game) {
  const target =
    isPlainObject(game) && isPlainObject(game.game) && Array.isArray(game.undoStack)
      ? game.game
      : game;
  const s = canonicalStringify(target);
  let fnv = 0x811c9dc5;
  let djb = 5381;
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    fnv = Math.imul(fnv ^ c, 0x01000193);
    djb = (Math.imul(djb, 33) ^ c) | 0;
  }
  const hex = (n) => (n >>> 0).toString(16).padStart(8, '0');
  return `${hex(fnv)}-${hex(djb)}-${s.length}`;
}

/** Export the editor's game as a JSON string (painted tiles exact). */
export function exportJSON(editor) {
  const game =
    isPlainObject(editor) && isPlainObject(editor.game) && Array.isArray(editor.undoStack)
      ? editor.game
      : editor;
  return JSON.stringify(game, null, 2);
}

// Wave 9 Task 103: level size options. Resize preserves overlapping
// tiles; entities outside the new bounds are dropped (reported count),
// start/goal are clamped inside so the game never loses them silently.
export const LEVEL_SIZES = [
  { id: 'chhota', labelHi: 'छोटा', labelEn: 'Small', width: 20, height: 12 },
  { id: 'beech', labelHi: 'बीच वाला', labelEn: 'Medium', width: 32, height: 14 },
  { id: 'bada', labelHi: 'बड़ा', labelEn: 'Large', width: 48, height: 16 },
];
export function resizeGame(editor, sizeId) {
  const size = LEVEL_SIZES.find((z) => z.id === sizeId);
  if (!size) return { ok: false, dropped: 0 };
  const { game } = editor;
  if (game.width === size.width && game.height === size.height) return { ok: true, dropped: 0 };
  recordUndo(editor);
  const layers = {};
  for (const layer of LAYERS) {
    const next = new Array(size.width * size.height).fill(0);
    for (let y = 0; y < Math.min(game.height, size.height); y++) {
      for (let x = 0; x < Math.min(game.width, size.width); x++) {
        next[y * size.width + x] = game.layers[layer][y * game.width + x];
      }
    }
    // New floor row when growing taller / wider bottom stays solid-ish:
    // fill bottom row solid where empty so resized maps are playable.
    for (let x = 0; x < size.width; x++) {
      const idx = (size.height - 1) * size.width + x;
      if (next[idx] === 0) next[idx] = 1;
    }
    layers[layer] = next;
  }
  let dropped = 0;
  const entities = [];
  for (const e of game.entities) {
    if (e.x < size.width && e.y < size.height) entities.push(e);
    else if (e.type === 'start' || e.type === 'goal') {
      entities.push({ ...e, x: Math.min(e.x, size.width - 2), y: size.height - 2 });
    } else dropped++;
  }
  game.width = size.width; game.height = size.height;
  game.layers = layers; game.entities = entities;
  return { ok: true, dropped };
}

// Wave 9 Tasks 101/102/108/109: settings setters with undo. Invalid
// ids/values are refused (schema is the contract).
export function setGameSetting(editor, key, value) {
  const { game } = editor;
  if (key === 'theme' && !THEME_IDS.includes(value)) return false;
  if (key === 'music' && !MUSIC_IDS.includes(value)) return false;
  if (key === 'musicVolume' && !(typeof value === 'number' && value >= 0 && value <= 1)) return false;
  if (!['theme', 'music', 'musicVolume', 'hud', 'endText'].includes(key)) return false;
  recordUndo(editor);
  if (!isPlainObject(game.settings)) game.settings = {};
  game.settings[key] = deepCopy(value);
  return true;
}
