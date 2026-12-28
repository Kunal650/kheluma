// Kheluma deterministic level validator (Tasks 17-18).
//
// Method
// ------
// Breadth-first search over "standing cells" (the tile the player occupies
// while standing on solid / one-way / closed-door support). Every expansion
// is an action — walk left/right (full and half speed), jump with
// horizontal speed -220/-110/0/+110/+220 px/s, or air-steered jump (rise
// vertically first, then move sideways, for stairs/ledges) — simulated
// tick by tick with
// the real PHYSICS constants from sim.js (gravity, moveSpeed, jumpVelocity,
// maxFall, fixedDt) and a 24x28 px player AABB, the same size sim.js uses.
// One-way tiles are landable from above and passable from below; closed
// doors are solid blocks; hazard tiles kill the trajectory that touches
// them. Tiles overlapped by the AABB during any action count as "touched",
// which is how coins / keys / checkpoints / the goal are judged reachable
// (matching sim.js, where overlap collects/wins).
//
// Doors/keys use phase analysis: BFS with all doors closed, collect the
// keys reachable in that phase, open every door those keys unlock, repeat
// to a fixed point. A key that is only reachable when doors are forced
// open is behind its own door (soft-lock).
//
// Soft-locks: on the final graph, a reachable standing cell that cannot
// reach the goal (reverse-graph search), was entered without touching the
// goal, and offers no death/respawn exit is reported as SOFT_LOCK.
//
// Approximation honesty (also returned in `model`):
// - This is a model, not a proof. The player is normalised to the centre
//   of each standing cell before every action, so edge-of-tile starts,
//   coyote-time jumps, jump-cut (short hops), arbitrary air-steering
//   changes (only fixed delay-then-move patterns are tried) and
//   pixel-perfect landings are NOT modelled. A level the validator calls
//   unreachable might still be beatable with those techniques, and a
//   "reachable" verdict assumes the simulated full/half-speed trajectories
//   are executable by a human.
// - Enemies are not simulated (their movement is unknown); they only
//   affect spawn safety. Moving platforms are not modelled as ground, so
//   levels that require riding one may be judged unreachable.
// - Keys are not consumed: one key can open every matching door, and the
//   reported solution path is from the final all-unlockable-doors-open
//   phase, so it may omit a detour to fetch a key. solutionLength is the
//   tile distance along that BFS path, not a speedrun time.
// - Death is assumed to respawn the player (start/checkpoint), so a pit
//   with a hazard or a fall-out exit is not a soft-lock.
// - Deterministic: fixed action order, sorted reports, no Date/random.
//   Same game in => deep-equal result out.

import { validateGame, TILE } from "./schema.js";
import { PHYSICS } from "./sim.js";

const TS = 32;
const PLAYER_W = 24;
const PLAYER_H = 28;
const EPS = 1e-6;
const MAX_TICKS = 240; // 4 s per simulated action, plenty for any jump/fall

const maxJumpHeightTiles =
  (PHYSICS.jumpVelocity * PHYSICS.jumpVelocity) / (2 * PHYSICS.gravity) / TS;
const maxJumpDistanceTiles =
  ((2 * PHYSICS.jumpVelocity) / PHYSICS.gravity) * PHYSICS.moveSpeed / TS;

export const VALIDATOR_MODEL = Object.freeze({
  // ~3.34 tiles up, ~4.74 tiles across at the same height, from PHYSICS.
  maxJumpHeightTiles: Math.round(maxJumpHeightTiles * 100) / 100,
  maxJumpDistanceTiles: Math.round(maxJumpDistanceTiles * 100) / 100,
  noteHi:
    "यह अंदाज़ा है, गारंटी नहीं: खिलाड़ी हर टाइल के बीच से कूदता है; किनारे से कूद, छोटी कूद और चलती प्लेटफ़ॉर्म इसमें नहीं गिने गए।",
  noteEn:
    "Approximation, not a guarantee: jumps start from tile centres; edge/coyote jumps, jump-cuts and moving platforms are not modelled.",
});

function issue(code, messageHi, messageEn, extra = {}) {
  return { code, messageHi, messageEn, ...extra };
}

const keyOf = (x, y) => `${x},${y}`;
const parseKey = (k) => {
  const [x, y] = k.split(",").map(Number);
  return { x, y };
};

// ---------------------------------------------------------------------------
// World context for one explore() phase (a fixed set of closed doors).
// ---------------------------------------------------------------------------

function buildContext(game, closedDoorIds) {
  const W = game.width;
  const H = game.height;
  const solid = game.layers.solid;
  const closedDoorCells = new Set();
  const hazardCells = new Set();
  const entityTiles = new Map(); // tileKey -> [entity]
  for (const e of game.entities) {
    const tx = Math.floor(e.x);
    const ty = Math.floor(e.y);
    const k = keyOf(tx, ty);
    if (!entityTiles.has(k)) entityTiles.set(k, []);
    entityTiles.get(k).push(e);
    if (e.type === "door" && closedDoorIds.has(e.id)) closedDoorCells.add(k);
    if (e.type === "hazard") hazardCells.add(k);
  }
  const tileAt = (tx, ty) => {
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return TILE.EMPTY;
    const t = solid[ty * W + tx];
    return typeof t === "number" ? t : TILE.EMPTY;
  };
  const isSolidCell = (tx, ty) => {
    const t = tileAt(tx, ty);
    if (t !== TILE.EMPTY && t !== TILE.ONE_WAY) return true;
    return closedDoorCells.has(keyOf(tx, ty));
  };
  const isSupportCell = (tx, ty) =>
    isSolidCell(tx, ty) || tileAt(tx, ty) === TILE.ONE_WAY;
  return { game, W, H, tileAt, isSolidCell, isSupportCell, hazardCells, entityTiles };
}

function aabbOverlapsSolid(ctx, px, py) {
  const x0 = Math.floor(px / TS);
  const x1 = Math.floor((px + PLAYER_W - EPS) / TS);
  const y0 = Math.floor(py / TS);
  const y1 = Math.floor((py + PLAYER_H - EPS) / TS);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (ctx.isSolidCell(tx, ty)) return true;
    }
  }
  return false;
}

function touchedTiles(ctx, px, py, into) {
  const x0 = Math.floor(px / TS);
  const x1 = Math.floor((px + PLAYER_W - EPS) / TS);
  const y0 = Math.floor(py / TS);
  const y1 = Math.floor((py + PLAYER_H - EPS) / TS);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (tx >= 0 && ty >= 0 && tx < ctx.W && ty < ctx.H) into.add(keyOf(tx, ty));
    }
  }
}

function touchesHazard(ctx, px, py) {
  const x0 = Math.floor(px / TS);
  const x1 = Math.floor((px + PLAYER_W - EPS) / TS);
  const y0 = Math.floor(py / TS);
  const y1 = Math.floor((py + PLAYER_H - EPS) / TS);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (ctx.hazardCells.has(keyOf(tx, ty))) return true;
    }
  }
  return false;
}

// A cell the player can stand in: normalised AABB fits, support below,
// and the cell itself is not a hazard.
function isStandingCell(ctx, x, y) {
  if (x < 0 || y < 0 || x >= ctx.W || y >= ctx.H) return false;
  if (ctx.hazardCells.has(keyOf(x, y))) return false;
  const px = x * TS + (TS - PLAYER_W) / 2;
  const py = y * TS + TS - PLAYER_H;
  if (aabbOverlapsSolid(ctx, px, py)) return false;
  return ctx.isSupportCell(x, y + 1);
}

// Simulate one action from a standing cell (or the spawn fall).
// `delay` ticks of vertical-only rise before horizontal speed applies
// model air steering: jump first, then move sideways — without it a
// constant-speed jump bonks into any adjacent 1-tile step and stairs
// would falsely read as unreachable.
// Returns { landing: {x,y}|null, touched: Set<tileKey>, died: boolean }.
function simulate(ctx, startCell, vx, jump, delay = 0) {
  const p = {
    x: startCell.x * TS + (TS - PLAYER_W) / 2,
    y: startCell.y * TS + TS - PLAYER_H,
    vx: delay > 0 ? 0 : vx,
    vy: jump ? -PHYSICS.jumpVelocity : 0,
  };
  const touched = new Set();
  let lastRange = "";
  const recordTouched = () => {
    const range = `${Math.floor(p.x / TS)},${Math.floor((p.x + PLAYER_W - EPS) / TS)},${Math.floor(p.y / TS)},${Math.floor((p.y + PLAYER_H - EPS) / TS)}`;
    if (range === lastRange) return;
    lastRange = range;
    touchedTiles(ctx, p.x, p.y, touched);
  };
  recordTouched();
  if (touchesHazard(ctx, p.x, p.y)) return { landing: null, touched, died: true };

  let airborne = jump;
  const dt = PHYSICS.fixedDt;

  for (let tick = 0; tick < MAX_TICKS; tick++) {
    if (tick === delay) p.vx = vx; // air steering kicks in
    p.vy = Math.min(p.vy + PHYSICS.gravity * dt, PHYSICS.maxFall);

    // Move X (one-way never blocks sideways; closed doors do).
    let hitWall = false;
    if (p.vx !== 0) {
      p.x += p.vx * dt;
      const x0 = Math.floor(p.x / TS);
      const x1 = Math.floor((p.x + PLAYER_W - EPS) / TS);
      const y0 = Math.floor(p.y / TS);
      const y1 = Math.floor((p.y + PLAYER_H - EPS) / TS);
      let edge = p.vx > 0 ? Infinity : -Infinity;
      for (let ty = y0; ty <= y1; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          if (!ctx.isSolidCell(tx, ty)) continue;
          hitWall = true;
          edge = p.vx > 0 ? Math.min(edge, tx * TS) : Math.max(edge, (tx + 1) * TS);
        }
      }
      if (hitWall) {
        p.x = p.vx > 0 ? edge - PLAYER_W : edge;
        p.vx = 0;
      }
    }

    // Move Y (one-way lands only when falling from above its top).
    const prevBottom = p.y + PLAYER_H;
    p.y += p.vy * dt;
    let grounded = false;
    if (p.vy !== 0) {
      const falling = p.vy > 0;
      const x0 = Math.floor(p.x / TS);
      const x1 = Math.floor((p.x + PLAYER_W - EPS) / TS);
      const y0 = Math.floor(p.y / TS);
      const y1 = Math.floor((p.y + PLAYER_H - EPS) / TS);
      let hit = false;
      let edge = falling ? Infinity : -Infinity;
      for (let ty = y0; ty <= y1; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          const t = ctx.tileAt(tx, ty);
          if (falling) {
            if (ctx.isSolidCell(tx, ty)) {
              hit = true;
              edge = Math.min(edge, ty * TS);
            } else if (t === TILE.ONE_WAY && prevBottom <= ty * TS + EPS) {
              hit = true;
              edge = Math.min(edge, ty * TS);
            }
          } else if (ctx.isSolidCell(tx, ty)) {
            hit = true;
            edge = Math.max(edge, (ty + 1) * TS);
          }
        }
      }
      if (hit) {
        if (falling) {
          p.y = edge - PLAYER_H;
          grounded = true;
        } else {
          p.y = edge;
        }
        p.vy = 0;
      }
    }

    recordTouched();
    if (touchesHazard(ctx, p.x, p.y)) return { landing: null, touched, died: true };
    if (p.y > ctx.H * TS) return { landing: null, touched, died: true }; // fell out

    if (!grounded) {
      airborne = true;
      continue;
    }
    // Grounded. The landing cell is where the player's centre/feet are;
    // it must itself be a valid standing cell (not a straddle over a pit).
    const cx = Math.floor((p.x + PLAYER_W / 2) / TS);
    const cy = Math.round((p.y + PLAYER_H) / TS) - 1;
    const movedCell = cx !== startCell.x || cy !== startCell.y;
    if ((airborne || movedCell) && isStandingCell(ctx, cx, cy)) {
      return { landing: { x: cx, y: cy }, touched, died: false };
    }
    if (hitWall && p.vx === 0 && !airborne) {
      return { landing: null, touched, died: false }; // walked into a wall
    }
    if (p.vx === 0 && airborne && !isStandingCell(ctx, cx, cy)) {
      // Landed straddling an edge with no horizontal speed: stuck in the
      // model (conservative), give up rather than spin to the timeout.
      return { landing: null, touched, died: false };
    }
    // Otherwise keep moving: straddling a pit edge, or sliding onto a
    // platform after landing on its lip.
  }
  return { landing: null, touched, died: false };
}

const ACTIONS = [
  { vx: -PHYSICS.moveSpeed, jump: false },
  { vx: PHYSICS.moveSpeed, jump: false },
  { vx: -PHYSICS.moveSpeed / 2, jump: false },
  { vx: PHYSICS.moveSpeed / 2, jump: false },
  { vx: -PHYSICS.moveSpeed, jump: true },
  { vx: -PHYSICS.moveSpeed / 2, jump: true },
  { vx: 0, jump: true },
  { vx: PHYSICS.moveSpeed / 2, jump: true },
  { vx: PHYSICS.moveSpeed, jump: true },
  // Air-steered jumps: rise first, then move sideways (stairs, ledges).
  { vx: -PHYSICS.moveSpeed, jump: true, delay: 8 },
  { vx: -PHYSICS.moveSpeed / 2, jump: true, delay: 8 },
  { vx: PHYSICS.moveSpeed / 2, jump: true, delay: 8 },
  { vx: PHYSICS.moveSpeed, jump: true, delay: 8 },
  { vx: -PHYSICS.moveSpeed, jump: true, delay: 16 },
  { vx: PHYSICS.moveSpeed, jump: true, delay: 16 },
];

// BFS over standing cells for one door phase.
function explore(game, closedDoorIds, startEntity) {
  const ctx = buildContext(game, closedDoorIds);
  const spawnCell = { x: Math.floor(startEntity.x), y: Math.floor(startEntity.y) };
  const result = {
    ctx,
    spawnCell,
    startCell: null,
    dist: new Map(), // cellKey -> BFS steps
    parent: new Map(), // cellKey -> parent cellKey
    edges: new Map(), // cellKey -> Map(neighborKey -> goalTouchedOnEdge)
    touched: new Set(),
    safeTouchedEntityIds: new Set(), // touched by an action that landed
    touchedEntityIds: new Set(),
    goalFromCells: new Set(),
    deathFromCells: new Set(),
    bestGoal: null, // { goalId, fromKey|null, tiles }
    spawnFallTiles: 0,
    spawnDied: false,
  };

  const recordTouched = (touched, safe) => {
    const found = [];
    for (const k of touched) {
      result.touched.add(k);
      const ents = ctx.entityTiles.get(k);
      if (!ents) continue;
      for (const e of ents) {
        result.touchedEntityIds.add(e.id);
        if (safe) result.safeTouchedEntityIds.add(e.id);
        found.push(e);
      }
    }
    return found;
  };

  // Resolve the spawn: standing, or fall straight down to a landing.
  let startCell = null;
  if (isStandingCell(ctx, spawnCell.x, spawnCell.y)) {
    startCell = spawnCell;
    recordTouched(new Set([keyOf(spawnCell.x, spawnCell.y)]), true);
  } else if (!aabbOverlapsSolid(
    ctx,
    spawnCell.x * TS + (TS - PLAYER_W) / 2,
    spawnCell.y * TS + TS - PLAYER_H
  )) {
    const fall = simulate(ctx, spawnCell, 0, false);
    const found = recordTouched(fall.touched, !!fall.landing);
    if (fall.landing) {
      startCell = fall.landing;
      result.spawnFallTiles =
        Math.abs(fall.landing.x - spawnCell.x) + Math.abs(fall.landing.y - spawnCell.y);
    } else {
      result.spawnDied = true;
    }
    for (const e of found) {
      if (e.type === "goal") {
        result.bestGoal = { goalId: e.id, fromKey: null, tiles: result.spawnFallTiles };
      }
    }
  } else {
    result.spawnDied = true; // spawn inside solid; caller reports it
  }
  if (!startCell) return result;
  result.startCell = startCell;

  const startKey = keyOf(startCell.x, startCell.y);
  result.dist.set(startKey, 0);
  const queue = [startCell];
  for (let qi = 0; qi < queue.length; qi++) {
    const cell = queue[qi];
    const cellKey = keyOf(cell.x, cell.y);
    const cellDist = result.dist.get(cellKey);
    if (!result.edges.has(cellKey)) result.edges.set(cellKey, new Map());

    for (const action of ACTIONS) {
      const sim = simulate(ctx, cell, action.vx, action.jump, action.delay ?? 0);
      const found = recordTouched(sim.touched, !!sim.landing);
      let goalTouched = false;
      for (const e of found) {
        if (e.type !== "goal") continue;
        goalTouched = true;
        result.goalFromCells.add(cellKey);
        const tiles =
          result.spawnFallTiles +
          pathTiles(result, cellKey) +
          Math.abs(Math.floor(e.x) - cell.x) +
          Math.abs(Math.floor(e.y) - cell.y);
        if (
          !result.bestGoal ||
          tiles < result.bestGoal.tiles ||
          (tiles === result.bestGoal.tiles && e.id < result.bestGoal.goalId)
        ) {
          result.bestGoal = { goalId: e.id, fromKey: cellKey, tiles };
        }
      }
      if (sim.died) result.deathFromCells.add(cellKey);
      if (!sim.landing) continue;
      const landKey = keyOf(sim.landing.x, sim.landing.y);
      if (landKey === cellKey) continue;
      const edgeMap = result.edges.get(cellKey);
      // An edge counts as goal-free if any action reaches it without
      // touching the goal.
      if (!edgeMap.has(landKey) || (edgeMap.get(landKey) && !goalTouched)) {
        edgeMap.set(landKey, goalTouched);
      }
      if (!result.dist.has(landKey)) {
        result.dist.set(landKey, cellDist + 1);
        result.parent.set(landKey, cellKey);
        queue.push(sim.landing);
      }
    }
  }
  return result;
}

// Tile distance along the BFS parent chain from start to cellKey.
function pathTiles(explored, cellKey) {
  let tiles = 0;
  let cur = cellKey;
  while (explored.parent.has(cur)) {
    const prev = explored.parent.get(cur);
    const a = parseKey(cur);
    const b = parseKey(prev);
    tiles += Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    cur = prev;
  }
  return tiles;
}

function reconstructPath(explored, goalEntity) {
  if (!explored.bestGoal) return [];
  const cells = [];
  if (explored.bestGoal.fromKey) {
    let cur = explored.bestGoal.fromKey;
    const chain = [parseKey(cur)];
    while (explored.parent.has(cur)) {
      cur = explored.parent.get(cur);
      chain.push(parseKey(cur));
    }
    chain.reverse();
    cells.push(...chain);
  }
  if (
    explored.spawnFallTiles > 0 &&
    (cells.length === 0 ||
      cells[0].x !== explored.spawnCell.x ||
      cells[0].y !== explored.spawnCell.y)
  ) {
    cells.unshift({ ...explored.spawnCell });
  }
  if (goalEntity) {
    const g = { x: Math.floor(goalEntity.x), y: Math.floor(goalEntity.y) };
    const last = cells[cells.length - 1];
    if (!last || last.x !== g.x || last.y !== g.y) cells.push(g);
  }
  return cells;
}

function keyOpensDoor(keyEntity, doorEntity) {
  const doorKeyId = doorEntity.props?.keyId;
  if (doorKeyId === undefined || doorKeyId === null) return true; // any key
  const keyKeyId = keyEntity.props?.keyId;
  if (keyKeyId !== undefined && keyKeyId !== null) return keyKeyId === doorKeyId;
  return keyEntity.id === doorKeyId;
}

/**
 * Validate a level for solvability and safety.
 * Returns { ok, errors, warnings, unreachable, solutionLength,
 *           reachableTiles, path, model } — deterministic, never throws
 * on schema-invalid input (schema codes are passed through).
 */
export function validateLevel(game, opts = {}) {
  const maxSoftLockReports = opts.maxSoftLockReports ?? 5;
  const schema = validateGame(game);
  if (!schema.ok) {
    return {
      ok: false,
      errors: schema.errors.map((e) =>
        issue(
          e.code,
          `गेम का ढांचा गलत है${e.path ? ` (${e.path})` : ""} — पहले यह ठीक करो।`,
          e.message,
          e.path ? { path: e.path } : {}
        )
      ),
      warnings: [],
      unreachable: [],
      solutionLength: null,
      reachableTiles: 0,
      path: [],
      model: VALIDATOR_MODEL,
    };
  }

  const errors = [];
  const warnings = [];
  const byType = (t) =>
    game.entities.filter((e) => e.type === t).sort((a, b) => (a.id < b.id ? -1 : 1));
  const start = byType("start")[0];
  const goals = byType("goal");
  const coins = byType("coin");
  const keys = byType("key");
  const doors = byType("door");
  const checkpoints = byType("checkpoint");
  const hazards = byType("hazard");
  const enemies = byType("enemy");

  if (goals.length === 0) {
    errors.push(
      issue("NO_GOAL", "लेवल में कोई गोल (मंज़िल) नहीं है — एक गोल लगाओ।",
        "Level has no goal entity.")
    );
  }

  // --- Spawn safety -------------------------------------------------------
  const spawnX = Math.floor(start.x);
  const spawnY = Math.floor(start.y);
  const allDoorsClosed = new Set(doors.map((d) => d.id));
  const spawnCtx = buildContext(game, allDoorsClosed);
  const spawnInSolid = aabbOverlapsSolid(
    spawnCtx,
    spawnX * TS + (TS - PLAYER_W) / 2,
    spawnY * TS + TS - PLAYER_H
  );
  if (spawnInSolid) {
    errors.push(
      issue("SPAWN_IN_SOLID",
        "शुरुआत वाली जगह दीवार के अंदर है — स्टार्ट को खाली जगह पर रखो।",
        "Start tile is inside a solid tile or closed door.",
        { entityId: start.id, x: spawnX, y: spawnY })
    );
  }
  for (const threat of [...enemies, ...hazards]) {
    const dx = Math.abs(Math.floor(threat.x) - spawnX);
    const dy = Math.abs(Math.floor(threat.y) - spawnY);
    if (dx <= 1 && dy <= 1) {
      errors.push(
        issue("SPAWN_UNSAFE",
          threat.type === "enemy"
            ? "दुश्मन शुरुआत के बिल्कुल पास है — खिलाड़ी शुरू होते ही मरेगा।"
            : "खतरा शुरुआत के बिल्कुल पास है — खिलाड़ी शुरू होते ही मरेगा।",
          `${threat.type === "enemy" ? "Enemy" : "Hazard"} is on or adjacent to the spawn tile.`,
          { entityId: threat.id, x: Math.floor(threat.x), y: Math.floor(threat.y) })
      );
    }
  }

  // --- Key/door phases ------------------------------------------------------
  const openDoors = new Set();
  let explored = explore(game, allDoorsClosed, start);
  for (;;) {
    const reachableKeys = keys.filter((k) => explored.safeTouchedEntityIds.has(k.id));
    const newlyOpen = doors.filter(
      (d) => !openDoors.has(d.id) && reachableKeys.some((k) => keyOpensDoor(k, d))
    );
    if (newlyOpen.length === 0) break;
    for (const d of newlyOpen) openDoors.add(d.id);
    const stillClosed = new Set(doors.filter((d) => !openDoors.has(d.id)).map((d) => d.id));
    explored = explore(game, stillClosed, start);
  }
  const closedDoors = doors.filter((d) => !openDoors.has(d.id));

  if (!spawnInSolid && !explored.startCell) {
    errors.push(
      issue("SPAWN_NO_GROUND",
        "शुरुआत के नीचे कोई ज़मीन नहीं है — खिलाड़ी गिरकर मर जाएगा।",
        "No ground below spawn; the player falls out of the level.",
        { entityId: start.id, x: spawnX, y: spawnY })
    );
  } else if (explored.spawnFallTiles >= 4) {
    warnings.push(
      issue("SPAWN_FALL",
        "शुरुआत से खिलाड़ी बहुत नीचे गिरता है — स्टार्ट ज़मीन के पास रखो।",
        "Player falls a long way from spawn before landing.",
        { entityId: start.id, x: spawnX, y: spawnY })
    );
  }

  // --- Goal -----------------------------------------------------------------
  const reachableGoals = goals.filter((g) => explored.touchedEntityIds.has(g.id));
  const goalReachable = reachableGoals.length > 0;
  if (goals.length > 0 && !goalReachable && !spawnInSolid) {
    errors.push(
      issue("GOAL_UNREACHABLE",
        "गोल तक पहुँचने का कोई रास्ता नहीं है — दीवार या ऊँचाई रोक रही है।",
        "Goal cannot be reached from spawn with the modelled jump/walk moves.",
        { entityId: goals[0].id, x: Math.floor(goals[0].x), y: Math.floor(goals[0].y) })
    );
  } else if (goals.length > 1 && goalReachable) {
    for (const g of goals) {
      if (!explored.touchedEntityIds.has(g.id)) {
        warnings.push(
          issue("GOAL_UNREACHABLE",
            "एक गोल तक रास्ता नहीं है (दूसरा गोल मिल गया है)।",
            "One goal is unreachable (another goal is reachable).",
            { entityId: g.id, x: Math.floor(g.x), y: Math.floor(g.y) })
        );
      }
    }
  }

  // --- Doors that never opened ---------------------------------------------
  // Hypothetical all-doors-open run, only to tell "key behind its door"
  // apart from "key unreachable anyway" and "door blocks the goal".
  let forced = null;
  if (closedDoors.length > 0) forced = explore(game, new Set(), start);
  const doorBlocksGoal =
    !goalReachable && forced !== null && goals.some((g) => forced.touchedEntityIds.has(g.id));

  for (const door of closedDoors) {
    const matchingKeys = keys.filter((k) => keyOpensDoor(k, door));
    const at = { entityId: door.id, x: Math.floor(door.x), y: Math.floor(door.y) };
    if (matchingKeys.length === 0) {
      if (doorBlocksGoal) {
        errors.push(
          issue("KEY_UNREACHABLE",
            "दरवाज़ा गोल का रास्ता रोक रहा है और उसकी कोई चाबी ही नहीं है।",
            "A door blocks the goal and no key exists for it.", at)
        );
      } else {
        warnings.push(
          issue("DOOR_NO_KEY",
            "एक दरवाज़े की कोई चाबी नहीं है — वह कभी नहीं खुलेगा।",
            "A door has no matching key and can never open.", at)
        );
      }
    } else if (doorBlocksGoal) {
      const keyBehindDoor = matchingKeys.some((k) => forced.touchedEntityIds.has(k.id));
      if (keyBehindDoor) {
        errors.push(
          issue("KEY_BEHIND_DOOR",
            "चाबी उसी दरवाज़े के पीछे है जिसे वह खोलती है — खिलाड़ी फँस जाएगा।",
            "The key is behind the door it opens; the level cannot be finished.", at)
        );
      } else {
        errors.push(
          issue("KEY_UNREACHABLE",
            "दरवाज़ा गोल का रास्ता रोक रहा है और चाबी तक पहुँच नहीं बन रही।",
            "A door blocks the goal and its key is unreachable.", at)
        );
      }
    } else {
      warnings.push(
        issue("KEY_UNREACHABLE",
          "एक दरवाज़ा बंद ही रहेगा — उसकी चाबी तक पहुँच नहीं बन रही।",
          "A door stays locked because its key is unreachable.", at)
      );
    }
  }

  // --- Unreachable collectibles ---------------------------------------------
  const unreachable = [];
  const reportUnreachable = (entity, code, hi, en, severity) => {
    unreachable.push(entity.id);
    const item = issue(code, hi, en, {
      entityId: entity.id,
      x: Math.floor(entity.x),
      y: Math.floor(entity.y),
    });
    (severity === "error" ? errors : warnings).push(item);
  };
  for (const coin of coins) {
    if (!explored.touchedEntityIds.has(coin.id)) {
      reportUnreachable(coin, "COIN_UNREACHABLE",
        "एक सिक्का ऐसी जगह है जहाँ खिलाड़ी पहुँच ही नहीं सकता।",
        "A coin cannot be reached.", "warning");
    }
  }
  for (const cp of checkpoints) {
    if (!explored.touchedEntityIds.has(cp.id)) {
      reportUnreachable(cp, "CHECKPOINT_UNREACHABLE",
        "एक चेकपॉइंट तक पहुँच नहीं बन रही।",
        "A checkpoint cannot be reached.", "warning");
    }
  }
  for (const k of keys) {
    if (!explored.touchedEntityIds.has(k.id)) {
      unreachable.push(k.id);
      // If a closed door already explained this key, don't double-report.
      const explained = closedDoors.some((d) => keyOpensDoor(k, d));
      if (!explained) {
        warnings.push(
          issue("KEY_UNREACHABLE",
            "एक चाबी तक पहुँच नहीं बन रही।",
            "A key cannot be reached.",
            { entityId: k.id, x: Math.floor(k.x), y: Math.floor(k.y) })
        );
      }
    }
  }
  for (const g of goals) {
    if (!explored.touchedEntityIds.has(g.id)) unreachable.push(g.id);
  }
  unreachable.sort();

  // Entities buried inside solid tiles (goal/coin/key/checkpoint).
  for (const e of [...goals, ...coins, ...keys, ...checkpoints]) {
    const tx = Math.floor(e.x);
    const ty = Math.floor(e.y);
    const t = spawnCtx.tileAt(tx, ty);
    if (t !== TILE.EMPTY && t !== TILE.ONE_WAY) {
      warnings.push(
        issue("ENTITY_IN_SOLID",
          "एक चीज़ दीवार के अंदर दबी है — उसे खाली जगह पर रखो।",
          "An entity is buried inside a solid tile.",
          { entityId: e.id, x: tx, y: ty })
      );
    }
  }

  const moving = byType("movingPlatform");
  if (moving.length > 0) {
    warnings.push(
      issue("MOVING_PLATFORM_NOT_MODELED",
        "चलती प्लेटफ़ॉर्म इस जाँच में नहीं गिनी गई — रास्ता उससे बनता हो तो नतीजा गलत हो सकता है।",
        "Moving platforms are not modelled; reachability may be under-reported.",
        { entityId: moving[0].id })
    );
  }

  // --- Soft-locks (pits with no exit) ---------------------------------------
  if (goalReachable && explored.startCell) {
    // Cells that can reach the goal: reverse graph from goal-touch cells.
    const canReachGoal = new Set(explored.goalFromCells);
    const reverse = new Map();
    for (const [from, nbrs] of explored.edges) {
      for (const to of nbrs.keys()) {
        if (!reverse.has(to)) reverse.set(to, []);
        reverse.get(to).push(from);
      }
    }
    const stack = [...canReachGoal];
    while (stack.length) {
      const cur = stack.pop();
      for (const prev of reverse.get(cur) ?? []) {
        if (!canReachGoal.has(prev)) {
          canReachGoal.add(prev);
          stack.push(prev);
        }
      }
    }
    // Cells reachable without touching the goal first (game not yet won).
    const startKey = keyOf(explored.startCell.x, explored.startCell.y);
    const enteredClean = new Set([startKey]);
    const queue = [startKey];
    for (let qi = 0; qi < queue.length; qi++) {
      for (const [to, goalTouched] of explored.edges.get(queue[qi]) ?? []) {
        if (!goalTouched && !enteredClean.has(to)) {
          enteredClean.add(to);
          queue.push(to);
        }
      }
    }
    const threatCells = new Set(
      [...hazards, ...enemies].map((e) => keyOf(Math.floor(e.x), Math.floor(e.y)))
    );
    const candidates = new Set(
      [...enteredClean].filter((k) => !canReachGoal.has(k))
    );
    // Group candidates into connected components (graph adjacency).
    const seen = new Set();
    const components = [];
    for (const k of [...candidates].sort()) {
      if (seen.has(k)) continue;
      const comp = [];
      const bfs = [k];
      seen.add(k);
      for (let qi = 0; qi < bfs.length; qi++) {
        const cur = bfs[qi];
        comp.push(cur);
        const neighbours = [
          ...(explored.edges.get(cur)?.keys() ?? []),
          ...(reverse.get(cur) ?? []),
        ];
        for (const n of neighbours) {
          if (candidates.has(n) && !seen.has(n)) {
            seen.add(n);
            bfs.push(n);
          }
        }
      }
      components.push(comp);
    }
    let reported = 0;
    for (const comp of components) {
      if (reported >= maxSoftLockReports) break;
      // A death exit (hazard / fall-out / enemy nearby) means respawn,
      // not a permanent soft-lock.
      const hasDeathExit = comp.some((k) => {
        if (explored.deathFromCells.has(k)) return true;
        const { x, y } = parseKey(k);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (threatCells.has(keyOf(x + dx, y + dy))) return true;
          }
        }
        return false;
      });
      if (hasDeathExit) continue;
      const rep = comp
        .map(parseKey)
        .sort((a, b) => a.y - b.y || a.x - b.x)[0];
      errors.push(
        issue("SOFT_LOCK",
          `यहाँ गिरने पर खिलाड़ी फँस जाएगा — बाहर निकलने का कोई रास्ता नहीं (जगह ${rep.x},${rep.y})।`,
          `Reachable area at ${rep.x},${rep.y} has no exit and cannot reach the goal; the player would be stuck.`,
          { x: rep.x, y: rep.y })
      );
      reported++;
    }
  }

  // --- Solution length band ---------------------------------------------------
  const solutionLength = goalReachable && explored.bestGoal ? explored.bestGoal.tiles : null;
  if (solutionLength !== null && solutionLength < 3) {
    warnings.push(
      issue("LEVEL_TOO_SHORT",
        "लेवल बहुत छोटा है — गोल शुरुआत के बिल्कुल पास है।",
        "Level is very short; the goal is right next to spawn.")
    );
  }

  warnings.sort((a, b) =>
    a.code === b.code
      ? String(a.entityId ?? "") < String(b.entityId ?? "")
        ? -1
        : 1
      : a.code < b.code
        ? -1
        : 1
  );

  const goalEntity = explored.bestGoal
    ? goals.find((g) => g.id === explored.bestGoal.goalId)
    : null;

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    unreachable,
    solutionLength,
    reachableTiles: explored.touched.size,
    path: goalReachable ? reconstructPath(explored, goalEntity) : [],
    model: VALIDATOR_MODEL,
  };
}
