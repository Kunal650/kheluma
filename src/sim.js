// Kheluma pure simulation — no DOM, no dependencies, deterministic.
//
// Game JSON v1:
//   { version:1, name, tileSize:32, width, height,
//     layers:{ background, solid, foreground } (flat row-major int arrays),
//     entities:[{ id, type, x, y, props? }],   // entity x,y are tile coords
//     settings?:{ lives?, timeLimitSec? } }
// Tile ids: 0 empty, 1 solid, 2 one-way, 3-9 solid variants.
// Collision rule: tile !== 0 && tile !== 2 is solid; tile === 2 is one-way.
//
// Player position (player.x / player.y) is the top-left corner in pixels.
// The player spawns bottom-aligned inside the start entity's tile, so a
// start tile directly above a floor means the player's feet touch that floor.
//
// Gameplay (Tasks 11-13):
//   settings.lives default 3; settings.timeLimitSec default 0 (no timer).
//   Hazard / fall / enemy side-touch costs one life and respawns the player
//   at the last checkpoint (or spawn), keeping coins, score, keys and doors.
//   Dead only when lives are exhausted (lostReason 'lives' or 'fall') or the
//   timer expires (lostReason 'time'). Goal wins.
//   coin props.value default 1. key props.keyId optional; door props.keyId
//   optional — a door opens when the player is next to it holding a key with
//   the matching keyId, or any key if the door has no keyId. Opening a door
//   consumes nothing. A closed door is a solid tile-sized blocker.
//   switch entity (props.targetId): stepping on it (edge-triggered, once per
//   entry) toggles activeSwitches and opens/closes the door, or starts/stops
//   the movingPlatform, whose id equals targetId. A door told to close
//   while the player overlaps its tile HOLDS open (pending close) and
//   closes on the first tick the player no longer overlaps it — it never
//   crushes or embeds the player. Pressing the switch again while a close
//   is pending cancels the pending close (the door stays open).
//   movingPlatform props: axis 'x'|'y' (default 'x'), distance tiles
//   (default 2), speed px/s (default 60), wTiles (default 3). Ping-pongs
//   deterministically from its tile position; solid on top only (landable,
//   pass-through from below like a one-way tile); carries a standing player
//   by its per-tick delta. The carry is clamped against solid tiles and
//   closed doors: carried into a wall/floor/ceiling, the player stops at
//   its face (never embedded) while the platform slides on without them.
//   enemy props: behaviour 'patrol'|'chase' (default 'patrol'), range tiles
//   (default 3), speed px/s (default 60). Patrol ping-pongs horizontally
//   around spawn within range. Chase moves toward the player horizontally
//   while the player is within range (leashed to spawn ± range), otherwise
//   patrols. No randomness anywhere. Falling onto an enemy's top stomps it
//   (enemy removed, player bounces); side/bottom touch hurts. Enemies have
//   gravity: they fall, land on solid/one-way tiles and closed doors, walk
//   off ledges, and turn around at walls (patrol direction reverses; a
//   chasing enemy is clamped at the wall face, never embedded). An enemy
//   that falls past the kill plane below the map is removed (alive=false).
//   Enemies do not ride moving platforms and ignore hazards.
//   checkpoint overlap sets the respawn point. signboard overlap emits an
//   event once per entry. state.events holds the events emitted during the
//   most recent stepSim call (cleared at the start of every call).
//   After a respawn the player is invulnerable to enemy contact for ~1s
//   (player.invuln, seconds remaining) so respawning next to an enemy does
//   not chain-die. Hazards/falls always hurt, except a hazard that overlaps
//   the respawn point itself is ignored until the player leaves it.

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
// Kill plane this far below the map bottom: a brief dip below the bottom
// edge (e.g. running off a bottom-row ledge) does not instantly cost a life.
const FALL_MARGIN_TILES = 3;

function deepCopy(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function num(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function propsOf(entity) {
  return entity && entity.props && typeof entity.props === 'object' ? entity.props : {};
}

// Bottom-aligned, horizontally centred inside a tile (spawn / checkpoint).
function tileSpawn(tileSize, tx, ty) {
  return {
    x: tx * tileSize + (tileSize - PLAYER_W) / 2,
    y: ty * tileSize + tileSize - PLAYER_H,
  };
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
  const settings = copy.settings && typeof copy.settings === 'object' ? copy.settings : {};
  const livesSetting = Math.floor(num(settings.lives, 3));
  const timeLimitSec = Math.max(0, num(settings.timeLimitSec, 0));

  const spawn = tileSpawn(tileSize, start.x, start.y);
  const copyEntities = Array.isArray(copy.entities) ? copy.entities : [];

  const platforms = copyEntities
    .filter((e) => e && e.type === 'movingPlatform')
    .map((e) => {
      const props = propsOf(e);
      const wTiles = Math.max(1, num(props.wTiles, 3));
      return {
        id: e.id,
        x: e.x * tileSize,
        y: e.y * tileSize,
        w: wTiles * tileSize,
        h: tileSize,
        originX: e.x * tileSize,
        originY: e.y * tileSize,
        axis: props.axis === 'y' ? 'y' : 'x',
        distancePx: Math.max(0, num(props.distance, 2)) * tileSize,
        speed: Math.max(0, num(props.speed, 60)),
        offset: 0,
        dir: 1,
        active: props.active !== false,
        dx: 0,
        dy: 0,
      };
    });

  const enemies = copyEntities
    .filter((e) => e && e.type === 'enemy')
    .map((e) => {
      const props = propsOf(e);
      // Wave 9 Task 105: variants. flyer = udne wala (no gravity, sine
      // bob, horizontal patrol); guardian = bada rakshak (44px, 3 stomps,
      // slow). Default normal enemy unchanged.
      const variant = props.variant === 'flyer' || props.variant === 'guardian'
        ? props.variant : 'normal';
      const w = variant === 'guardian' ? 44 : ENEMY_W;
      const h = variant === 'guardian' ? 44 : ENEMY_H;
      const x = e.x * tileSize + (tileSize - w) / 2;
      const y = e.y * tileSize + tileSize - h;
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
        rangePx: Math.max(0, num(props.range, variant === 'flyer' ? 4 : 3)) * tileSize,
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
    // Gameplay state (Tasks 11-13).
    lives: Math.max(1, livesSetting),
    elapsed: 0,
    timeLeft: timeLimitSec > 0 ? timeLimitSec : null,
    lostReason: null,
    respawnCount: 0,
    checkpointId: null,
    respawnPoint: { x: spawn.x, y: spawn.y },
    keys: new Set(),
    openedDoors: new Set(),
    activeSwitches: new Set(),
    enemies,
    platforms,
    events: [],
    // Internal bookkeeping (not part of the observable contract).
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

function overlapsRect(p, x, y, w, h) {
  return p.x < x + w && p.x + p.w > x && p.y < y + h && p.y + p.h > y;
}

function overlapsEntity(state, e) {
  const ts = state.tileSize;
  return overlapsRect(state.player, e.x * ts, e.y * ts, ts, ts);
}

// Closed doors are solid tile-sized blockers.
function closedDoors(state) {
  const ts = state.tileSize;
  const entities = (state.game && state.game.entities) || [];
  const doors = [];
  for (const e of entities) {
    if (!e || e.type !== 'door' || state.openedDoors.has(e.id)) continue;
    doors.push({ id: e.id, x: e.x * ts, y: e.y * ts, w: ts, h: ts });
  }
  return doors;
}

// Tile range overlapped by an arbitrary AABB.
function rectTiles(state, x, y, w, h) {
  const ts = state.tileSize;
  return {
    x0: Math.floor(x / ts),
    x1: Math.floor((x + w - EPS) / ts),
    y0: Math.floor(y / ts),
    y1: Math.floor((y + h - EPS) / ts),
  };
}

// Clamp an AABB that was just moved horizontally by `dx` out of any solid
// tile / closed door it now overlaps, back to the face it entered through.
// Returns the corrected x. One-way tiles never block sideways.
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
  for (const door of closedDoors(state)) {
    if (!(x < door.x + door.w && x + w > door.x && y < door.y + door.h && y + h > door.y)) continue;
    hit = true;
    edge = dx > 0 ? Math.min(edge, door.x) : Math.max(edge, door.x + door.w);
  }
  if (!hit) return x;
  return dx > 0 ? edge - w : edge;
}

// Clamp an AABB that was just moved vertically by `dy` out of solid tiles /
// closed doors, back to the face it entered through. When falling (dy > 0)
// one-way tiles also count, but only if the feet were previously at or
// above their top (prevBottom). Returns { y, landed }.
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
  for (const door of closedDoors(state)) {
    if (!(x < door.x + door.w && x + w > door.x && y < door.y + door.h && y + h > door.y)) continue;
    hit = true;
    edge = falling ? Math.min(edge, door.y) : Math.max(edge, door.y + door.h);
  }
  if (!hit) return { y, landed: false };
  return falling ? { y: edge - h, landed: true } : { y: edge, landed: false };
}

// Does an AABB overlap any solid tile or closed door? (One-way excluded.)
function rectOverlapsSolid(state, x, y, w, h) {
  const { x0, x1, y0, y1 } = rectTiles(state, x, y, w, h);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (isSolid(tileAt(state, tx, ty))) return true;
    }
  }
  return closedDoors(state).some(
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
  for (const door of closedDoors(state)) {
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
  for (const door of closedDoors(state)) {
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
    // Moving platforms: solid on top only, like one-way tiles.
    for (const plat of state.platforms) {
      const xOverlap = p.x < plat.x + plat.w && p.x + p.w > plat.x;
      if (!xOverlap) continue;
      // Never land the player embedded in a ceiling/door: a deck rising
      // under a low ceiling passes through instead of crushing upward.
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

// Move platforms ping-pong; carry a standing player by the platform delta.
function updatePlatforms(state, dt) {
  const p = state.player;
  for (const plat of state.platforms) {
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
      // Carry, then clamp against solid tiles / closed doors so the
      // platform can never embed the player in a wall, floor or ceiling.
      // The player stops at the face; the platform slides on, and once it
      // no longer overlaps the player the carry (and the footing) ends.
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
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;

    if (enemy.variant === 'flyer') {
      // Udne wala: horizontal ping-pong + deterministic sine bob, no
      // gravity, never falls. Wall clamp still applies sideways.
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

    // Horizontal: patrol ping-pong / chase, leashed to spawn ± range,
    // then clamped at walls and closed doors. A wall hit sets the patrol
    // direction away from the wall (turn), never embeds the enemy.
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
        // Range bound / leash first (explicit direction, so a wall clamp
        // below can override it without a double flip).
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

    // Gravity: fall, land on solid / one-way tiles and closed doors,
    // walk off ledges. Applies even at speed 0 (a stationary enemy
    // spawned in the air still drops to the ground).
    enemy.vy = Math.min((enemy.vy || 0) + PHYSICS.gravity * dt, PHYSICS.maxFall);
    const prevBottom = enemy.y + enemy.h;
    enemy.y += enemy.vy * dt;
    const resolved = clampRectY(state, enemy.x, enemy.y, enemy.w, enemy.h, enemy.vy, prevBottom);
    enemy.y = resolved.y;
    enemy.onGround = resolved.landed;
    if (resolved.landed) enemy.vy = 0;

    // Fell past the kill plane below the map: removed, deterministically.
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

// Cost one life. Respawn at checkpoint/spawn, or die when lives run out.
// reason: 'lives' (hazard/enemy) or 'fall'. Returns true (state changed).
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
  // A hazard overlapping the respawn point is ignored until the player
  // leaves it, so a checkpoint inside a hazard cannot chain-die.
  state._hazardGrace = overlappingHazard(state);
  // Edge-trigger sets restart from whatever the respawn point overlaps,
  // so respawning on a switch/signboard does not re-fire it.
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

// Close any door whose close was held because the player overlapped it,
// once the player has moved clear. Deterministic: pending ids are
// processed in sorted order, and a held door is simply still open (it
// blocks nothing and crushes nobody) until this runs.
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
      // A close is being held for the player standing in the doorway;
      // toggling again cancels it — the door stays open.
      state._pendingDoorCloses.delete(targetId);
    } else if (state.openedDoors.has(targetId)) {
      const ts = state.tileSize;
      if (overlapsRect(state.player, target.x * ts, target.y * ts, ts, ts)) {
        // Never close on the player: hold open until they step clear
        // (processPendingDoorCloses), no crush, no embed.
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

  // Held door closes land as soon as the player is clear of the doorway.
  processPendingDoorCloses(state);

  // Pickups, checkpoints, signboards, switches, doors.
  for (const e of entities) {
    if (!e) continue;
    if (e.type === 'coin' && overlapsEntity(state, e)) {
      if (!state.collected.has(e.id)) {
        state.collected.add(e.id);
        const value = num(propsOf(e).value, 1);
        state.score += value > 0 ? value : 1;
        emit(state, 'coin', e.id);
      }
    } else if (e.type === 'key' && overlapsEntity(state, e)) {
      if (!state.collectedKeys.has(e.id)) {
        state.collectedKeys.add(e.id);
        // keys holds the keyId (or the entity id when no keyId is set).
        state.keys.add(propsOf(e).keyId ?? e.id);
        emit(state, 'key', e.id);
      }
    } else if (e.type === 'checkpoint' && overlapsEntity(state, e)) {
      if (state.checkpointId !== e.id) {
        state.checkpointId = e.id;
        state.respawnPoint = tileSpawn(ts, e.x, e.y);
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
      // A closed door blocks movement, so the player opens it from beside
      // it: check overlap with a small reach margin around the door tile.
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

  // Goal wins before hazards/enemies are checked on the same tick.
  for (const e of entities) {
    if (e && e.type === 'goal' && overlapsEntity(state, e)) {
      state.won = true;
      emit(state, 'win', e.id);
      return;
    }
  }

  // Enemies: stomp from above, otherwise hurt (unless invulnerable).
  for (const enemy of state.enemies) {
    if (!enemy.alive) continue;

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
        // Bada rakshak: bounce off, brief invuln so the bounce cannot
        // chain into a side-touch hurt on the next tick.
        p.invuln = Math.max(p.invuln, 0.5);
        emit(state, 'guardianHit', enemy.id);
      }
    } else if (p.invuln <= 0) {
      hurt(state, 'lives', enemy.id);
      return;
    }
  }

  // Hazards.
  const hazard = entities.find(
    (e) => e && e.type === 'hazard' && overlapsEntity(state, e),
  );
  if (!hazard) {
    state._hazardGrace = false;
  } else if (!state._hazardGrace) {
    hurt(state, 'lives', hazard.id);
    return;
  }

  // Fell below the map (past the kill plane under the bottom edge).
  if (p.y > (state.height + FALL_MARGIN_TILES) * ts) {
    hurt(state, 'fall', undefined);
  }
}

function stepOnce(state, input, dt) {
  if (state.dead || state.won) return; // terminal states are frozen
  const p = state.player;
  const left = !!(input && input.left);
  const right = !!(input && input.right);
  const jump = !!(input && input.jump);

  state.tick += 1;
  state.elapsed += dt;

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

  // Timer expires after movement, so reaching the goal on the final tick
  // still wins. Already won/dead states never lose to the timer.
  if (state.timeLeft !== null && !state.won && !state.dead) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.dead = true;
      state.lostReason = 'time';
      emit(state, 'lose', undefined);
    }
  }

  // Timers decay at end of tick. Coyote is not decayed on the tick the
  // player leaves the ground, so the full coyote window is available.
  if (!p.onGround && !wasGrounded) p.coyote = Math.max(0, p.coyote - dt);
  if (p.buffer > 0) p.buffer = Math.max(0, p.buffer - dt);
  if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
  if (jumped) p.coyote = 0;

  p.jumpHeld = jump;
}

/**
 * Advance the simulation. `input` is { left, right, jump } booleans,
 * where jump means "held" (press/release edges are detected internally).
 * A dt larger than the fixed step is substepped at PHYSICS.fixedDt, so
 * stepSim(s, input, 1/30) matches two stepSim(s, input, 1/60) calls.
 * state.events is cleared at the start of each call and then holds every
 * event emitted during this call (across all substeps).
 */
export function stepSim(state, input, dt = PHYSICS.fixedDt) {
  state.events = [];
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
 * position/velocity, score, sorted collected coin ids, dead/won, lives,
 * keys, opened doors, active switches, checkpoint, timeLeft, respawn
 * count, lost reason, and enemy/platform runtime positions.
 */
export function simHash(state) {
  const p = state.player;
  const round = (v) => {
    const r = Math.round(v * 1000) / 1000;
    return (r === 0 ? 0 : r).toFixed(3); // normalise -0
  };
  const sorted = (set) => [...(set || [])].map(String).sort().join(',');
  const enemies = (state.enemies || [])
    .map((e) => `${e.id}:${e.alive ? 1 : 0}:${round(e.x)},${round(e.y)},${round(e.vy || 0)},${e.dir}`)
    .join(';');
  const platforms = (state.platforms || [])
    .map((pl) => `${pl.id}:${pl.active ? 1 : 0}:${round(pl.x)},${round(pl.y)},${pl.dir}`)
    .join(';');
  const raw = [
    state.tick,
    round(p.x), round(p.y), round(p.vx), round(p.vy),
    state.score,
    sorted(state.collected),
    state.dead ? 1 : 0,
    state.won ? 1 : 0,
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

  // FNV-1a 32-bit.
  let hash = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

// Wave 9 Tasks 108-109: creator-customised HUD + end screens. Pure
// helpers shared by app and exported player (export parity). Labels
// come from settings.hud (Hindi defaults from the caller); show*
// flags hide parts. End text from settings.endText, else caller default.
export function hudText(state, defaults = {}) {
  const settings = (state && state.game && state.game.settings) || {};
  const hud = settings.hud && typeof settings.hud === 'object' ? settings.hud : {};
  const parts = [];
  if (hud.showScore !== false) {
    parts.push(`${hud.scoreLabel || defaults.score || 'सिक्के'}: ${state.score}`);
  }
  if (hud.showLives !== false) {
    parts.push(`${hud.livesLabel || '❤️'} ${state.lives == null ? 3 : state.lives}`);
  }
  if (hud.showTimer !== false && state.timeLeft !== null && state.timeLeft !== undefined) {
    parts.push(`${hud.timerLabel || '⏱'} ${Math.ceil(state.timeLeft)}`);
  }
  return parts.join(' · ');
}

export function endTextFor(state, defaults = {}) {
  const settings = (state && state.game && state.game.settings) || {};
  const end = settings.endText && typeof settings.endText === 'object' ? settings.endText : {};
  if (state.won) return end.win || defaults.won || '🎉 मंज़िल मिल गई!';
  if (state.dead) return end.lose || defaults.dead || '💥 ओह! फिर कोशिश करो';
  return null;
}
