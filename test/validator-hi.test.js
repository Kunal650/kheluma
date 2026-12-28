// Task 47: validator Hindi error messages polish.
// Every code validateLevel can emit — its own, plus schema/rules codes
// passed through — must carry a beginner one-liner in Hindi (default),
// English and Hinglish: what is wrong + how to fix it, no code-only
// jargon. Codes are enumerated from the sources so a future code
// without messages fails here instead of reaching a pilot creator.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createEmptyGame, TILE } from "../src/schema.js";
import { validateLevel, VALIDATOR_MESSAGES } from "../src/validator.js";

const src = (name) =>
  readFileSync(new URL(`../src/${name}`, import.meta.url), "utf8");

// Codes named at issue()/reportUnreachable() call sites in validator.js,
// err() call sites in schema.js/rules.js, and the two codes rules.js
// picks by ternary (UNKNOWN_ACTION / UNKNOWN_EVENT).
function sourceCodes() {
  const codes = new Set();
  for (const m of src("validator.js").matchAll(
    /(?:issue\(|reportUnreachable\([^,]+,)\s*"([A-Z][A-Z_]+)"/g)) codes.add(m[1]);
  for (const name of ["schema.js", "rules.js"]) {
    for (const m of src(name).matchAll(/err\(["']([A-Z][A-Z_]+)["']/g)) codes.add(m[1]);
  }
  for (const m of src("rules.js").matchAll(/'(UNKNOWN_ACTION|UNKNOWN_EVENT)'/g)) {
    codes.add(m[1]);
  }
  return codes;
}

// A fix hint = an imperative telling the creator what to do next.
const HINT_HI = /(करो|रखो|लगाओ|हटाओ|बनाओ|बदलो|चुनो|मिटाकर|भरो|देखो)/;
const HINT_EN = /\b(add|move|remove|place|make|choose|fix|erase|check|keep|fill|change|use|paint)\b/i;
const HINT_HINGLISH = /\b(karo|rakho|lagao|hatao|banao|badlo|chuno|mitaakar|bharo|dekho)\b/i;
const DEVANAGARI = /[ऀ-ॿ]/;
// Words a first-time creator should never need to decode.
const JARGON = /\b(entity|entities|schema|spawn|validator|BFS|modelled|modeled|JSON|tile id)\b/i;

function assertBeginnerLine(code, lang, text, hint) {
  assert.equal(typeof text, "string", `${code}.${lang} missing`);
  assert.ok(text.trim().length >= 15, `${code}.${lang} too short: ${text}`);
  assert.ok(!text.includes("\n"), `${code}.${lang} must be one line`);
  assert.ok(text.length <= 240, `${code}.${lang} too long: ${text.length}`);
  assert.match(text, hint, `${code}.${lang} has no fix hint: ${text}`);
  assert.ok(!text.includes(code), `${code}.${lang} leaks its code`);
  assert.doesNotMatch(text, JARGON, `${code}.${lang} has jargon: ${text}`);
}

test("every source code has hi+en+hinglish beginner messages", () => {
  const codes = sourceCodes();
  assert.ok(codes.size >= 50, `expected 50+ codes, got ${codes.size}`);
  for (const code of codes) {
    const m = VALIDATOR_MESSAGES[code];
    assert.ok(m, `no messages for ${code}`);
    assert.deepEqual(Object.keys(m).sort(), ["en", "hi", "hinglish"], code);
    assertBeginnerLine(code, "hi", m.hi, HINT_HI);
    assertBeginnerLine(code, "en", m.en, HINT_EN);
    assertBeginnerLine(code, "hinglish", m.hinglish, HINT_HINGLISH);
    assert.match(m.hi, DEVANAGARI, `${code}.hi must be Devanagari Hindi`);
    assert.doesNotMatch(m.en, DEVANAGARI, `${code}.en must not be Hindi`);
    assert.doesNotMatch(m.hinglish, DEVANAGARI, `${code}.hinglish is Roman Hindi`);
    assert.match(m.hinglish, /[a-z]/i, `${code}.hinglish must be Roman script`);
  }
});

test("message map has no orphan codes and is frozen", () => {
  const codes = sourceCodes();
  for (const code of Object.keys(VALIDATOR_MESSAGES)) {
    assert.ok(codes.has(code), `orphan message entry ${code}`);
  }
  assert.ok(Object.isFrozen(VALIDATOR_MESSAGES));
  for (const m of Object.values(VALIDATOR_MESSAGES)) assert.ok(Object.isFrozen(m));
});

// --- Runtime: issues actually emitted carry all three lines -----------

function base() {
  return createEmptyGame({ name: "टेस्ट", width: 20, height: 12 });
}
function setTile(game, x, y, t = TILE.SOLID) {
  game.layers.solid[y * game.width + x] = t;
}
function wall(game, x, { doorAtY = null } = {}) {
  for (let y = 0; y < game.height - 1; y++) {
    if (y !== doorAtY) setTile(game, x, y);
  }
}

function assertIssueLines(item) {
  assertBeginnerLine(item.code, "messageHi", item.messageHi, HINT_HI);
  assertBeginnerLine(item.code, "messageEn", item.messageEn, HINT_EN);
  assertBeginnerLine(item.code, "messageHinglish", item.messageHinglish, HINT_HINGLISH);
  assert.match(item.messageHi, DEVANAGARI, item.code);
  assert.doesNotMatch(item.messageHinglish, DEVANAGARI, item.code);
}

test("emitted errors/warnings across fixtures all carry hi+en+hinglish", () => {
  const fixtures = [];
  const add = (game) => fixtures.push(game);

  let g = base(); g.entities = g.entities.filter((e) => e.type !== "goal"); add(g); // NO_GOAL
  g = base(); setTile(g, 1, 10); add(g); // SPAWN_IN_SOLID
  g = base(); g.entities.push({ id: "enemy-1", type: "enemy", x: 2, y: 10 }); add(g); // SPAWN_UNSAFE
  g = base(); for (let x = 0; x < g.width; x++) setTile(g, x, 11, TILE.EMPTY); add(g); // SPAWN_NO_GROUND
  g = base(); g.entities.find((e) => e.type === "start").y = 1; add(g); // SPAWN_FALL
  g = base(); wall(g, 10); add(g); // GOAL_UNREACHABLE
  g = base(); wall(g, 10, { doorAtY: 10 });
  g.entities.push({ id: "door-1", type: "door", x: 10, y: 10, props: { keyId: "k1" } });
  g.entities.push({ id: "key-1", type: "key", x: 14, y: 10, props: { keyId: "k1" } });
  add(g); // KEY_BEHIND_DOOR
  g = base(); wall(g, 10, { doorAtY: 10 });
  g.entities.push({ id: "door-1", type: "door", x: 10, y: 10, props: { keyId: "k1" } });
  g.entities.push({ id: "key-1", type: "key", x: 4, y: 1, props: { keyId: "k1" } });
  add(g); // KEY_UNREACHABLE (blocks goal)
  g = base();
  g.entities.push({ id: "door-1", type: "door", x: 5, y: 10, props: { keyId: "k9" } });
  add(g); // DOOR_NO_KEY (not blocking)
  g = base();
  g.entities.push({ id: "coin-1", type: "coin", x: 5, y: 1 });
  g.entities.push({ id: "cp-1", type: "checkpoint", x: 6, y: 1 });
  g.entities.push({ id: "coin-2", type: "coin", x: 7, y: 11 }); // in the floor
  add(g); // COIN_/CHECKPOINT_UNREACHABLE + ENTITY_IN_SOLID
  g = base();
  g.entities.push({ id: "plat-1", type: "movingPlatform", x: 5, y: 8,
    props: { axis: "x", distance: 2, speed: 60, wTiles: 3, active: false } });
  add(g); // MOVING_PLATFORM_NOT_MODELED
  g = base(); g.entities.find((e) => e.type === "goal").x = 2; add(g); // LEVEL_TOO_SHORT

  // SOFT_LOCK pit (same shape as validator.test.js).
  g = createEmptyGame({ name: "गड्ढा", width: 20, height: 14 });
  g.entities = [
    { id: "start-1", type: "start", x: 1, y: 8 },
    { id: "goal-1", type: "goal", x: 18, y: 8 },
  ];
  for (let x = 0; x < 20; x++) setTile(g, x, 9);
  for (const y of [10, 11, 12]) for (let x = 0; x < 20; x++) setTile(g, x, y);
  for (const y of [9, 10, 11, 12]) for (const x of [8, 9]) setTile(g, x, y, TILE.EMPTY);
  add(g);

  const seen = new Set();
  for (const game of fixtures) {
    const r = validateLevel(game);
    for (const item of [...r.errors, ...r.warnings]) {
      seen.add(item.code);
      assertIssueLines(item);
    }
  }
  for (const code of [
    "NO_GOAL", "SPAWN_IN_SOLID", "SPAWN_UNSAFE", "SPAWN_NO_GROUND",
    "SPAWN_FALL", "GOAL_UNREACHABLE", "KEY_BEHIND_DOOR", "KEY_UNREACHABLE",
    "DOOR_NO_KEY", "COIN_UNREACHABLE", "CHECKPOINT_UNREACHABLE",
    "ENTITY_IN_SOLID", "MOVING_PLATFORM_NOT_MODELED", "LEVEL_TOO_SHORT",
    "SOFT_LOCK",
  ]) {
    assert.ok(seen.has(code), `fixture never emitted ${code}`);
  }
});

test("schema pass-through codes get beginner lines, path kept as locator", () => {
  const noStart = base();
  noStart.entities = noStart.entities.filter((e) => e.type !== "start");
  const cases = [
    [noStart, "START_COUNT"],
    [{ ...base(), version: 99 }, "BAD_VERSION"],
    [null, "BAD_GAME"],
    [{ ...base(), name: "" }, "BAD_NAME"],
    [{ ...base(), width: 2 }, "BAD_SIZE"],
  ];
  for (const [game, code] of cases) {
    const r = validateLevel(game);
    const item = r.errors.find((e) => e.code === code);
    assert.ok(item, `expected ${code}, got ${JSON.stringify(r.errors)}`);
    assertIssueLines(item);
    // Not the old generic line, and English is not schema jargon.
    assert.ok(!item.messageHi.startsWith("गेम का ढांचा गलत है"), item.messageHi);
  }
  const start = validateLevel(noStart).errors.find((e) => e.code === "START_COUNT");
  assert.equal(start.path, "entities", "path kept for tooling");
  assert.ok(!start.messageHi.includes("entities"), start.messageHi);
});

test("rules pass-through codes get beginner lines", () => {
  const g = base();
  g.rules = [{ id: "r1", then: { action: "openDoor" } }]; // no Jab card
  const r = validateLevel(g);
  assert.equal(r.ok, false);
  assert.ok(r.errors.length > 0);
  for (const item of r.errors) assertIssueLines(item);
});
