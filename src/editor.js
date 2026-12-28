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
// Task 171 shell shrink: [type, labelHi, labelEn, variant?] rows.
export const ENTITY_PALETTE = [
  ["start", "शुरुआत", "Start"],
  ["coin", "सिक्का", "Coin"],
  ["key", "चाबी", "Key"],
  ["door", "दरवाज़ा", "Door"],
  ["checkpoint", "चेकपॉइंट", "Checkpoint"],
  ["goal", "मंज़िल", "Goal"],
  ["hazard", "ख़तरा", "Hazard"],
  ["enemy", "दुश्मन", "Enemy"],
  ["enemy", "उड़ने वाला", "Flyer", "flyer"],
  ["enemy", "बड़ा रक्षक", "Guardian", "guardian"],
  ["movingPlatform", "चलता प्लेटफ़ॉर्म", "Moving Platform"],
  ["signboard", "बोर्ड", "Signboard"],
  ["switch", "बटन", "Switch"],
].map(([type, labelHi, labelEn, variant]) =>
  ({ type, labelHi, labelEn, ...(variant ? { props: { variant } } : {}) }));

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

// Diff-based undo (Wave 21 Task 167; snapshots ~72 KiB/paint dense
// 48x16, ~70 MiB at cap — BIG-MAP-PERF). Entry = only what changed,
// "other side" form: applying (undo OR redo) swaps live/stored, one
// entry both ways, capturing live edits since (signboard text).
// Kinds: tile {layer,idx,state}, fill {layer,runs,state}, entities
// {added,removed:[{index,entity}]}, resize/setting {state: other-side
// copy — resize is rare, not drag-paint; setting is small}.
// entry.game is a SHARED reference (same live object for all entries
// of a game, retaining nothing extra) + identity guard: app.js swaps
// editor.game wholesale (load/import) without clearing stacks, so
// undo returns to its own game (snapshots also jumped back). Entry
// shape internal; stack lengths + undo()/redo() returns unchanged.
// Recorded only when mutation is certain; cap/redo-clear as before.

function recordEntry(editor, entry) {
  entry.game = editor.game;
  editor.undoStack.push(entry);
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
  const before = game.layers[layer][idx];
  if (before === tile) return false;
  recordEntry(editor, { kind: 'tile', layer, idx, state: before });
  game.layers[layer][idx] = tile;
  return true;
}

/** Erase one tile (set to 0). Returns true if changed, false for a no-op. */
export function eraseTile(editor, layer, x, y) {
  return paintTile(editor, layer, x, y, 0);
}

/**
 * Wave 28 Task 203: drag line ke saare tile (Bresenham, dono sire
 * samet). Tez ungli-drag mein pointermove har tile par nahi aata,
 * isliye sirf event wala tile rangne se beech mein khaali gap reh
 * jaata tha — coordinator pichhle tile se naye tile tak ye line
 * rangta/mitaata hai. Galat/hostile coords par [] (crash nahi);
 * bahut lambi line par bhi cap, taaki kharab input loop na phansaaye.
 */
export function tileLine(x0, y0, x1, y1) {
  if (![x0, y0, x1, y1].every(Number.isInteger)) return [];
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  if (dx - dy > 2048) return [{ x: x1, y: y1 }];
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  const out = [];
  for (;;) {
    out.push({ x, y });
    if (x === x1 && y === y1) return out;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}

/**
 * Wave 29 Task 208: tileLine, par map ke aas-paas clip karke.
 * Drag kinare se bahut bahar jaaye (pointer capture mein mouse dusri
 * screen tak) to seedhi tileLine cap par sirf aakhri tile deti thi —
 * kinare tak ke tile gap reh jaate the, wapas aane par bhi. Yahan
 * segment pehle map-box (ek tile margin samet) se kata jaata hai
 * (Liang-Barsky), phir Bresenham: kinare tak poori line, bahar ka
 * hissa kata, tedhi line par bhi galat tile nahi. Poora segment
 * bahar ho to []; galat/hostile input par bhi [] (crash nahi).
 */
export function tileLineInBounds(x0, y0, x1, y1, width, height) {
  if (![x0, y0, x1, y1, width, height].every(Number.isInteger)
    || width <= 0 || height <= 0) return [];
  const dx = x1 - x0, dy = y1 - y0;
  let t0 = 0, t1 = 1;
  const clip = (p, q) => {
    if (p === 0) return q >= 0;
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  if (!clip(-dx, x0 + 1) || !clip(dx, width - x0)
    || !clip(-dy, y0 + 1) || !clip(dy, height - y0)) return [];
  return tileLine(Math.round(x0 + dx * t0), Math.round(y0 + dy * t0),
    Math.round(x0 + dx * t1), Math.round(y0 + dy * t1));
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
  // entry is recorded before any cell changes.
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

  // Run-length encode: whole-layer fill (768 cells) = one-run entry.
  region.sort((a, b) => a - b);
  const runs = [];
  for (const idx of region) {
    const last = runs[runs.length - 1];
    if (last && last[0] + last[1] === idx) last[1] += 1; else runs.push([idx, 1]);
  }
  recordEntry(editor, { kind: 'fill', layer, runs, state: target });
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

  // Id computed against post-removal list (as before); starts keep indices.
  const removed = [];
  let baseEntities = game.entities;
  if (type === 'start') {
    baseEntities = [];
    game.entities.forEach((e, i) => (e.type === 'start'
      ? removed.push({ index: i, entity: deepCopy(e) }) : baseEntities.push(e)));
  }
  const entity = { id: nextEntityId({ entities: baseEntities }, type), type, x, y };
  if (props !== undefined) entity.props = deepCopy(props);
  recordEntry(editor, { kind: 'entities', removed,
    added: [{ index: baseEntities.length, entity: deepCopy(entity) }] });
  if (type === 'start') game.entities = baseEntities;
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
  recordEntry(editor, { kind: 'entities', added: [],
    removed: [{ index: idx, entity: deepCopy(game.entities[idx]) }] });
  game.entities.splice(idx, 1);
  return true;
}

/** Remove the topmost entity at tile (x, y). Returns true if one was removed. */
export function removeEntityAt(editor, x, y) {
  const { game } = editor;
  for (let i = game.entities.length - 1; i >= 0; i -= 1) {
    if (game.entities[i].x === x && game.entities[i].y === y) {
      recordEntry(editor, { kind: 'entities', added: [],
        removed: [{ index: i, entity: deepCopy(game.entities[i]) }] });
      game.entities.splice(i, 1);
      return true;
    }
  }
  return false;
}

// Remove live entities matching `stored`, refreshing stored copy/
// index from live first (signboard text after placing survives, as
// with snapshots); resolve all, remove back-to-front, skip gone ones.
function removeStoredEntities(game, stored) {
  if (!Array.isArray(game.entities)) return;
  const claimed = new Set(), resolved = [];
  for (const item of stored) {
    const id = item.entity.id;
    const idx = game.entities[item.index]?.id === id && !claimed.has(item.index)
      ? item.index
      : game.entities.findIndex((e, i) => e.id === id && !claimed.has(i));
    if (idx === -1) continue;
    claimed.add(idx); resolved.push(idx);
    item.entity = deepCopy(game.entities[idx]); item.index = idx;
  }
  for (const idx of resolved.sort((a, b) => b - a)) game.entities.splice(idx, 1);
}

// Re-insert at recorded indices (ascending = original order), deep
// copies; skip ids already present as often as stored.
function insertStoredEntities(game, stored) {
  if (!Array.isArray(game.entities)) game.entities = [];
  for (const item of [...stored].sort((a, b) => a.index - b.index)) {
    const id = item.entity.id;
    if (game.entities.filter((e) => e.id === id).length >=
        stored.filter((x) => x.entity.id === id).length) continue;
    game.entities.splice(Math.min(item.index, game.entities.length), 0, deepCopy(item.entity));
  }
}

// Swap fill region with stored state; return displaced live state.
function swapFillState(cells, runs, state) {
  const values = []; let k = 0;
  for (const [start, length] of runs) for (let i = 0; i < length; i += 1, k += 1) {
    values.push(cells[start + i]);
    if (start + i < cells.length) cells[start + i] = Array.isArray(state) ? state[k] : state;
  }
  return values.every((v) => v === values[0]) ? values[0] : values;
}

// Apply one entry (swap kinds: undo = redo; entities: out/insert).
function applyEntry(editor, entry, direction) {
  // Wholesale-replacement guard: never diff an unrelated game.
  const { game } = editor;
  if (entry.kind === 'tile') {
    const cells = game.layers?.[entry.layer];
    if (Array.isArray(cells) && entry.idx < cells.length) {
      [cells[entry.idx], entry.state] = [entry.state, cells[entry.idx]];
    }
  } else if (entry.kind === 'fill') {
    const cells = game.layers?.[entry.layer];
    if (Array.isArray(cells)) entry.state = swapFillState(cells, entry.runs, entry.state);
  } else if (entry.kind === 'entities') {
    const [out, into] = direction === 'undo' ? [entry.added, entry.removed]
      : [entry.removed, entry.added];
    removeStoredEntities(game, out); insertStoredEntities(game, into);
  } else if (entry.kind === 'resize') {
    const current = { width: game.width, height: game.height,
      layers: deepCopy(game.layers), entities: deepCopy(game.entities) };
    Object.assign(game, entry.state); entry.state = current;
  } else if (entry.kind === 'setting') {
    const current = { present: 'settings' in game, settings: deepCopy(game.settings) };
    if (entry.state.present) game.settings = entry.state.settings; else delete game.settings;
    entry.state = current;
  }
}

// Undo/redo step: diff entries move between stacks; legacy whole-
// game snapshot entries keep old behaviour; junk stays, reports false.
export function clearHistory(editor) {
  editor.undoStack.length = 0; editor.redoStack.length = 0;
}
function stepHistory(editor, from, to, direction) {
  const entry = from[from.length - 1];
  // Wave 25 Task 187: game wholesale badal gaya ho (import/load) to
  // purani history usi purane game ki hai — undo use wapas laakar
  // naya game mita deta tha. History saaf, undo kuch nahi karta.
  if (entry?.game && entry.game !== editor.game) { clearHistory(editor); return false; }
  if (isPlainObject(entry) && 'tile fill entities resize setting'.split(' ').includes(entry.kind)) {
    from.pop(); applyEntry(editor, entry, direction); to.push(entry); return true;
  }
  if (isPlainObject(entry) && isPlainObject(entry.layers) && Array.isArray(entry.entities)) {
    from.pop(); to.push(deepCopy(editor.game)); editor.game = entry; return true;
  }
  return false;
}

/** Undo the last recorded action. Returns false when there is nothing to undo. */
export function undo(editor) {
  return stepHistory(editor, editor.undoStack, editor.redoStack, 'undo');
}

/** Redo the last undone action. Returns false when there is nothing to redo. */
export function redo(editor) {
  return stepHistory(editor, editor.redoStack, editor.undoStack, 'redo');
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
export const LEVEL_SIZES = [ // [id, labelHi, labelEn, width, height]
  ["chhota", "छोटा", "Small", 20, 12],
  ["beech", "बीच वाला", "Medium", 32, 14],
  ["bada", "बड़ा", "Large", 48, 16],
].map(([id, labelHi, labelEn, width, height]) => ({ id, labelHi, labelEn, width, height }));
export function resizeGame(editor, sizeId) {
  const size = LEVEL_SIZES.find((z) => z.id === sizeId);
  if (!size) return { ok: false, dropped: 0 };
  const { game } = editor;
  if (game.width === size.width && game.height === size.height) return { ok: true, dropped: 0 };
  // Swap-state entry: pre-resize size/layers/entities, deep-copied.
  const beforeState = { width: game.width, height: game.height,
    layers: deepCopy(game.layers), entities: deepCopy(game.entities) };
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
  recordEntry(editor, { kind: 'resize', state: beforeState });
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
  // Prior settings object/absence: undo restores exact shape.
  recordEntry(editor, { kind: 'setting',
    state: { present: 'settings' in game, settings: deepCopy(game.settings) } });
  if (!isPlainObject(game.settings)) game.settings = {};
  game.settings[key] = deepCopy(value);
  return true;
}
