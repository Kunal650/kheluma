
export const PHYSICS = Object.freeze({
  gravity: 1800, // px / s^2
  moveSpeed: 220, // px / s
  jumpVelocity: 620, // px / s (upward)
  coyoteTime: 0.10, // s of grace after leaving a ledge
  jumpBuffer: 0.12, // s a jump press is remembered before landing
  jumpCutMultiplier: 0.45, // vy multiplier when jump is released while rising
  maxFall: 900, // px / s terminal velocity
  fixedDt: 1 / 60, // s
});

const PLAYER_W = 24;
const PLAYER_H = 28;
const ENEMY_W = 28;
const ENEMY_H = 28;
const EPS = 1e-6;
const RESPAWN_INVULN = 1; // s of enemy-contact invulnerability after respawn
const STOMP_BOUNCE = 420; // px/s upward velocity after stomping an enemy
const DOOR_REACH = 6; // px: how close the player must be for a key to open a door
const FALL_MARGIN_TILES = 3;

function deepCopy(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function num(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

// Wave50: band-flag ke kharab roop ('False'/' 0 '/'
function isOffFlag(value) {
  if (value === false || value === 0) return true;
  return typeof value === 'string'
    && ['false', '0', 'off', 'no'].includes(value.trim().toLowerCase());
}

// Wave47: kharab tile coord (1e308/NaN) tile-loop h
const MAX_TILE_COORD = 512;
function tileCoord(value) {
  return Math.min(MAX_TILE_COORD, Math.max(-MAX_TILE_COORD, num(value, 0)));
}
function mapDim(value) {
  return Math.min(256, Math.max(0, Math.floor(num(value, 0))));
}
// Wave48: kharab velocity/size/state seema par.
const clampNum = (v, lo, hi, fb) => Math.min(hi, Math.max(lo, num(v, fb)));
function sanitizeState(state) {
  // Wave49: kharab type/boolean/container state cra
  if (!state.player || typeof state.player !== 'object') {
    state.player = { x: 0, y: 0, vx: 0, vy: 0, w: PLAYER_W, h: PLAYER_H,
      onGround: false, coyote: 0, buffer: 0, facing: 1, jumpHeld: false, invuln: 0 };
  }
  for (const k of ['spawn', 'respawnPoint']) {
    if (!state[k] || typeof state[k] !== 'object') {
      state[k] = { x: num(state.player.x, 0), y: num(state.player.y, 0) };
    }
  }
  state.dead = state.dead === true;
  state.won = state.won === true;
  state._hazardGrace = state._hazardGrace === true;
  // Wave50: checkpoint/lost ke kharab type (object/
  if (typeof state.checkpointId !== 'string') state.checkpointId = null;
  if (typeof state.lostReason !== 'string') state.lostReason = null;
  state.player.onGround = state.player.onGround === true;
  state.player.jumpHeld = state.player.jumpHeld === true;
  for (const k of ['collected', 'collectedKeys', 'keys', 'activeSwitches',
    '_insideSwitches', '_insideSignboards', '_pendingDoorCloses']) {
    if (!(state[k] instanceof Set)) {
      state[k] = new Set(Array.isArray(state[k]) ? state[k] : []);
    }
  }
  if (!(state.openedDoors instanceof Set)) {
    state.openedDoors = new OpenedDoorSet(
      Array.isArray(state.openedDoors) ? state.openedDoors : []);
  }
  for (const k of ['enemies', 'platforms']) {
    if (!Array.isArray(state[k])) state[k] = [];
    state[k] = state[k].filter((e) => e && typeof e === 'object');
  }
  for (const e of state.enemies) {
    e.alive = e.alive === true;
    e.onGround = e.onGround === true; // Wave50
  }
  for (const pl of state.platforms) pl.active = pl.active === true;
  if (state.game && Array.isArray(state.game.entities)
      && state.game.entities.length > 2000) {
    state.game.entities.length = 2000; // tick O(n) freeze na kare
  }
  const rawTs = num(state.tileSize, 32);
  state.tileSize = rawTs > 0 ? clampNum(rawTs, 8, 256, 32) : 32;
  state.width = mapDim(state.width);
  state.height = mapDim(state.height);
  const bound = 600 * state.tileSize;
  for (const pt of [state.spawn, state.respawnPoint]) {
    if (pt && typeof pt === 'object') {
      pt.x = clampNum(pt.x, -bound, bound, 0);
      pt.y = clampNum(pt.y, -bound, bound, 0);
    }
  }
  const p = state.player;
  p.x = clampNum(p.x, -bound, bound, state.spawn?.x ?? 0);
  p.y = clampNum(p.y, -bound, bound, state.spawn?.y ?? 0);
  p.w = clampNum(p.w, 1, 256, PLAYER_W);
  p.h = clampNum(p.h, 1, 256, PLAYER_H);
  p.vx = clampNum(p.vx, -PHYSICS.maxFall, PHYSICS.maxFall, 0);
  p.vy = clampNum(p.vy, -PHYSICS.maxFall, PHYSICS.maxFall, 0);
  p.coyote = clampNum(p.coyote, 0, 1, 0);
  p.buffer = clampNum(p.buffer, 0, 1, 0);
  p.invuln = clampNum(p.invuln, 0, 10, 0);
  p.facing = p.facing < 0 ? -1 : 1;
  state.tick = Math.floor(clampNum(state.tick, 0, 1e9, 0));
  state.elapsed = clampNum(state.elapsed, 0, 1e9, 0);
  state.respawnCount = Math.floor(clampNum(state.respawnCount, 0, 1e9, 0));
  state.lives = Math.floor(clampNum(state.lives, 0, 99999, 3));
  state.score = clampNum(state.score, 0, 1e12, 0);
  if (state.timeLeft !== null) {
    state.timeLeft = Number.isFinite(state.timeLeft)
      ? clampNum(state.timeLeft, 0, 3600, 0) : null;
  }
  if (Array.isArray(state.enemies) && state.enemies.length > 2000) {
    state.enemies.length = 2000;
  }
  if (Array.isArray(state.platforms) && state.platforms.length > 2000) {
    state.platforms.length = 2000;
  }
}

class OpenedDoorSet extends Set {
  constructor(iterable) {
    super(iterable);
    this.version = 0;
  }
  add(value) {
    if (!this.has(value)) {
      super.add(value);
      this.version += 1;
    }
    return this;
  }
  delete(value) {
    const removed = super.delete(value);
    if (removed) this.version += 1;
    return removed;
  }
  clear() {
    if (this.size > 0) {
      super.clear();
      this.version += 1;
    }
  }
}

function propsOf(entity) {
  return entity && entity.props && typeof entity.props === 'object' ? entity.props : {};
}

function tileSpawn(tileSize, tx, ty) {
  return {
    x: tx * tileSize + (tileSize - PLAYER_W) / 2,
    y: ty * tileSize + tileSize - PLAYER_H,
  };
}

/** Fresh sim state; game deep-copied. */
export function createSim(game) {
  const entities = game && Array.isArray(game.entities) ? game.entities : [];
  const start = entities.find((e) => e && e.type === 'start');
  if (!start) {
    const err = new Error('createSim: game has no start entity');
    err.name = 'MissingStartError';
    throw err;
  }

  const copy = deepCopy(game);
  // Wave47: tileSize Infinity/1e308/'x' spawn ko In
  const rawTileSize = num(copy.tileSize, 32);
  const tileSize = rawTileSize > 0
    ? Math.min(256, Math.max(8, rawTileSize)) : 32;
  const width = mapDim(copy.width);
  const height = mapDim(copy.height);
  const settings = copy.settings && typeof copy.settings === 'object' ? copy.settings : {};
  const livesSetting = Math.min(99, Math.floor(num(settings.lives, 3)));
  const timeLimitSec = Math.min(3600, Math.max(0, num(settings.timeLimitSec, 0)));

  const spawn = tileSpawn(tileSize, tileCoord(start.x), tileCoord(start.y));
  if (Array.isArray(copy.entities) && copy.entities.length > 2000) {
    copy.entities = copy.entities.slice(0, 2000);
  }
  const copyEntities = Array.isArray(copy.entities) ? copy.entities : [];

  const platforms = copyEntities
    .filter((e) => e && e.type === 'movingPlatform')
    .map((e) => {
      const props = propsOf(e);
      const wTiles = Math.min(256, Math.max(1, num(props.wTiles, 3)));
      return {
        id: e.id,
        x: tileCoord(e.x) * tileSize,
        y: tileCoord(e.y) * tileSize,
        w: wTiles * tileSize,
        h: tileSize,
        originX: tileCoord(e.x) * tileSize,
        originY: tileCoord(e.y) * tileSize,
        axis: props.axis === 'y' ? 'y' : 'x',
        distancePx: Math.min(256, Math.max(0, num(props.distance, 2))) * tileSize,
        speed: Math.min(400, Math.max(0, num(props.speed, 60))),
        offset: 0,
        dir: 1,
        // Wave49/50: active band-flag ke kharab roo
        active: !isOffFlag(props.active),
        dx: 0,
        dy: 0,
      };
    });

  const enemies = copyEntities
    .filter((e) => e && e.type === 'enemy')
    .map((e) => {
      const props = propsOf(e);
      const variant = props.variant === 'flyer' || props.variant === 'guardian'
        ? props.variant : 'normal';
      const w = variant === 'guardian' ? 44 : ENEMY_W;
      const h = variant === 'guardian' ? 44 : ENEMY_H;
      const x = tileCoord(e.x) * tileSize + (tileSize - w) / 2;
      const y = tileCoord(e.y) * tileSize + tileSize - h;
      return {
        id: e.id,
        x,
        y,
        w,
        h,
        originX: x,
        originY: y,
        variant,
        hp: variant === 'guardian' ? 3 : 1,
        behaviour: props.behaviour === 'chase' ? 'chase' : 'patrol',
        rangePx: Math.min(256, Math.max(0, num(props.range, variant === 'flyer' ? 4 : 3))) * tileSize,
        speed: Math.min(variant === 'guardian' ? 40 : 400, Math.max(0, num(props.speed, variant === 'guardian' ? 35 : variant === 'flyer' ? 70 : 60))),
        dir: props.dir === -1 ? -1 : 1,
        vy: 0,
        phase: 0,
        onGround: false,
        alive: true,
      };
    });

  return {
    tick: 0,
    game: copy,
    tileSize,
    width,
    height,
    player: {
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      w: PLAYER_W,
      h: PLAYER_H,
      onGround: false,
      coyote: 0,
      buffer: 0,
      facing: 1,
      jumpHeld: false,
      invuln: 0,
    },
    collected: new Set(),
    collectedKeys: new Set(),
    score: 0,
    dead: false,
    won: false,
    spawn,
    lives: Math.max(1, livesSetting),
    elapsed: 0,
    timeLeft: timeLimitSec > 0 ? timeLimitSec : null,
    lostReason: null,
    respawnCount: 0,
    checkpointId: null,
    respawnPoint: { x: spawn.x, y: spawn.y },
    keys: new Set(),
    openedDoors: new OpenedDoorSet(),
    activeSwitches: new Set(),
    enemies,
    platforms,
    events: [],
    _insideSwitches: new Set(),
    _insideSignboards: new Set(),
    _standingPlatformId: null,
    _pendingDoorCloses: new Set(),
    _hazardGrace: false,
    _prevBottom: spawn.y + PLAYER_H,
  };
}

function tileAt(state, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= state.width || ty >= state.height) return 0;
  const solid = state.game && state.game.layers ? state.game.layers.solid : null;
  if (!Array.isArray(solid)) return 0;
  const tile = solid[ty * state.width + tx];
  return typeof tile === 'number' ? tile : 0;
}

function isSolid(tile) {
  return tile !== 0 && tile !== 2;
}

const tileIdx = (v) => Math.min(4096, Math.max(-4096, v));
function boundedRange(state, x, y, w, h) {
  const ts = state.tileSize;
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return { x0: 0, x1: -1, y0: 0, y1: -1 };
  }
  const x0 = tileIdx(Math.floor(x / ts));
  const y0 = tileIdx(Math.floor(y / ts));
  return {
    x0,
    x1: Math.min(tileIdx(Math.floor((x + num(w, 0) - EPS) / ts)), x0 + 63),
    y0,
    y1: Math.min(tileIdx(Math.floor((y + num(h, 0) - EPS) / ts)), y0 + 63),
  };
}
function overlappedTiles(state) {
  const p = state.player;
  return boundedRange(state, p.x, p.y, p.w, p.h);
}

function overlapsRect(p, x, y, w, h) {
  return p.x < x + w && p.x + p.w > x && p.y < y + h && p.y + p.h > y;
}

function overlapsEntity(state, e) {
  const ts = state.tileSize;
  return overlapsRect(state.player, e.x * ts, e.y * ts, ts, ts);
}

function doorRects(state) {
  const entities =
    state.game && Array.isArray(state.game.entities) ? state.game.entities : [];
  if (
    !state._doorRects ||
    state._doorSrc !== entities ||
    state._doorSrcLen !== entities.length
  ) {
    const ts = state.tileSize;
    const doors = entities.filter((e) => e && e.type === 'door');
    state._doorRects = doors.map((e) => ({
      id: e.id,
      x: tileCoord(e.x) * ts, // Wave47: 1e308 coord index-loop hang karta tha
      y: tileCoord(e.y) * ts,
      w: ts,
      h: ts,
    }));
    state._doorSnapshot = doors.map((e) => ({
      ref: e,
      id: e.id,
      x: e.x,
      y: e.y,
    }));
    const liveIds = new Set(doors.map((e) => e.id));
    if (state.openedDoors instanceof Set) {
      for (const id of [...state.openedDoors]) {
        if (!liveIds.has(id)) state.openedDoors.delete(id);
      }
    }
    if (state._pendingDoorCloses instanceof Set) {
      for (const id of [...state._pendingDoorCloses]) {
        if (!liveIds.has(id)) state._pendingDoorCloses.delete(id);
      }
    }
    state._doorSrc = entities;
    state._doorSrcLen = entities.length;
    state._doorIndex = null;
  }
  return state._doorRects;
}

function checkDoorEntitiesChanged(state) {
  const entities =
    state.game && Array.isArray(state.game.entities) ? state.game.entities : [];
  const snapshot =
    state._doorRects && state._doorSnapshot ? state._doorSnapshot : null;
  const opened = state.openedDoors instanceof Set ? state.openedDoors : null;
  const pending =
    state._pendingDoorCloses instanceof Set ? state._pendingDoorCloses : null;
  const liveIds =
    (opened && opened.size > 0) || (pending && pending.size > 0)
      ? new Set()
      : null;
  let i = 0;
  let changed = false;
  for (const e of entities) {
    if (!e || e.type !== 'door') continue;
    if (liveIds) liveIds.add(e.id);
    if (snapshot && !changed) {
      const snap = snapshot[i];
      if (!snap || snap.ref !== e || snap.id !== e.id || snap.x !== e.x || snap.y !== e.y) {
        changed = true;
      }
    }
    i += 1;
  }
  if (snapshot && i !== snapshot.length) changed = true;
  if (changed) {
    state._doorRects = null;
    state._doorIndex = null;
  }
  if (liveIds) {
    if (opened) {
      for (const id of [...opened]) {
        if (!liveIds.has(id)) opened.delete(id);
      }
    }
    if (pending) {
      for (const id of [...pending]) {
        if (!liveIds.has(id)) pending.delete(id);
      }
    }
  }
}

function doorIndex(state) {
  const rects = doorRects(state);
  if (!state._doorIndex) {
    const ts = state.tileSize;
    const byCell = new Map();
    const reps = [];
    const repByGeometry = new Map();
    for (const rect of rects) {
      const geoKey = `${rect.x},${rect.y},${rect.w},${rect.h}`;
      let rep = repByGeometry.get(geoKey);
      if (rep) {
        rep.ids.push(rect.id);
        continue;
      }
      rep = { id: rect.id, ids: [rect.id], x: rect.x, y: rect.y, w: rect.w, h: rect.h, closedCount: 1 };
      repByGeometry.set(geoKey, rep);
      reps.push(rep);
      const cx1 = Math.floor((rect.x + rect.w) / ts);
      const cy1 = Math.floor((rect.y + rect.h) / ts);
      if (!Number.isFinite(cx1) || !Number.isFinite(cy1)) continue; // Wave47
      for (let cy = Math.floor(rect.y / ts); cy <= cy1; cy++) {
        for (let cx = Math.floor(rect.x / ts); cx <= cx1; cx++) {
          const key = cx * 8192 + cy;
          let cell = byCell.get(key);
          if (!cell) byCell.set(key, (cell = []));
          cell.push(rep);
        }
      }
    }
    state._doorIndex = byCell;
    state._doorReps = reps;
    state._doorCountsRef = null;
    state._doorCountsVersion = -1;
  }
  return state._doorIndex;
}

function refreshDoorClosedCounts(state) {
  const opened = state.openedDoors;
  const version =
    opened && typeof opened.version === 'number' ? opened.version : null;
  if (
    version !== null &&
    state._doorCountsRef === opened &&
    state._doorCountsVersion === version
  ) {
    return;
  }
  const isOpen =
    opened instanceof Set
      ? (id) => opened.has(id)
      : Array.isArray(opened)
        ? (id) => opened.includes(id)
        : () => false;
  for (const rep of state._doorReps || []) {
    let closed = 0;
    for (const id of rep.ids) {
      if (!isOpen(id)) closed += 1;
    }
    rep.closedCount = closed;
  }
  state._doorCountsRef = opened;
  state._doorCountsVersion = version;
}

function closedDoorsNear(state, x, y, w, h) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return []; // Wave47 hang-guard
  const byCell = doorIndex(state);
  if (byCell.size === 0) return [];
  refreshDoorClosedCounts(state);
  const ts = state.tileSize;
  const x0 = tileIdx(Math.floor(x / ts));
  const y0 = tileIdx(Math.floor(y / ts));
  const x1 = Math.min(tileIdx(Math.floor((x + num(w, 0)) / ts)), x0 + 63);
  const y1 = Math.min(tileIdx(Math.floor((y + num(h, 0)) / ts)), y0 + 63);
  const out = [];
  const seq = (state._doorQuerySeq = (state._doorQuerySeq || 0) + 1);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const cell = byCell.get(tx * 8192 + ty);
      if (!cell) continue;
      for (const door of cell) {
        if (door._q === seq || door.closedCount === 0) continue;
        door._q = seq;
        out.push(door);
      }
    }
  }
  return out;
}

function rectTiles(state, x, y, w, h) {
  return boundedRange(state, x, y, w, h);
}

function clampRectX(state, x, y, w, h, dx) {
  if (dx === 0) return x;
  const ts = state.tileSize;
  const { x0, x1, y0, y1 } = rectTiles(state, x, y, w, h);
  let edge = dx > 0 ? Infinity : -Infinity;
  let hit = false;
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (!isSolid(tileAt(state, tx, ty))) continue;
      hit = true;
      edge = dx > 0 ? Math.min(edge, tx * ts) : Math.max(edge, (tx + 1) * ts);
    }
  }
  for (const door of closedDoorsNear(state, x, y, w, h)) {
    if (!(x < door.x + door.w && x + w > door.x && y < door.y + door.h && y + h > door.y)) continue;
    hit = true;
    edge = dx > 0 ? Math.min(edge, door.x) : Math.max(edge, door.x + door.w);
  }
  if (!hit) return x;
  return dx > 0 ? edge - w : edge;
}

function clampRectY(state, x, y, w, h, dy, prevBottom) {
  if (dy === 0) return { y, landed: false };
  const ts = state.tileSize;
  const falling = dy > 0;
  const { x0, x1, y0, y1 } = rectTiles(state, x, y, w, h);
  let edge = falling ? Infinity : -Infinity;
  let hit = false;
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const tile = tileAt(state, tx, ty);
      if (falling) {
        if (isSolid(tile)) {
          hit = true;
          edge = Math.min(edge, ty * ts);
        } else if (tile === 2 && prevBottom <= ty * ts + EPS) {
          hit = true;
          edge = Math.min(edge, ty * ts);
        }
      } else if (isSolid(tile)) {
        hit = true;
        edge = Math.max(edge, (ty + 1) * ts);
      }
    }
  }
  for (const door of closedDoorsNear(state, x, y, w, h)) {
    if (!(x < door.x + door.w && x + w > door.x && y < door.y + door.h && y + h > door.y)) continue;
    hit = true;
    edge = falling ? Math.min(edge, door.y) : Math.max(edge, door.y + door.h);
  }
  if (!hit) return { y, landed: false };
  return falling ? { y: edge - h, landed: true } : { y: edge, landed: false };
}

function rectOverlapsSolid(state, x, y, w, h) {
  const { x0, x1, y0, y1 } = rectTiles(state, x, y, w, h);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (isSolid(tileAt(state, tx, ty))) return true;
    }
  }
  return closedDoorsNear(state, x, y, w, h).some(
    (door) => x < door.x + door.w && x + w > door.x && y < door.y + door.h && y + h > door.y,
  );
}

function moveX(state, dt) {
  const p = state.player;
  if (p.vx === 0) return;
  p.x += p.vx * dt;
  const ts = state.tileSize;
  const { x0, x1, y0, y1 } = overlappedTiles(state);
  let hit = false;
  let edge = p.vx > 0 ? Infinity : -Infinity;
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (!isSolid(tileAt(state, tx, ty))) continue; // one-way never blocks sideways
      hit = true;
      edge = p.vx > 0 ? Math.min(edge, tx * ts) : Math.max(edge, (tx + 1) * ts);
    }
  }
  for (const door of closedDoorsNear(state, p.x, p.y, p.w, p.h)) {
    if (!overlapsRect(p, door.x, door.y, door.w, door.h)) continue;
    hit = true;
    edge = p.vx > 0 ? Math.min(edge, door.x) : Math.max(edge, door.x + door.w);
  }
  if (hit) {
    p.x = p.vx > 0 ? edge - p.w : edge;
    p.vx = 0;
  }
}

function moveY(state, dt) {
  const p = state.player;
  const ts = state.tileSize;
  const prevBottom = p.y + p.h;
  state._prevBottom = prevBottom;
  p.y += p.vy * dt;
  const wasFalling = p.vy > 0;
  const wasRising = p.vy < 0;
  p.onGround = false;
  state._standingPlatformId = null;
  if (!wasFalling && !wasRising) return;

  const { x0, x1, y0, y1 } = overlappedTiles(state);
  let hit = false;
  let edge = wasFalling ? Infinity : -Infinity;
  let platformId = null;
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const tile = tileAt(state, tx, ty);
      if (wasFalling) {
        if (isSolid(tile)) {
          hit = true;
          edge = Math.min(edge, ty * ts);
        } else if (tile === 2 && prevBottom <= ty * ts + EPS) {
          hit = true;
          edge = Math.min(edge, ty * ts);
        }
      } else if (isSolid(tile)) {
        hit = true;
        edge = Math.max(edge, (ty + 1) * ts);
      }
    }
  }
  for (const door of closedDoorsNear(state, p.x, p.y, p.w, p.h)) {
    if (!overlapsRect(p, door.x, door.y, door.w, door.h)) continue;
    hit = true;
    if (wasFalling) {
      if (door.y < edge) platformId = null;
      edge = Math.min(edge, door.y);
    } else {
      edge = Math.max(edge, door.y + door.h);
    }
  }
  if (wasFalling) {
    for (const plat of state.platforms) {
      const xOverlap = p.x < plat.x + plat.w && p.x + p.w > plat.x;
      if (!xOverlap) continue;
      if (rectOverlapsSolid(state, p.x, plat.y - p.h, p.w, p.h)) continue;
      if (prevBottom <= plat.y + 1 && p.y + p.h >= plat.y) {
        if (plat.y < edge) {
          edge = plat.y;
          platformId = plat.id;
        }
        hit = true;
      }
    }
  }
  if (hit) {
    if (wasFalling) {
      p.y = edge - p.h;
      p.onGround = true;
      state._standingPlatformId = platformId;
    } else {
      p.y = edge;
    }
    p.vy = 0;
  }
}

function updatePlatforms(state, dt) {
  const p = state.player;
  const bound = 600 * state.tileSize;
  for (const plat of state.platforms) {
    plat.originX = clampNum(plat.originX, -bound, bound, 0);
    plat.originY = clampNum(plat.originY, -bound, bound, 0);
    plat.distancePx = clampNum(plat.distancePx, 0, 256 * state.tileSize, 2 * state.tileSize);
    plat.speed = clampNum(plat.speed, 0, 400, 60);
    plat.offset = clampNum(plat.offset, 0, plat.distancePx, 0);
    plat.dir = plat.dir < 0 ? -1 : 1;
    plat.axis = plat.axis === 'y' ? 'y' : 'x';
    plat.w = clampNum(plat.w, state.tileSize, 256 * state.tileSize, 3 * state.tileSize);
    plat.h = clampNum(plat.h, 1, 256, state.tileSize);
    if (!Number.isFinite(plat.x) || Math.abs(plat.x) > bound) {
      plat.x = plat.originX + (plat.axis === 'x' ? plat.offset : 0);
    }
    if (!Number.isFinite(plat.y) || Math.abs(plat.y) > bound) {
      plat.y = plat.originY + (plat.axis === 'y' ? plat.offset : 0);
    }
    const oldX = plat.x;
    const oldY = plat.y;
    if (plat.active && plat.distancePx > 0 && plat.speed > 0) {
      plat.offset += plat.dir * plat.speed * dt;
      if (plat.offset >= plat.distancePx) {
        plat.offset = plat.distancePx;
        plat.dir = -1;
      } else if (plat.offset <= 0) {
        plat.offset = 0;
        plat.dir = 1;
      }
      plat.x = plat.originX + (plat.axis === 'x' ? plat.offset : 0);
      plat.y = plat.originY + (plat.axis === 'y' ? plat.offset : 0);
    }
    plat.dx = plat.x - oldX;
    plat.dy = plat.y - oldY;
    if (
      state._standingPlatformId === plat.id &&
      Math.abs(p.y + p.h - oldY) <= 2 &&
      p.x < oldX + plat.w &&
      p.x + p.w > oldX
    ) {
      const prevBottom = p.y + p.h;
      p.x += plat.dx;
      p.y += plat.dy;
      if (plat.dx !== 0) p.x = clampRectX(state, p.x, p.y, p.w, p.h, plat.dx);
      if (plat.dy !== 0) {
        p.y = clampRectY(state, p.x, p.y, p.w, p.h, plat.dy, prevBottom).y;
      }
    }
  }
}

function updateEnemies(state, dt) {
  const p = state.player;
  const playerCx = p.x + p.w / 2;
  const bound = 600 * state.tileSize;
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    enemy.variant = enemy.variant === 'flyer' || enemy.variant === 'guardian'
      ? enemy.variant : 'normal';
    enemy.behaviour = enemy.behaviour === 'chase' ? 'chase' : 'patrol';
    enemy.originX = clampNum(enemy.originX, -bound, bound, 0);
    enemy.originY = clampNum(enemy.originY, -bound, bound, 0);
    enemy.x = clampNum(enemy.x, -bound, bound, enemy.originX);
    enemy.y = clampNum(enemy.y, -bound, bound, enemy.originY);
    enemy.w = clampNum(enemy.w, 1, 256, enemy.variant === 'guardian' ? 44 : ENEMY_W);
    enemy.h = clampNum(enemy.h, 1, 256, enemy.variant === 'guardian' ? 44 : ENEMY_H);
    enemy.speed = clampNum(enemy.speed, 0,
      enemy.variant === 'guardian' ? 40 : 400,
      enemy.variant === 'guardian' ? 35 : enemy.variant === 'flyer' ? 70 : 60);
    enemy.rangePx = clampNum(enemy.rangePx, 0, 256 * state.tileSize,
      (enemy.variant === 'flyer' ? 4 : 3) * state.tileSize);
    enemy.dir = enemy.dir < 0 ? -1 : 1;
    enemy.vy = clampNum(enemy.vy, -PHYSICS.maxFall, PHYSICS.maxFall, 0);
    enemy.phase = clampNum(enemy.phase, -1e9, 1e9, 0);
    enemy.hp = Math.floor(clampNum(enemy.hp, 1, 3,
      enemy.variant === 'guardian' ? 3 : 1));

    if (enemy.variant === 'flyer') {
      enemy.phase = (enemy.phase || 0) + dt;
      if (enemy.speed > 0 && enemy.rangePx > 0) {
        const step = enemy.dir * enemy.speed * dt;
        enemy.x += step;
        if (enemy.x >= enemy.originX + enemy.rangePx) {
          enemy.x = enemy.originX + enemy.rangePx; enemy.dir = -1;
        } else if (enemy.x <= enemy.originX - enemy.rangePx) {
          enemy.x = enemy.originX - enemy.rangePx; enemy.dir = 1;
        }
        const clampedX = clampRectX(state, enemy.x, enemy.y, enemy.w, enemy.h, step);
        if (clampedX !== enemy.x) { enemy.x = clampedX; enemy.dir = step > 0 ? -1 : 1; }
      }
      enemy.y = enemy.originY + Math.sin(enemy.phase * 3) * 10;
      enemy.vy = 0;
      continue;
    }

    if (enemy.speed > 0) {
      const enemyCx = enemy.x + enemy.w / 2;
      const dx = playerCx - enemyCx;
      let step = 0;
      if (enemy.behaviour === 'chase' && Math.abs(dx) <= enemy.rangePx && Math.abs(dx) > 2) {
        enemy.dir = dx > 0 ? 1 : -1;
        step = enemy.dir * Math.min(enemy.speed * dt, Math.abs(dx));
      } else if (enemy.rangePx > 0) {
        step = enemy.dir * enemy.speed * dt;
      }
      if (step !== 0) {
        enemy.x += step;
        if (enemy.x >= enemy.originX + enemy.rangePx) {
          enemy.x = enemy.originX + enemy.rangePx;
          if (enemy.behaviour !== 'chase') enemy.dir = -1;
        } else if (enemy.x <= enemy.originX - enemy.rangePx) {
          enemy.x = enemy.originX - enemy.rangePx;
          if (enemy.behaviour !== 'chase') enemy.dir = 1;
        }
        const clampedX = clampRectX(state, enemy.x, enemy.y, enemy.w, enemy.h, step);
        if (clampedX !== enemy.x) {
          enemy.x = clampedX;
          enemy.dir = step > 0 ? -1 : 1; // turn at the wall
        }
      }
    }

    enemy.vy = Math.min((enemy.vy || 0) + PHYSICS.gravity * dt, PHYSICS.maxFall);
    const prevBottom = enemy.y + enemy.h;
    enemy.y += enemy.vy * dt;
    const resolved = clampRectY(state, enemy.x, enemy.y, enemy.w, enemy.h, enemy.vy, prevBottom);
    enemy.y = resolved.y;
    enemy.onGround = resolved.landed;
    if (resolved.landed) enemy.vy = 0;

    if (enemy.y > (state.height + FALL_MARGIN_TILES) * state.tileSize) {
      enemy.alive = false;
    }
  }
}

function emit(state, type, id) {
  const event = { type };
  if (id !== undefined) event.id = id;
  state.events.push(event);
}

function overlappingHazard(state) {
  const entities = (state.game && state.game.entities) || [];
  return entities.some((e) => e && e.type === 'hazard' && overlapsEntity(state, e));
}

function hurt(state, reason, sourceId) {
  const p = state.player;
  state.lives -= 1;
  emit(state, 'hurt', sourceId);
  if (state.lives <= 0) {
    state.lives = 0;
    state.dead = true;
    state.lostReason = reason;
    emit(state, 'lose', sourceId);
    return true;
  }
  p.x = state.respawnPoint.x;
  p.y = state.respawnPoint.y;
  p.vx = 0;
  p.vy = 0;
  p.onGround = false;
  p.coyote = 0;
  p.buffer = 0;
  p.invuln = RESPAWN_INVULN;
  state._standingPlatformId = null;
  state.respawnCount += 1;
  state._hazardGrace = overlappingHazard(state);
  state._insideSwitches = insideIds(state, 'switch');
  state._insideSignboards = insideIds(state, 'signboard');
  emit(state, 'respawn', state.checkpointId ?? undefined);
  return true;
}

function insideIds(state, type) {
  const entities = (state.game && state.game.entities) || [];
  const ids = new Set();
  for (const e of entities) {
    if (e && e.type === type && overlapsEntity(state, e)) ids.add(e.id);
  }
  return ids;
}

function processPendingDoorCloses(state) {
  if (!state._pendingDoorCloses || state._pendingDoorCloses.size === 0) return;
  const ts = state.tileSize;
  const entities = (state.game && state.game.entities) || [];
  for (const id of [...state._pendingDoorCloses].sort()) {
    const door = entities.find((e) => e && e.id === id && e.type === 'door');
    if (!door) {
      state._pendingDoorCloses.delete(id);
      continue;
    }
    if (!overlapsRect(state.player, door.x * ts, door.y * ts, ts, ts)) {
      state._pendingDoorCloses.delete(id);
      state.openedDoors.delete(id);
    }
  }
}

function toggleSwitchTarget(state, targetId) {
  if (targetId === undefined || targetId === null) return;
  const entities = (state.game && state.game.entities) || [];
  const target = entities.find((e) => e && e.id === targetId);
  if (target && target.type === 'door') {
    if (state._pendingDoorCloses.has(targetId)) {
      state._pendingDoorCloses.delete(targetId);
    } else if (state.openedDoors.has(targetId)) {
      const ts = state.tileSize;
      if (overlapsRect(state.player, target.x * ts, target.y * ts, ts, ts)) {
        state._pendingDoorCloses.add(targetId);
      } else {
        state.openedDoors.delete(targetId);
      }
    } else {
      state.openedDoors.add(targetId);
      emit(state, 'doorOpen', targetId);
    }
    return;
  }
  const plat = state.platforms.find((pl) => pl.id === targetId);
  if (plat) plat.active = !plat.active;
}

function checkEntities(state) {
  const p = state.player;
  const ts = state.tileSize;
  const entities = (state.game && state.game.entities) || [];

  processPendingDoorCloses(state);

  for (const e of entities) {
    if (!e) continue;
    if (e.type === 'coin' && overlapsEntity(state, e)) {
      if (!state.collected.has(e.id)) {
        state.collected.add(e.id);
        const value = num(propsOf(e).value, 1);
        state.score += value > 0 ? Math.min(100000, value) : 1;
        emit(state, 'coin', e.id);
      }
    } else if (e.type === 'key' && overlapsEntity(state, e)) {
      if (!state.collectedKeys.has(e.id)) {
        state.collectedKeys.add(e.id);
        state.keys.add(propsOf(e).keyId ?? e.id);
        emit(state, 'key', e.id);
      }
    } else if (e.type === 'checkpoint' && overlapsEntity(state, e)) {
      if (state.checkpointId !== e.id) {
        state.checkpointId = e.id;
        state.respawnPoint = tileSpawn(ts, tileCoord(e.x), tileCoord(e.y));
        emit(state, 'checkpoint', e.id);
      }
    } else if (e.type === 'signboard') {
      if (overlapsEntity(state, e)) {
        if (!state._insideSignboards.has(e.id)) {
          state._insideSignboards.add(e.id);
          emit(state, 'signboard', e.id);
        }
      } else {
        state._insideSignboards.delete(e.id);
      }
    } else if (e.type === 'switch') {
      if (overlapsEntity(state, e)) {
        if (!state._insideSwitches.has(e.id)) {
          state._insideSwitches.add(e.id);
          if (state.activeSwitches.has(e.id)) state.activeSwitches.delete(e.id);
          else state.activeSwitches.add(e.id);
          emit(state, 'switch', e.id);
          toggleSwitchTarget(state, propsOf(e).targetId);
        }
      } else {
        state._insideSwitches.delete(e.id);
      }
    } else if (e.type === 'door' && !state.openedDoors.has(e.id)) {
      const near = overlapsRect(
        p,
        e.x * ts - DOOR_REACH,
        e.y * ts - DOOR_REACH,
        ts + DOOR_REACH * 2,
        ts + DOOR_REACH * 2,
      );
      if (!near) continue;
      const keyId = propsOf(e).keyId;
      const hasKey = keyId === undefined || keyId === null
        ? state.keys.size > 0
        : state.keys.has(keyId);
      if (hasKey) {
        state.openedDoors.add(e.id);
        emit(state, 'doorOpen', e.id);
      }
    }
  }

  for (const e of entities) {
    if (e && e.type === 'goal' && overlapsEntity(state, e)) {
      state.won = true;
      emit(state, 'win', e.id);
      return;
    }
  }

  const bound = 600 * state.tileSize;
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;
    enemy.variant = enemy.variant === 'flyer' || enemy.variant === 'guardian'
      ? enemy.variant : 'normal';
    enemy.behaviour = enemy.behaviour === 'chase' ? 'chase' : 'patrol';
    enemy.originX = clampNum(enemy.originX, -bound, bound, 0);
    enemy.originY = clampNum(enemy.originY, -bound, bound, 0);
    enemy.x = clampNum(enemy.x, -bound, bound, enemy.originX);
    enemy.y = clampNum(enemy.y, -bound, bound, enemy.originY);
    enemy.w = clampNum(enemy.w, 1, 256, enemy.variant === 'guardian' ? 44 : ENEMY_W);
    enemy.h = clampNum(enemy.h, 1, 256, enemy.variant === 'guardian' ? 44 : ENEMY_H);
    enemy.speed = clampNum(enemy.speed, 0,
      enemy.variant === 'guardian' ? 40 : 400,
      enemy.variant === 'guardian' ? 35 : enemy.variant === 'flyer' ? 70 : 60);
    enemy.rangePx = clampNum(enemy.rangePx, 0, 256 * state.tileSize,
      (enemy.variant === 'flyer' ? 4 : 3) * state.tileSize);
    enemy.dir = enemy.dir < 0 ? -1 : 1;
    enemy.vy = clampNum(enemy.vy, -PHYSICS.maxFall, PHYSICS.maxFall, 0);
    enemy.phase = clampNum(enemy.phase, -1e9, 1e9, 0);
    enemy.hp = Math.floor(clampNum(enemy.hp, 1, 3,
      enemy.variant === 'guardian' ? 3 : 1));

    if (!overlapsRect(p, enemy.x, enemy.y, enemy.w, enemy.h)) continue;
    const stomping = p.vy > 0 && state._prevBottom <= enemy.y + enemy.h / 2;
    if (stomping) {
      enemy.hp = (enemy.hp ?? 1) - 1;
      p.vy = -STOMP_BOUNCE;
      p.onGround = false;
      if (enemy.hp <= 0) {
        enemy.alive = false;
        emit(state, 'enemyStomp', enemy.id);
      } else {
        p.invuln = Math.max(p.invuln, 0.5);
        emit(state, 'guardianHit', enemy.id);
      }
    } else if (p.invuln <= 0) {
      hurt(state, 'lives', enemy.id);
      return;
    }
  }

  const hazard = entities.find(
    (e) => e && e.type === 'hazard' && overlapsEntity(state, e),
  );
  if (!hazard) {
    state._hazardGrace = false;
  } else if (!state._hazardGrace) {
    hurt(state, 'lives', hazard.id);
    return;
  }

  if (p.y > (state.height + FALL_MARGIN_TILES) * ts) {
    hurt(state, 'fall', undefined);
  }
}

function stepOnce(state, input, dt) {
  if (state.dead || state.won) return; // terminal states are frozen
  const p = state.player;
  // Wave50: input sirf asal true; 'false'/1/object/
  const left = !!(input && input.left === true);
  const right = !!(input && input.right === true);
  const jump = !!(input && input.jump === true);

  state.tick += 1;
  state.elapsed += dt;
  checkDoorEntitiesChanged(state);

  const jumpPressed = jump && !p.jumpHeld;
  const jumpReleased = !jump && p.jumpHeld;
  const wasGrounded = p.onGround;

  if (jumpPressed) p.buffer = PHYSICS.jumpBuffer;
  if (wasGrounded) p.coyote = PHYSICS.coyoteTime;

  let jumped = false;
  if (p.buffer > 0 && (wasGrounded || p.coyote > 0)) {
    p.vy = -PHYSICS.jumpVelocity;
    p.onGround = false;
    p.coyote = 0;
    p.buffer = 0;
    jumped = true;
  } else if (jumpReleased && p.vy < 0) {
    p.vy *= PHYSICS.jumpCutMultiplier; // variable jump height
  }

  const dir = (right ? 1 : 0) - (left ? 1 : 0);
  p.vx = dir * PHYSICS.moveSpeed;
  if (dir !== 0) p.facing = dir;

  p.vy = Math.min(p.vy + PHYSICS.gravity * dt, PHYSICS.maxFall);

  updatePlatforms(state, dt);
  moveX(state, dt);
  moveY(state, dt);
  updateEnemies(state, dt);
  checkEntities(state);

  if (state.timeLeft !== null && !state.won && !state.dead) {
    state.timeLeft -= dt;
    // Wave47: float residual maut 1 tick der karta
    if (state.timeLeft <= EPS) {
      state.timeLeft = 0;
      state.dead = true;
      state.lostReason = 'time';
      emit(state, 'lose', undefined);
    }
  }

  if (!p.onGround && !wasGrounded) p.coyote = Math.max(0, p.coyote - dt);
  if (p.buffer > 0) p.buffer = Math.max(0, p.buffer - dt);
  if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
  if (jumped) p.coyote = 0;

  p.jumpHeld = jump;
}

// Wave51: input ek baar snapshot — throwing getter/proxy frame
// loop na tode (hang), beech-frame mutation disha na badle.
function snapshotInput(input) {
  const read = (key) => {
    try {
      return !!(input && input[key] === true);
    } catch {
      return false;
    }
  };
  return { left: read('left'), right: read('right'), jump: read('jump') };
}

/** Advance the simulation. `input` is { left, right */
export function stepSim(state, input, dt = PHYSICS.fixedDt) {
  state.events = [];
  sanitizeState(state); // Wave48
  if (!Number.isFinite(dt) || dt <= 0) return state;
  const snap = snapshotInput(input);
  let remaining = Math.min(dt, 60); // Wave46: huge dt hang na kare
  while (remaining > EPS) {
    const h = remaining >= PHYSICS.fixedDt - 1e-9
      ? PHYSICS.fixedDt
      : remaining;
    stepOnce(state, snap, h);
    remaining -= h;
    if (state.dead || state.won) break;
  }
  return state;
}

/** Observable state ka deterministic hash. */
export function simHash(state) {
  const p = state.player;
  const round = (v) => {
    const r = Math.round(v * 1000) / 1000;
    return (r === 0 ? 0 : r).toFixed(3); // normalise -0
  };
  const sorted = (set) => [...(set || [])].map(String).sort().join(',');
  const enemies = (state.enemies || [])
    .map((e) => `${e.id}:${e.alive === true ? 1 : 0}:${round(e.x)},${round(e.y)},${round(e.vy || 0)},${e.dir}`)
    .join(';');
  const platforms = (state.platforms || [])
    .map((pl) => `${pl.id}:${pl.active === true ? 1 : 0}:${round(pl.x)},${round(pl.y)},${pl.dir}`)
    .join(';');
  const raw = [
    state.tick,
    round(p.x), round(p.y), round(p.vx), round(p.vy),
    state.score,
    sorted(state.collected),
    state.dead === true ? 1 : 0,
    state.won === true ? 1 : 0,
    state.lives,
    sorted(state.keys),
    sorted(state.openedDoors),
    sorted(state._pendingDoorCloses),
    sorted(state.activeSwitches),
    state.checkpointId ?? '',
    state.timeLeft === null || state.timeLeft === undefined ? '' : round(state.timeLeft),
    state.respawnCount,
    state.lostReason ?? '',
    enemies,
    platforms,
  ].join('|');

  let hash = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function hudText(state, defaults = {}) {
  const settings = (state && state.game && state.game.settings) || {};
  const hud = settings.hud && typeof settings.hud === 'object' ? settings.hud : {};
  const parts = [];
  const label = (v, fallback) =>
    (typeof v === 'string' && v.trim() ? v : fallback);
  const shown = (v, fb) => Number.isFinite(v) ? Math.max(0, v) : fb;
  if (!isOffFlag(hud.showScore)) { // Wave50: 'false'/0 bhi chhupaye
    parts.push(`${label(hud.scoreLabel, defaults.score || 'सिक्के')}: ${shown(state.score, 0)}`);
  }
  if (!isOffFlag(hud.showLives)) {
    parts.push(`${label(hud.livesLabel, '❤️')} ${shown(state.lives, 3)}`);
  }
  if (!isOffFlag(hud.showTimer) && Number.isFinite(state.timeLeft)) {
    parts.push(`${label(hud.timerLabel, '⏱')} ${Math.ceil(shown(state.timeLeft, 0))}`);
  }
  return parts.join(' · ');
}

export function endTextFor(state, defaults = {}) {
  const settings = (state && state.game && state.game.settings) || {};
  const end = settings.endText && typeof settings.endText === 'object' ? settings.endText : {};
  const pick = (v, fallback) =>
    (typeof v === 'string' && v.trim() ? v : fallback);
  // Wave50: won='false'/1 jeet nahi, sirf asal true
  if (state.won === true) return pick(end.win, defaults.won || '🎉 मंज़िल मिल गई!');
  if (state.dead === true) return pick(end.lose, defaults.dead || '💥 ओह! फिर कोशिश करो');
  return null;
}
