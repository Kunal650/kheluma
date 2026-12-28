import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SCHEMA_VERSION,
  MAX_JSON_BYTES,
  ENTITY_TYPES,
  TILE,
  validateGame,
  createEmptyGame,
  serializeGame,
  parseGame,
} from "../src/schema.js";

function validGame() {
  return createEmptyGame({ name: "टेस्ट गेम", width: 20, height: 12 });
}
function codes(result) {
  return result.errors.map((e) => e.code);
}
function expectCode(game, code) {
  const r = validateGame(game);
  assert.equal(r.ok, false, `expected rejection with ${code}`);
  assert.ok(codes(r).includes(code), `expected ${code}, got ${codes(r).join(",")}`);
}

test("exports match contract", () => {
  assert.equal(SCHEMA_VERSION, 1);
  assert.equal(MAX_JSON_BYTES, 512 * 1024);
  assert.deepEqual(ENTITY_TYPES, [
    "start", "coin", "key", "door", "checkpoint",
    "goal", "hazard", "enemy", "movingPlatform", "signboard", "switch",
  ]);
  assert.deepEqual(TILE, { EMPTY: 0, SOLID: 1, ONE_WAY: 2 });
});

test("valid fixture passes", () => {
  const g = validGame();
  g.entities.push(
    { id: "c1", type: "coin", x: 5, y: 5 },
    { id: "k1", type: "key", x: 6, y: 5, props: { color: "gold" } },
    { id: "s1", type: "signboard", x: 3, y: 10, props: { text: "आगे बढ़ो" } },
  );
  g.layers.solid[5 * g.width + 5] = TILE.ONE_WAY;
  g.layers.background[0] = 3; // decorative variant allowed
  const r = validateGame(g);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.errors, []);
});

test("createEmptyGame validates ok, has floor + one start + one goal", () => {
  const g = createEmptyGame({});
  assert.equal(validateGame(g).ok, true);
  assert.equal(g.tileSize, 32);
  const floor = g.layers.solid.slice((g.height - 1) * g.width);
  assert.ok(floor.every((t) => t === TILE.SOLID));
  assert.equal(g.entities.filter((e) => e.type === "start").length, 1);
  assert.equal(g.entities.filter((e) => e.type === "goal").length, 1);
  // clamped sizes still valid
  assert.equal(validateGame(createEmptyGame({ width: 9999, height: 1 })).ok, true);
});

test("parse round-trip", () => {
  const g = validGame();
  const text = serializeGame(g);
  assert.equal(typeof text, "string");
  const r = parseGame(text);
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  assert.deepEqual(r.game, g);
});

// --- malformed cases (named codes) ---

test("BAD_VERSION", () => { const g = validGame(); g.version = 2; expectCode(g, "BAD_VERSION"); });
test("BAD_NAME empty", () => { const g = validGame(); g.name = ""; expectCode(g, "BAD_NAME"); });
test("BAD_NAME too long", () => { const g = validGame(); g.name = "x".repeat(81); expectCode(g, "BAD_NAME"); });
test("BAD_SIZE too small / too big / non-integer", () => {
  let g = validGame(); g.width = 3; expectCode(g, "BAD_SIZE");
  g = validGame(); g.height = 257; expectCode(g, "BAD_SIZE");
  g = validGame(); g.width = 20.5; expectCode(g, "BAD_SIZE");
});
test("LAYER_LENGTH", () => {
  const g = validGame(); g.layers.solid = g.layers.solid.slice(1);
  expectCode(g, "LAYER_LENGTH");
});
test("BAD_TILE out of range and non-integer", () => {
  let g = validGame(); g.layers.foreground[0] = 100; expectCode(g, "BAD_TILE");
  g = validGame(); g.layers.background[0] = 1.5; expectCode(g, "BAD_TILE");
  g = validGame(); g.layers.solid[0] = -1; expectCode(g, "BAD_TILE");
});
test("BAD_ENTITY_TYPE", () => {
  const g = validGame();
  g.entities.push({ id: "x1", type: "dragon", x: 2, y: 2 });
  expectCode(g, "BAD_ENTITY_TYPE");
});
test("ENTITY_OUT_OF_BOUNDS", () => {
  let g = validGame();
  g.entities.push({ id: "x1", type: "coin", x: g.width, y: 2 });
  expectCode(g, "ENTITY_OUT_OF_BOUNDS");
  g = validGame();
  g.entities.push({ id: "x1", type: "coin", x: 2, y: -1 });
  expectCode(g, "ENTITY_OUT_OF_BOUNDS");
});
test("DUPLICATE_ID", () => {
  const g = validGame();
  g.entities.push({ id: "start-1", type: "coin", x: 2, y: 2 });
  expectCode(g, "DUPLICATE_ID");
});
test("START_COUNT zero and two", () => {
  let g = validGame();
  g.entities = g.entities.filter((e) => e.type !== "start");
  expectCode(g, "START_COUNT");
  g = validGame();
  g.entities.push({ id: "start-2", type: "start", x: 3, y: 3 });
  expectCode(g, "START_COUNT");
});
test("TOO_MANY_ENTITIES", () => {
  const g = validGame();
  for (let i = 0; i < 2001; i++) g.entities.push({ id: `c${i}`, type: "coin", x: 1, y: 1 });
  expectCode(g, "TOO_MANY_ENTITIES");
});
test("BAD_TILE_SIZE", () => { const g = validGame(); g.tileSize = 16; expectCode(g, "BAD_TILE_SIZE"); });
test("non-object game rejected, never throws", () => {
  for (const bad of [null, 42, "x", [], undefined]) {
    assert.equal(validateGame(bad).ok, false);
  }
});

test("size cap: parseGame rejects oversized input before parse", () => {
  const big = " ".repeat(MAX_JSON_BYTES + 1);
  const r = parseGame(big);
  assert.equal(r.ok, false);
  assert.equal(r.game, null);
  assert.ok(codes(r).includes("TOO_LARGE"));
});

test("size cap: validateGame flags TOO_LARGE serialized game", () => {
  const g = validGame();
  g.settings = { blob: "x".repeat(MAX_JSON_BYTES) };
  expectCode(g, "TOO_LARGE");
});

test("parseGame rejects invalid JSON and invalid game", () => {
  assert.ok(codes(parseGame("{not json")).includes("BAD_JSON"));
  const g = validGame(); g.version = 99;
  const r = parseGame(JSON.stringify(g));
  assert.equal(r.ok, false);
  assert.equal(r.game, null);
  assert.ok(codes(r).includes("BAD_VERSION"));
});
