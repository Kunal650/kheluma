// Tasks 17-18: deterministic level validator tests.
// Fixtures are built programmatically from createEmptyGame + mutations.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createEmptyGame, TILE } from "../src/schema.js";
import { validateLevel, VALIDATOR_MODEL } from "../src/validator.js";

// Default game: 20x12, floor row y=11, start (1,10), goal (18,10).
function base() {
  return createEmptyGame({ name: "टेस्ट", width: 20, height: 12 });
}
function setTile(game, x, y, t = TILE.SOLID) {
  game.layers.solid[y * game.width + x] = t;
}
function wall(game, x, { doorAtY = null } = {}) {
  for (let y = 0; y < game.height - 1; y++) {
    if (y === doorAtY) continue;
    setTile(game, x, y);
  }
}
const codes = (list) => list.map((i) => i.code);

test("flat solvable level passes with a solution path", () => {
  const game = base();
  game.entities.push({ id: "coin-1", type: "coin", x: 5, y: 10 });
  const r = validateLevel(game);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.unreachable, []);
  assert.ok(r.solutionLength > 0);
  assert.ok(r.reachableTiles > 0);
  assert.deepEqual(r.path[0], { x: 1, y: 10 });
  assert.deepEqual(r.path[r.path.length - 1], { x: 18, y: 10 });
  // Model numbers come from PHYSICS: ~3.34 tiles up, ~4.74 across.
  assert.ok(VALIDATOR_MODEL.maxJumpHeightTiles > 3 && VALIDATOR_MODEL.maxJumpHeightTiles < 3.5);
  assert.ok(VALIDATOR_MODEL.maxJumpDistanceTiles > 4.5 && VALIDATOR_MODEL.maxJumpDistanceTiles < 5);
});

test("walled-off goal fails with GOAL_UNREACHABLE", () => {
  const game = base();
  wall(game, 10);
  const r = validateLevel(game);
  assert.equal(r.ok, false);
  assert.ok(codes(r.errors).includes("GOAL_UNREACHABLE"));
  assert.equal(r.solutionLength, null);
  assert.deepEqual(r.path, []);
  assert.ok(r.unreachable.includes("goal-1"));
});

test("key behind its own door fails with KEY_BEHIND_DOOR", () => {
  const game = base();
  wall(game, 10, { doorAtY: 10 });
  game.entities.push({ id: "door-1", type: "door", x: 10, y: 10, props: { keyId: "k1" } });
  game.entities.push({ id: "key-1", type: "key", x: 14, y: 10, props: { keyId: "k1" } });
  const r = validateLevel(game);
  assert.equal(r.ok, false);
  assert.ok(codes(r.errors).includes("KEY_BEHIND_DOOR"), JSON.stringify(r.errors));
  assert.ok(r.unreachable.includes("key-1"));
  assert.ok(r.unreachable.includes("goal-1"));
});

test("key before the door passes (key-before-door analysis)", () => {
  const game = base();
  wall(game, 10, { doorAtY: 10 });
  game.entities.push({ id: "door-1", type: "door", x: 10, y: 10, props: { keyId: "k1" } });
  game.entities.push({ id: "key-1", type: "key", x: 4, y: 10, props: { keyId: "k1" } });
  const r = validateLevel(game);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.ok(r.solutionLength > 0);
  assert.deepEqual(r.unreachable, []);
});

test("sequential doors: key2 behind door1 still passes via phases", () => {
  const game = base();
  wall(game, 7, { doorAtY: 10 });
  wall(game, 13, { doorAtY: 10 });
  game.entities.push({ id: "door-1", type: "door", x: 7, y: 10, props: { keyId: "k1" } });
  game.entities.push({ id: "door-2", type: "door", x: 13, y: 10, props: { keyId: "k2" } });
  game.entities.push({ id: "key-1", type: "key", x: 3, y: 10, props: { keyId: "k1" } });
  game.entities.push({ id: "key-2", type: "key", x: 10, y: 10, props: { keyId: "k2" } });
  const r = validateLevel(game);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
});

test("door blocking goal with unreachable key fails KEY_UNREACHABLE", () => {
  const game = base();
  wall(game, 10, { doorAtY: 10 });
  game.entities.push({ id: "door-1", type: "door", x: 10, y: 10, props: { keyId: "k1" } });
  // Key floating far above jump reach on the player's side.
  game.entities.push({ id: "key-1", type: "key", x: 4, y: 1, props: { keyId: "k1" } });
  const r = validateLevel(game);
  assert.equal(r.ok, false);
  assert.ok(codes(r.errors).includes("KEY_UNREACHABLE"), JSON.stringify(r.errors));
  assert.ok(!codes(r.errors).includes("KEY_BEHIND_DOOR"));
});

test("unreachable coin is a warning and listed, level still ok", () => {
  const game = base();
  game.entities.push({ id: "coin-high", type: "coin", x: 5, y: 1 });
  game.entities.push({ id: "coin-ok", type: "coin", x: 5, y: 10 });
  const r = validateLevel(game);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.unreachable, ["coin-high"]);
  const warn = r.warnings.find((w) => w.code === "COIN_UNREACHABLE");
  assert.ok(warn && warn.entityId === "coin-high");
  assert.ok(warn.messageHi.length > 0 && warn.messageEn.length > 0);
});

test("enemy on spawn fails SPAWN_UNSAFE; hazard adjacent too", () => {
  const game = base();
  game.entities.push({ id: "enemy-1", type: "enemy", x: 1, y: 10 });
  const r = validateLevel(game);
  assert.equal(r.ok, false);
  assert.ok(codes(r.errors).includes("SPAWN_UNSAFE"));

  const game2 = base();
  game2.entities.push({ id: "hazard-1", type: "hazard", x: 2, y: 10 });
  const r2 = validateLevel(game2);
  assert.equal(r2.ok, false);
  assert.ok(codes(r2.errors).includes("SPAWN_UNSAFE"));
});

test("spawn inside solid and spawn with no ground are errors", () => {
  const game = base();
  setTile(game, 1, 10);
  const r = validateLevel(game);
  assert.equal(r.ok, false);
  assert.ok(codes(r.errors).includes("SPAWN_IN_SOLID"));

  const game2 = base();
  for (let x = 0; x < game2.width; x++) setTile(game2, x, 11, TILE.EMPTY);
  const r2 = validateLevel(game2);
  assert.equal(r2.ok, false);
  assert.ok(codes(r2.errors).includes("SPAWN_NO_GROUND"), JSON.stringify(r2.errors));
});

test("pit with no exit is a SOFT_LOCK, goal route still found", () => {
  // 20x14: main floor y=9 (standing y=8), 2-wide pit shaft at x=8,9
  // down to pit floor y=13 (standing y=12): a 4-tile climb out, beyond
  // the ~3.34-tile jump. Goal is on the main floor past the pit.
  const game = createEmptyGame({ name: "गड्ढा", width: 20, height: 14 });
  game.entities = [
    { id: "start-1", type: "start", x: 1, y: 8 },
    { id: "goal-1", type: "goal", x: 18, y: 8 },
  ];
  for (let x = 0; x < 20; x++) setTile(game, x, 9);
  for (const y of [10, 11, 12]) for (let x = 0; x < 20; x++) setTile(game, x, y);
  for (const y of [9, 10, 11, 12]) for (const x of [8, 9]) setTile(game, x, y, TILE.EMPTY);
  const r = validateLevel(game);
  assert.ok(r.solutionLength > 0, "goal should be reachable over the pit");
  const soft = r.errors.find((e) => e.code === "SOFT_LOCK");
  assert.ok(soft, JSON.stringify(r.errors));
  assert.ok(soft.x >= 8 && soft.x <= 9 && soft.y === 12, JSON.stringify(soft));
  assert.equal(r.ok, false);
});

test("pit with a hazard at the bottom is not a soft-lock (respawn exit)", () => {
  const game = createEmptyGame({ name: "गड्ढा2", width: 20, height: 14 });
  game.entities = [
    { id: "start-1", type: "start", x: 1, y: 8 },
    { id: "goal-1", type: "goal", x: 18, y: 8 },
    { id: "hazard-1", type: "hazard", x: 8, y: 12 },
    { id: "hazard-2", type: "hazard", x: 9, y: 12 },
  ];
  for (let x = 0; x < 20; x++) setTile(game, x, 9);
  for (const y of [10, 11, 12]) for (let x = 0; x < 20; x++) setTile(game, x, y);
  for (const y of [9, 10, 11, 12]) for (const x of [8, 9]) setTile(game, x, y, TILE.EMPTY);
  const r = validateLevel(game);
  assert.ok(!codes(r.errors).includes("SOFT_LOCK"), JSON.stringify(r.errors));
  assert.equal(r.ok, true, JSON.stringify(r.errors));
});

test("jump-reachable platform coin reachable; too-high platform coin not", () => {
  const game = base();
  // Platform 3 tiles above standing row: solid y=8, coin standing y=7.
  for (const x of [5, 6, 7]) setTile(game, x, 8);
  game.entities.push({ id: "coin-plat", type: "coin", x: 6, y: 7 });
  const r = validateLevel(game);
  assert.ok(!r.unreachable.includes("coin-plat"), JSON.stringify(r.unreachable));
  assert.equal(r.ok, true, JSON.stringify(r.errors));

  const game2 = base();
  // Platform 6 tiles up: solid y=5, coin y=4 — beyond jump + head reach.
  for (const x of [5, 6, 7]) setTile(game2, x, 5);
  game2.entities.push({ id: "coin-plat", type: "coin", x: 6, y: 4 });
  const r2 = validateLevel(game2);
  assert.ok(r2.unreachable.includes("coin-plat"));
  assert.ok(codes(r2.warnings).includes("COIN_UNREACHABLE"));
});

test("stairs of 1-tile steps are climbable (air-steered jump)", () => {
  const game = base();
  for (let i = 0; i < 5; i++) {
    for (let y = 10 - i; y < 12; y++) setTile(game, 10 + i, y);
  }
  const goal = game.entities.find((e) => e.type === "goal");
  goal.x = 14;
  goal.y = 5;
  const r = validateLevel(game);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.ok(r.solutionLength > 0);
});

test("4-tile floor gap is jumpable, 7-tile gap is not", () => {
  const game = createEmptyGame({ name: "खाई", width: 30, height: 12 });
  for (let x = 10; x < 14; x++) setTile(game, x, 11, TILE.EMPTY);
  assert.equal(validateLevel(game).ok, true);

  const game2 = createEmptyGame({ name: "खाई2", width: 30, height: 12 });
  for (let x = 10; x < 17; x++) setTile(game2, x, 11, TILE.EMPTY);
  const r2 = validateLevel(game2);
  assert.equal(r2.ok, false);
  assert.ok(codes(r2.errors).includes("GOAL_UNREACHABLE"));
});

test("one-way platform is landable from below", () => {
  const game = base();
  for (const x of [5, 6, 7]) setTile(game, x, 8, TILE.ONE_WAY);
  game.entities.push({ id: "coin-ow", type: "coin", x: 6, y: 7 });
  game.entities.push({ id: "cp-ow", type: "checkpoint", x: 6, y: 7 });
  const r = validateLevel(game);
  assert.deepEqual(r.unreachable, [], JSON.stringify(r));
  assert.equal(r.ok, true, JSON.stringify(r.errors));
});

test("unreachable checkpoint is listed with a warning", () => {
  const game = base();
  game.entities.push({ id: "cp-1", type: "checkpoint", x: 5, y: 1 });
  const r = validateLevel(game);
  assert.equal(r.ok, true);
  assert.deepEqual(r.unreachable, ["cp-1"]);
  assert.ok(codes(r.warnings).includes("CHECKPOINT_UNREACHABLE"));
});

test("missing goal is NO_GOAL; very short level warns LEVEL_TOO_SHORT", () => {
  const game = base();
  game.entities = game.entities.filter((e) => e.type !== "goal");
  const r = validateLevel(game);
  assert.equal(r.ok, false);
  assert.ok(codes(r.errors).includes("NO_GOAL"));
  assert.equal(r.solutionLength, null);

  const game2 = base();
  game2.entities.find((e) => e.type === "goal").x = 2;
  const r2 = validateLevel(game2);
  assert.equal(r2.ok, true, JSON.stringify(r2.errors));
  assert.ok(r2.solutionLength < 3);
  assert.ok(codes(r2.warnings).includes("LEVEL_TOO_SHORT"));
});

test("deterministic: same game gives deep-equal result twice", () => {
  const game = base();
  wall(game, 10, { doorAtY: 10 });
  game.entities.push({ id: "door-1", type: "door", x: 10, y: 10, props: { keyId: "k1" } });
  game.entities.push({ id: "key-1", type: "key", x: 4, y: 10, props: { keyId: "k1" } });
  game.entities.push({ id: "coin-high", type: "coin", x: 5, y: 1 });
  const a = validateLevel(game);
  const b = validateLevel(JSON.parse(JSON.stringify(game)));
  assert.deepEqual(a, b);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

test("schema-invalid game passes schema codes through", () => {
  const game = base();
  game.entities = game.entities.filter((e) => e.type !== "start");
  const r = validateLevel(game);
  assert.equal(r.ok, false);
  assert.ok(codes(r.errors).includes("START_COUNT"));
  assert.equal(r.solutionLength, null);
  assert.deepEqual(r.unreachable, []);
  for (const e of r.errors) {
    assert.ok(e.messageHi.length > 0 && e.messageEn.length > 0);
  }

  const r2 = validateLevel(null);
  assert.equal(r2.ok, false);
  assert.ok(codes(r2.errors).includes("BAD_GAME"));

  const game3 = base();
  game3.version = 99;
  assert.ok(codes(validateLevel(game3).errors).includes("BAD_VERSION"));
});

test("every issue carries Hindi and English messages", () => {
  const game = base();
  wall(game, 10, { doorAtY: 10 });
  game.entities.push({ id: "door-1", type: "door", x: 10, y: 10, props: { keyId: "k1" } });
  game.entities.push({ id: "enemy-1", type: "enemy", x: 2, y: 10 });
  game.entities.push({ id: "coin-high", type: "coin", x: 5, y: 1 });
  const r = validateLevel(game);
  assert.ok(r.errors.length > 0 && r.warnings.length > 0);
  for (const item of [...r.errors, ...r.warnings]) {
    assert.equal(typeof item.code, "string");
    assert.ok(item.messageHi.length > 0, item.code);
    assert.ok(item.messageEn.length > 0, item.code);
    // Hindi message actually contains Devanagari.
    assert.match(item.messageHi, /[ऀ-ॿ]/, item.code);
  }
});

// --- Task 36: moving-platform modelling -------------------------------------
// Active tile-aligned platforms are modelled at half-tile poses (extremes
// included): board any pose, ride, walk the deck, alight. The warning
// remains only for platforms that truly are not modelled.

// 7-tile floor gap (x=8..14) — unjumpable — crossed by a horizontal
// platform whose far extreme reaches the right floor.
function gapGame(platformProps) {
  const game = base();
  for (let x = 8; x <= 14; x++) setTile(game, x, 11, TILE.EMPTY);
  if (platformProps) {
    game.entities.push({
      id: "plat-1", type: "movingPlatform", x: 8, y: 10, props: platformProps,
    });
  }
  return game;
}
const GAP_PLATFORM = { axis: "x", distance: 4, speed: 60, wTiles: 3 };

test("gap is unreachable without a platform, solvable by riding one", () => {
  const bare = validateLevel(gapGame(null));
  assert.equal(bare.ok, false);
  assert.ok(codes(bare.errors).includes("GOAL_UNREACHABLE"));

  const game = gapGame(GAP_PLATFORM);
  game.entities.push({ id: "coin-deck", type: "coin", x: 11, y: 9 });
  const r = validateLevel(game);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.unreachable, [], "coin over the deck route is reachable");
  assert.ok(r.solutionLength > 0);
  assert.ok(
    r.path.some((c) => c.x >= 8 && c.x <= 14),
    `solution path crosses the gap on the platform: ${JSON.stringify(r.path)}`,
  );
  assert.ok(
    !codes(r.warnings).includes("MOVING_PLATFORM_NOT_MODELED"),
    "modelled platform carries no not-modelled warning",
  );
});

test("vertical platform lift reaches a high ledge goal", () => {
  const build = (withPlatform) => {
    const game = base();
    for (let x = 15; x < 20; x++) setTile(game, x, 5); // ledge, standing y=4
    const goal = game.entities.find((e) => e.type === "goal");
    goal.x = 17;
    goal.y = 4;
    if (withPlatform) {
      // Origin is the TOP pose in the sim (it descends from there), so
      // poses span deck rows y=6 (top) .. y=10 (bottom, boardable).
      game.entities.push({
        id: "lift-1", type: "movingPlatform", x: 13, y: 6,
        props: { axis: "y", distance: 4, speed: 60, wTiles: 2 },
      });
    }
    return game;
  };
  const bare = validateLevel(build(false));
  assert.equal(bare.ok, false);
  assert.ok(codes(bare.errors).includes("GOAL_UNREACHABLE"));

  const r = validateLevel(build(true));
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.ok(r.solutionLength > 0);
  assert.ok(!codes(r.warnings).includes("MOVING_PLATFORM_NOT_MODELED"));
});

test("platform that cannot span the gap still fails (modelled, truly unreachable)", () => {
  const game = base();
  for (let x = 8; x <= 17; x++) setTile(game, x, 11, TILE.EMPTY);
  // Far extreme deck right edge is x=12; right floor starts x=18 — a
  // 6-tile alighting jump, beyond the ~4.74-tile modelled jump.
  game.entities.push({
    id: "plat-1", type: "movingPlatform", x: 8, y: 10,
    props: { axis: "x", distance: 2, speed: 60, wTiles: 2 },
  });
  const r = validateLevel(game);
  assert.equal(r.ok, false);
  assert.ok(codes(r.errors).includes("GOAL_UNREACHABLE"), JSON.stringify(r.errors));
  assert.ok(
    !codes(r.warnings).includes("MOVING_PLATFORM_NOT_MODELED"),
    "failure is a real reachability verdict, not a modelling gap",
  );
});

test("ride path blocked by a wall cannot carry the player through it", () => {
  const game = gapGame(GAP_PLATFORM);
  wall(game, 12); // full-height wall across the deck's path
  const r = validateLevel(game);
  assert.equal(r.ok, false);
  assert.ok(codes(r.errors).includes("GOAL_UNREACHABLE"), JSON.stringify(r.errors));
  assert.ok(!codes(r.warnings).includes("MOVING_PLATFORM_NOT_MODELED"));
});

test("switch-started platform is not modelled and keeps the warning", () => {
  const game = gapGame({ ...GAP_PLATFORM, active: false });
  game.entities.push({ id: "switch-1", type: "switch", x: 4, y: 10, props: { targetId: "plat-1" } });
  const r = validateLevel(game);
  assert.equal(r.ok, false, "validator does not assume the switch is pressed");
  assert.ok(codes(r.errors).includes("GOAL_UNREACHABLE"));
  const warn = r.warnings.find((w) => w.code === "MOVING_PLATFORM_NOT_MODELED");
  assert.ok(warn && warn.entityId === "plat-1", JSON.stringify(r.warnings));
});

test("non-tile-aligned platform keeps the warning; level still judged on foot", () => {
  const game = base();
  game.entities.push({
    id: "plat-odd", type: "movingPlatform", x: 5, y: 8,
    props: { axis: "x", distance: 2.3, speed: 60, wTiles: 3 },
  });
  const r = validateLevel(game);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  const warn = r.warnings.find((w) => w.code === "MOVING_PLATFORM_NOT_MODELED");
  assert.ok(warn && warn.entityId === "plat-odd", JSON.stringify(r.warnings));
});

test("active platform on a flat level: modelled, no warning", () => {
  const game = base();
  game.entities.push({
    id: "plat-1", type: "movingPlatform", x: 5, y: 8,
    props: { axis: "x", distance: 2, speed: 60, wTiles: 3 },
  });
  game.entities.push({ id: "coin-deck", type: "coin", x: 7, y: 7 });
  const r = validateLevel(game);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.unreachable, []);
  assert.ok(!codes(r.warnings).includes("MOVING_PLATFORM_NOT_MODELED"));
});

test("key collected on the platform route opens the door beyond the gap", () => {
  const game = gapGame(GAP_PLATFORM);
  game.entities.push({ id: "key-1", type: "key", x: 11, y: 9, props: { keyId: "k1" } });
  wall(game, 16, { doorAtY: 10 });
  game.entities.push({ id: "door-1", type: "door", x: 16, y: 10, props: { keyId: "k1" } });
  const r = validateLevel(game);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.unreachable, []);
});

test("platform modelling is deterministic: deep-equal results twice", () => {
  const game = gapGame(GAP_PLATFORM);
  game.entities.push({ id: "coin-deck", type: "coin", x: 11, y: 9 });
  const a = validateLevel(game);
  const b = validateLevel(JSON.parse(JSON.stringify(game)));
  assert.deepEqual(a, b);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});
