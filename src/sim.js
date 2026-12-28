// Kheluma pure simulation — no DOM, no dependencies, deterministic.
//
// Game JSON v1:
//   { version:1, name, tileSize:32, width, height,
//     layers:{ background, solid, foreground } (flat row-major int arrays),
//     entities:[{ id, type, x, y, props? }] }   // entity x,y are tile coords
// Tile ids: 0 empty, 1 solid, 2 one-way, 3-9 solid variants.
// Collision rule: tile !== 0 && tile !== 2 is solid; tile === 2 is one-way.
//
// Player position (player.x / player.y) is the top-left corner in pixels.
// The player spawns bottom-aligned inside the start entity's tile, so a
// start tile directly above a floor means the player's feet touch that floor.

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
const EPS = 1e-6;

function deepCopy(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

/**
 * Create a fresh simulation state from a Game JSON v1 object.
 * The game data is deep-copied, so later edits to the original object
 * (or to state.game) never leak across the boundary.
 * Throws an error named "MissingStartError" if there is no start entity.
 */
export function createSim(game) {
  const entities = game && Array.isArray(game.entities) ? game.entities : [];
  const start = entities.find((e) => e && e.type === 'start');
  if (!start) {
    const err = new Error('createSim: game has no start entity');
    err.name = 'MissingStartError';
    throw err;
  }

  const copy = deepCopy(game);
  const tileSize = copy.tileSize || 32;
  const width = copy.width || 0;
  const height = copy.height || 0;

  // Bottom-aligned, horizontally centred inside the start tile.
  const spawn = {
    x: start.x * tileSize + (tileSize - PLAYER_W) / 2,
    y: start.y * tileSize + tileSize - PLAYER_H,
  };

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
    },
    collected: new Set(),
    score: 0,
    dead: false,
    won: false,
    spawn,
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

// Tile range overlapped by the player's AABB.
function overlappedTiles(state) {
  const p = state.player;
  const ts = state.tileSize;
  return {
    x0: Math.floor(p.x / ts),
    x1: Math.floor((p.x + p.w - EPS) / ts),
    y0: Math.floor(p.y / ts),
    y1: Math.floor((p.y + p.h - EPS) / ts),
  };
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
  if (hit) {
    p.x = p.vx > 0 ? edge - p.w : edge;
    p.vx = 0;
  }
}

function moveY(state, dt) {
  const p = state.player;
  const ts = state.tileSize;
  const prevBottom = p.y + p.h;
  p.y += p.vy * dt;
  const wasFalling = p.vy > 0;
  const wasRising = p.vy < 0;
  p.onGround = false;
  if (!wasFalling && !wasRising) return;

  const { x0, x1, y0, y1 } = overlappedTiles(state);
  let hit = false;
  let edge = wasFalling ? Infinity : -Infinity;
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const tile = tileAt(state, tx, ty);
      if (wasFalling) {
        if (isSolid(tile)) {
          hit = true;
          edge = Math.min(edge, ty * ts);
        } else if (tile === 2 && prevBottom <= ty * ts + EPS) {
          // One-way: land only when falling with feet previously above its top.
          hit = true;
          edge = Math.min(edge, ty * ts);
        }
      } else if (isSolid(tile)) {
        // Rising: one-way platforms are passed through from below.
        hit = true;
        edge = Math.max(edge, (ty + 1) * ts);
      }
    }
  }
  if (hit) {
    if (wasFalling) {
      p.y = edge - p.h;
      p.onGround = true;
    } else {
      p.y = edge;
    }
    p.vy = 0;
  }
}

function checkEntities(state) {
  const p = state.player;
  const ts = state.tileSize;
  const entities = (state.game && state.game.entities) || [];
  for (const e of entities) {
    if (!e || (e.type !== 'coin' && e.type !== 'goal' && e.type !== 'hazard')) continue;
    const ex = e.x * ts;
    const ey = e.y * ts;
    const overlaps =
      p.x < ex + ts && p.x + p.w > ex && p.y < ey + ts && p.y + p.h > ey;
    if (!overlaps) continue;
    if (e.type === 'coin') {
      if (!state.collected.has(e.id)) {
        state.collected.add(e.id);
        state.score += 1;
      }
    } else if (e.type === 'goal') {
      state.won = true;
    } else if (e.type === 'hazard') {
      state.dead = true;
    }
  }
  if (p.y > state.height * ts) state.dead = true; // fell below the map
}

function stepOnce(state, input, dt) {
  if (state.dead || state.won) return; // terminal states are frozen
  const p = state.player;
  const left = !!(input && input.left);
  const right = !!(input && input.right);
  const jump = !!(input && input.jump);

  state.tick += 1;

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

  moveX(state, dt);
  moveY(state, dt);
  checkEntities(state);

  // Timers decay at end of tick. Coyote is not decayed on the tick the
  // player leaves the ground, so the full coyote window is available.
  if (!p.onGround && !wasGrounded) p.coyote = Math.max(0, p.coyote - dt);
  if (p.buffer > 0) p.buffer = Math.max(0, p.buffer - dt);
  if (jumped) p.coyote = 0;

  p.jumpHeld = jump;
}

/**
 * Advance the simulation. `input` is { left, right, jump } booleans,
 * where jump means "held" (press/release edges are detected internally).
 * A dt larger than the fixed step is substepped at PHYSICS.fixedDt, so
 * stepSim(s, input, 1/30) matches two stepSim(s, input, 1/60) calls.
 */
export function stepSim(state, input, dt = PHYSICS.fixedDt) {
  if (!(dt > 0)) return state;
  let remaining = dt;
  while (remaining > EPS) {
    const h = remaining >= PHYSICS.fixedDt - 1e-9
      ? PHYSICS.fixedDt
      : remaining;
    stepOnce(state, input, h);
    remaining -= h;
    if (state.dead || state.won) break;
  }
  return state;
}

/**
 * Deterministic string hash of the observable state: tick, rounded player
 * position/velocity, score, sorted collected coin ids, dead/won.
 */
export function simHash(state) {
  const p = state.player;
  const round = (v) => {
    const r = Math.round(v * 1000) / 1000;
    return (r === 0 ? 0 : r).toFixed(3); // normalise -0
  };
  const collected = [...state.collected].map(String).sort().join(',');
  const raw = [
    state.tick,
    round(p.x), round(p.y), round(p.vx), round(p.vy),
    state.score,
    collected,
    state.dead ? 1 : 0,
    state.won ? 1 : 0,
  ].join('|');

  // FNV-1a 32-bit.
  let hash = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
